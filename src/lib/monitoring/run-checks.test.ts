import { createServer, type RequestListener, type Server } from "http";
import type { AddressInfo } from "net";
import { createClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/email", () => ({
  sendOwnerStatusAlert: vi.fn(async () => undefined),
  sendSubscriberStatusChangeAlert: vi.fn(async () => undefined),
  sendMaintenanceScheduled: vi.fn(async () => undefined),
  sendMaintenanceCompleted: vi.fn(async () => undefined),
  sendMaintenanceCancelled: vi.fn(async () => undefined),
}));

import { sendOwnerStatusAlert, sendSubscriberStatusChangeAlert } from "@/lib/email";
import { runChecks } from "./run-checks";

const SERVICE = {
  id: "s1",
  name: "API",
  user_id: "11111111-1111-4111-8111-111111111111",
  status_page_id: "p1",
  monitor_url: "https://api.example.com/health",
  last_checked_at: new Date().toISOString(),
  next_check_at: "2020-01-01T00:00:00Z",
  check_interval_minutes: 1,
  degraded_threshold_ms: 3000,
  status: "operational",
  consecutive_failures: 1,
  consecutive_slow_responses: 0,
};

let server: Server | undefined;
let requests: string[] = [];

async function fakeSupabase(handler: RequestListener) {
  server = createServer((req, res) => {
    requests.push(`${req.method} ${req.url!.split("?")[0]}`);
    handler(req, res);
  });
  await new Promise<void>((r) => server!.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return createClient(url, "test-key", { auth: { persistSession: false, autoRefreshToken: false } });
}

function json(res: Parameters<RequestListener>[1], status: number, body: unknown) {
  res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
}

function database(overrides: { services?: unknown[]; failPatch?: boolean } = {}): RequestListener {
  return (req, res) => {
    const table = req.url!.split("?")[0].replace("/rest/v1/", "");
    if (req.method === "PATCH") return overrides.failPatch ? json(res, 500, { code: "57014" }) : json(res, 204, null);
    if (req.method !== "GET") return json(res, 201, []);
    if (table === "service_monitoring_view") return json(res, 200, overrides.services ?? [SERVICE]);
    if (table === "status_pages") return json(res, 200, [{ id: "p1", name: "Acme", slug: "acme", user_id: "11111111-1111-4111-8111-111111111111" }]);
    if (table === "subscribers") return json(res, 200, [{ email: "sub@example.com", token: "t" }]);
    if (req.url!.startsWith("/auth/v1/admin/users/11111111-1111-4111-8111-111111111111")) return json(res, 200, { id: "11111111-1111-4111-8111-111111111111", email: "owner@example.com" });
    return json(res, 200, []);
  };
}

const publicDns = async () => "93.184.216.34";
const down: typeof fetch = async () => new Response("down", { status: 503 });
const up: typeof fetch = async () => new Response("ok", { status: 200 });

beforeEach(() => {
  requests = [];
  vi.mocked(sendOwnerStatusAlert).mockClear();
  vi.mocked(sendSubscriberStatusChangeAlert).mockClear();
});

afterEach(async () => {
  server?.closeAllConnections();
  await new Promise<void>((r) => (server ? server.close(() => r()) : r()));
  server = undefined;
});

describe("runChecks", () => {
  it("returns early when nothing is due", async () => {
    const supabase = await fakeSupabase(database({ services: [] }));
    const result = await runChecks(supabase, { lookupHost: publicDns, fetch: up });
    expect(result).toEqual({ status: 200, body: { checked: 0 } });
  });

  it("saves an outage and alerts the owner and subscribers", async () => {
    const supabase = await fakeSupabase(database());
    const result = await runChecks(supabase, { lookupHost: publicDns, fetch: down });
    expect(result).toEqual({ status: 200, body: { checked: 1 } });
    expect(requests).toContain("PATCH /rest/v1/services");
    expect(sendOwnerStatusAlert).toHaveBeenCalledWith(expect.objectContaining({ to: "owner@example.com", newStatus: "outage" }));
    expect(sendSubscriberStatusChangeAlert).toHaveBeenCalledOnce();
  });

  it("doesn't alert when the status change can't be saved", async () => {
    const supabase = await fakeSupabase(database({ failPatch: true }));
    await runChecks(supabase, { lookupHost: publicDns, fetch: down });
    expect(sendOwnerStatusAlert).not.toHaveBeenCalled();
    expect(sendSubscriberStatusChangeAlert).not.toHaveBeenCalled();
    expect(requests.some((r) => r.startsWith("POST") && r.includes("service_monitor_state"))).toBe(false);
  });

  it("never pings private addresses", async () => {
    const ping = vi.fn(up);
    for (const monitor_url of ["http://127.0.0.1/", "http://[::1]/", "http://10.0.0.5/", "http://internal.example.com/"]) {
      const supabase = await fakeSupabase(database({ services: [{ ...SERVICE, monitor_url }] }));
      await runChecks(supabase, { lookupHost: async () => "192.168.1.10", fetch: ping });
      server!.closeAllConnections();
      await new Promise<void>((r) => server!.close(() => r()));
      server = undefined;
    }
    expect(ping).not.toHaveBeenCalled();
  });

  it("counts an unresolvable host as a failed check", async () => {
    const ping = vi.fn(up);
    const supabase = await fakeSupabase(database());
    await runChecks(supabase, {
      lookupHost: async () => {
        throw new Error("NXDOMAIN");
      },
      fetch: ping,
    });
    expect(ping).not.toHaveBeenCalled();
    expect(sendOwnerStatusAlert).toHaveBeenCalledWith(expect.objectContaining({ newStatus: "outage" }));
  });
});
