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
import { formatDowntime } from "@/lib/outages";
import { isPrivateIp, probeUrl } from "./probe";
import { runChecks } from "./run-checks";
import { webhookKind } from "./webhooks";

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
type Write = { method: string; table: string; query: string; body: unknown };
let writes: Write[] = [];

async function fakeSupabase(handler: RequestListener) {
  server = createServer((req, res) => {
    const [path, query = ""] = req.url!.split("?");
    requests.push(`${req.method} ${path}`);
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      if (body) writes.push({ method: req.method!, table: path.replace("/rest/v1/", ""), query: decodeURIComponent(query), body: JSON.parse(body) });
      handler(req, res);
    });
  });
  await new Promise<void>((r) => server!.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return createClient(url, "test-key", { auth: { persistSession: false, autoRefreshToken: false } });
}

function json(res: Parameters<RequestListener>[1], status: number, body: unknown) {
  res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
}

type Overrides = {
  services?: unknown[];
  failPatch?: boolean;
  lostRace?: boolean;
  webhook?: string;
  noMigration?: boolean;
  subscription?: unknown;
  maintenance?: unknown[];
  outageStart?: string;
  openIncident?: boolean;
  staleOutage?: boolean;
  outageAlreadyOpen?: boolean;
};

function database(overrides: Overrides = {}): RequestListener {
  return (req, res) => {
    const table = req.url!.split("?")[0].replace("/rest/v1/", "");
    if (table === "service_outages") {
      if (overrides.noMigration) return json(res, 404, { code: "PGRST205" });
      if (req.method === "POST") return overrides.outageAlreadyOpen ? json(res, 409, { code: "23505" }) : json(res, 201, null);
      if (req.method === "GET") return json(res, 200, overrides.staleOutage ? [{ id: "o1", services: { status: "operational", monitor_url: null } }, { id: "o2", services: { status: "outage", monitor_url: "https://b.com" } }] : []);
      return json(res, 200, req.method === "PATCH" && overrides.outageStart ? [{ started_at: overrides.outageStart }] : []);
    }
    if (req.method === "PATCH") return overrides.failPatch ? json(res, 500, { code: "57014" }) : json(res, 200, overrides.lostRace ? [] : [{ id: "s1" }]);
    if (table.startsWith("rpc/")) return overrides.noMigration ? json(res, 404, { code: "PGRST202" }) : json(res, 204, null);
    if (req.method !== "GET") return json(res, 201, []);
    if (table === "alert_webhooks") return overrides.noMigration ? json(res, 404, { code: "PGRST205" }) : json(res, 200, overrides.webhook ? [{ status_page_id: "p1", url: overrides.webhook }] : []);
    if (table === "service_monitoring_view") return json(res, 200, overrides.services ?? [SERVICE]);
    if (table === "subscriptions") return json(res, 200, overrides.subscription ? [overrides.subscription] : []);
    if (table === "maintenance_windows") return json(res, 200, req.url!.includes("maintenance_window_services") ? overrides.maintenance ?? [] : []);
    if (table === "incidents") return json(res, 200, overrides.openIncident ? [{ status_page_id: "p1" }] : []);
    if (table === "status_pages") return json(res, 200, [{ id: "p1", name: "Acme", slug: "acme", user_id: "11111111-1111-4111-8111-111111111111" }]);
    if (table === "subscribers") return json(res, 200, [{ email: "sub@example.com", token: "t" }]);
    if (req.url!.startsWith("/auth/v1/admin/users/11111111-1111-4111-8111-111111111111")) return json(res, 200, { id: "11111111-1111-4111-8111-111111111111", email: "owner@example.com" });
    return json(res, 200, []);
  };
}

const written = (method: string, table: string) => writes.filter((w) => w.method === method && w.table === table);
const savedState = () => (written("POST", "service_monitor_state")[0].body as Record<string, unknown>[])[0];
const secondsUntilNextCheck = (since: number) => (Date.parse(String(savedState().next_check_at)) - since) / 1000;
const inMaintenance = [{ state: "in_progress", maintenance_window_services: [{ service_id: "s1" }] }];
const maintenanceOver = [{ state: "completed", maintenance_window_services: [{ service_id: "s1" }] }];

const publicDns = async () => ["93.184.216.34"];
const down: typeof fetch = async () => new Response("down", { status: 503 });
const up: typeof fetch = async () => new Response("ok", { status: 200 });

beforeEach(() => {
  requests = [];
  writes = [];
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

  it("records daily stats, and still alerts when the v2 migration is missing", async () => {
    const supabase = await fakeSupabase(database({ noMigration: true }));
    const result = await runChecks(supabase, { lookupHost: publicDns, fetch: down });
    expect(result.status).toBe(200);
    expect(requests).toContain("POST /rest/v1/rpc/record_service_checks");
    expect(sendOwnerStatusAlert).toHaveBeenCalledWith(expect.objectContaining({ reason: "HTTP 503" }));
  });

  it("posts recovery to chat with the downtime and a way to resolve the incident", async () => {
    const hook = "https://discord.com/api/webhooks/1/abc";
    const realFetch = globalThis.fetch;
    let posted = "";
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input) !== hook) return realFetch(input, init);
      posted = JSON.parse(String(init?.body)).content;
      return new Response(null, { status: 204 });
    }) as typeof fetch;
    try {
      const supabase = await fakeSupabase(database({
        webhook: hook,
        services: [{ ...SERVICE, status: "outage", consecutive_failures: 0 }],
        outageStart: new Date(Date.now() - 14 * 60_000 - 5_000).toISOString(),
        openIncident: true,
      }));
      await runChecks(supabase, { lookupHost: publicDns, fetch: up });
    } finally {
      globalThis.fetch = realFetch;
    }
    expect(posted).toContain("API is back up after 14 minutes");
    expect(posted).toContain("open incident");
    expect(posted).toContain("https://statsy.page/dashboard/acme");
  });

  it("closes logged outages whose service is no longer down or monitored", async () => {
    const supabase = await fakeSupabase(database({ staleOutage: true }));
    await runChecks(supabase, { lookupHost: publicDns, fetch: up });
    expect(written("PATCH", "service_outages").map((w) => w.query)).toEqual(["id=in.(o1)"]);
  });

  it("posts outages to the page's chat webhook", async () => {
    const hook = "https://discord.com/api/webhooks/1/abc";
    const realFetch = globalThis.fetch;
    const posted: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input) !== hook) return realFetch(input, init);
      posted.push(JSON.parse(String(init?.body)).content);
      return new Response(null, { status: 204 });
    }) as typeof fetch;
    try {
      const supabase = await fakeSupabase(database({ webhook: hook }));
      await runChecks(supabase, { lookupHost: publicDns, fetch: down });
    } finally {
      globalThis.fetch = realFetch;
    }
    expect(posted).toHaveLength(1);
    expect(posted[0]).toContain("API: outage (HTTP 503)");
    expect(posted[0]).toContain("https://statsy.page/dashboard/acme");
    expect(posted[0]).toContain("https://acme.statsy.page");
  });

  it("only accepts real Discord and Slack webhook hosts", () => {
    expect(webhookKind("https://discord.com/api/webhooks/1/a")).toBe("discord");
    expect(webhookKind("https://hooks.slack.com/services/T/B/x")).toBe("slack");
    for (const bad of ["http://discord.com/api/webhooks/1/a", "https://discord.com.evil.com/api/webhooks/1", "https://discord.com@10.0.0.1/api/webhooks/1", "https://169.254.169.254/services/", "nope"]) {
      expect(webhookKind(bad)).toBeNull();
    }
  });

  it("never pings private addresses", async () => {
    const ping = vi.fn(up);
    for (const monitor_url of ["http://127.0.0.1/", "http://[::1]/", "http://10.0.0.5/", "http://internal.example.com/"]) {
      const supabase = await fakeSupabase(database({ services: [{ ...SERVICE, monitor_url }] }));
      await runChecks(supabase, { lookupHost: async () => ["192.168.1.10"], fetch: ping });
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

describe("timing", () => {
  it("rechecks a first failure on the next run, on every plan", async () => {
    const supabase = await fakeSupabase(database({ services: [{ ...SERVICE, consecutive_failures: 0 }] }));
    const start = Date.now();
    await runChecks(supabase, { lookupHost: publicDns, fetch: down });
    expect(savedState().consecutive_failures).toBe(1);
    expect(secondsUntilNextCheck(start)).toBeGreaterThanOrEqual(30);
    expect(secondsUntilNextCheck(start)).toBeLessThan(35);
    expect(sendOwnerStatusAlert).not.toHaveBeenCalled();
  });

  it("schedules from the start of the run, half a minute early", async () => {
    const supabase = await fakeSupabase(database());
    const start = Date.now();
    await runChecks(supabase, { lookupHost: publicDns, fetch: up });
    expect(secondsUntilNextCheck(start)).toBeGreaterThanOrEqual(270);
    expect(secondsUntilNextCheck(start)).toBeLessThan(275);
  });

  it("keeps Pro checks during the past_due grace period only", async () => {
    for (const [daysAgo, seconds] of [[3, 30], [8, 270]]) {
      writes = [];
      const supabase = await fakeSupabase(database({
        subscription: { user_id: SERVICE.user_id, plan: "pro", status: "past_due", current_period_end: new Date(Date.now() - daysAgo * 86400000).toISOString() },
      }));
      const start = Date.now();
      await runChecks(supabase, { lookupHost: publicDns, fetch: up });
      expect(Math.floor(secondsUntilNextCheck(start) / 10) * 10).toBe(seconds);
      server!.closeAllConnections();
      await new Promise<void>((r) => server!.close(() => r()));
      server = undefined;
    }
  });
});

describe("recovery", () => {
  const OUT = { ...SERVICE, status: "outage", consecutive_failures: 4 };

  it("waits for a second good check, soon after the first", async () => {
    const supabase = await fakeSupabase(database({ services: [OUT] }));
    const start = Date.now();
    await runChecks(supabase, { lookupHost: publicDns, fetch: up });
    expect(written("PATCH", "services")).toHaveLength(0);
    expect(savedState().consecutive_failures).toBe(0);
    expect(secondsUntilNextCheck(start)).toBeLessThan(35);
    expect(sendOwnerStatusAlert).not.toHaveBeenCalled();
  });

  it("starts over when the site fails between the two", async () => {
    const supabase = await fakeSupabase(database({ services: [{ ...OUT, consecutive_failures: 0 }] }));
    await runChecks(supabase, { lookupHost: publicDns, fetch: down });
    expect(savedState().consecutive_failures).toBe(1);
    expect(written("PATCH", "services")).toHaveLength(0);
  });

  it("announces the second good check with the downtime and any open incident", async () => {
    const supabase = await fakeSupabase(database({
      services: [{ ...OUT, consecutive_failures: 0 }],
      outageStart: new Date(Date.now() - 14 * 60_000 - 5_000).toISOString(),
      openIncident: true,
    }));
    await runChecks(supabase, { lookupHost: publicDns, fetch: up });
    const alert = vi.mocked(sendOwnerStatusAlert).mock.calls[0][0];
    expect(alert).toMatchObject({ newStatus: "operational", hasOpenIncident: true });
    expect(formatDowntime(alert.downtimeMs!)).toBe("14 minutes");
    expect(sendSubscriberStatusChangeAlert).toHaveBeenCalledOnce();
    expect(written("PATCH", "service_outages")[0].body).toHaveProperty("ended_at");
  });

  it("still announces recovery without the outage table", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const supabase = await fakeSupabase(database({ services: [{ ...OUT, consecutive_failures: 0 }], noMigration: true }));
    await runChecks(supabase, { lookupHost: publicDns, fetch: up });
    expect(sendOwnerStatusAlert).toHaveBeenCalledWith(expect.objectContaining({ newStatus: "operational", downtimeMs: null }));
    expect(sendSubscriberStatusChangeAlert).toHaveBeenCalledOnce();
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});

describe("alerts", () => {
  it("sends nothing when another run already changed the status", async () => {
    const supabase = await fakeSupabase(database({ lostRace: true }));
    await runChecks(supabase, { lookupHost: publicDns, fetch: down });
    expect(written("PATCH", "services")[0].query).toContain("status=eq.operational");
    expect(sendOwnerStatusAlert).not.toHaveBeenCalled();
    expect(sendSubscriberStatusChangeAlert).not.toHaveBeenCalled();
    expect(written("POST", "service_outages")).toHaveLength(0);
  });

  it("logs the outage and tells the owner before subscribers", async () => {
    const order: string[] = [];
    vi.mocked(sendOwnerStatusAlert).mockImplementationOnce(async () => {
      await new Promise((r) => setTimeout(r, 50));
      order.push("owner");
      return undefined as never;
    });
    vi.mocked(sendSubscriberStatusChangeAlert).mockImplementationOnce(async () => {
      order.push("subscribers");
      return { sent: 1, failed: 0 };
    });
    const supabase = await fakeSupabase(database());
    await runChecks(supabase, { lookupHost: publicDns, fetch: down });
    expect(order).toEqual(["owner", "subscribers"]);
    expect(written("POST", "service_outages")[0].body).toMatchObject({ service_id: "s1", status_page_id: "p1", reason: "HTTP 503" });
  });

  it("tells only the owner during maintenance, and records no downtime", async () => {
    const supabase = await fakeSupabase(database({ maintenance: inMaintenance }));
    await runChecks(supabase, { lookupHost: publicDns, fetch: down });
    expect(sendOwnerStatusAlert).toHaveBeenCalledWith(expect.objectContaining({ newStatus: "outage", inMaintenance: true }));
    expect(sendSubscriberStatusChangeAlert).not.toHaveBeenCalled();
    expect(requests).not.toContain("POST /rest/v1/rpc/record_service_checks");
    expect(written("POST", "service_outages")).toHaveLength(0);
  });

  it("tells subscribers about a recovery during maintenance if they heard about the outage", async () => {
    const outageStart = new Date(Date.now() - 20 * 60_000).toISOString();
    const recovering = [{ ...SERVICE, status: "outage", consecutive_failures: 0 }];
    const supabase = await fakeSupabase(database({ services: recovering, maintenance: inMaintenance, outageStart }));
    await runChecks(supabase, { lookupHost: publicDns, fetch: up });
    expect(sendSubscriberStatusChangeAlert).toHaveBeenCalledWith(expect.objectContaining({ newStatus: "operational" }));
    expect(sendOwnerStatusAlert).toHaveBeenCalledWith(expect.objectContaining({ inMaintenance: false }));
  });

  it("announces an outage once if it outlasts its maintenance window", async () => {
    const stillDown = [{ ...SERVICE, status: "outage", consecutive_failures: 3 }];
    for (const outageAlreadyOpen of [false, true]) {
      const supabase = await fakeSupabase(database({ services: stillDown, maintenance: maintenanceOver, outageAlreadyOpen }));
      await runChecks(supabase, { lookupHost: publicDns, fetch: down });
      server!.closeAllConnections();
      await new Promise<void>((r) => server!.close(() => r()));
      server = undefined;
    }
    expect(sendSubscriberStatusChangeAlert).toHaveBeenCalledOnce();
  });
});

describe("probeUrl", () => {
  const redirect = (to: string) => new Response(null, { status: 302, headers: { location: to } });

  it("follows redirects to the page visitors get", async () => {
    const ping: typeof fetch = async (url) => (String(url).endsWith("/login") ? new Response("ok") : redirect("/login"));
    expect(await probeUrl("https://a.com/", publicDns, ping)).toMatchObject({ outcome: "up", statusCode: 200 });
  });

  it("sees an outage behind a redirect", async () => {
    const ping: typeof fetch = async (url) => (String(url) === "https://www.a.com/" ? new Response("", { status: 502 }) : redirect("https://www.a.com/"));
    expect(await probeUrl("https://a.com/", publicDns, ping)).toMatchObject({ outcome: "down", reason: "HTTP 502" });
  });

  it("never requests a private address after a redirect", async () => {
    for (const target of ["http://169.254.169.254/latest", "http://[::ffff:7f00:1]/", "http://198.18.0.1/", "http://224.0.0.1/", "http://[ff02::1]/", "file:///etc/passwd"]) {
      const ping = vi.fn(async () => redirect(target));
      expect(await probeUrl("https://a.com/", publicDns, ping)).toMatchObject({ outcome: "down" });
      expect(ping).toHaveBeenCalledOnce();
    }
  });

  it("calls a redirect loop down after five hops", async () => {
    const ping = vi.fn(async () => redirect("/"));
    expect(await probeUrl("https://a.com/", publicDns, ping)).toMatchObject({ outcome: "down", reason: "too many redirects" });
    expect(ping).toHaveBeenCalledTimes(6);
  });

  it("isn't fooled by a cookie check, and keeps cookies on their own site", async () => {
    const ping = vi.fn<typeof fetch>(async (url, init) => {
      if (String(url).startsWith("https://b.com")) return new Response("ok");
      const cookie = new Headers(init?.headers).get("cookie");
      return cookie === "seen=1"
        ? redirect("https://b.com/")
        : new Response(null, { status: 302, headers: { location: "/", "set-cookie": "seen=1; Path=/" } });
    });
    expect((await probeUrl("https://a.com/", publicDns, ping)).outcome).toBe("up");
    expect(new Headers(ping.mock.calls[2][1]?.headers).get("cookie")).toBeNull();
  });

  it("gives up on a stuck DNS lookup or redirect after one timeout", async () => {
    vi.useFakeTimers();
    try {
      const probe = probeUrl("https://a.com/", () => new Promise(() => {}), up);
      await vi.advanceTimersByTimeAsync(5_000);
      expect(await probe).toMatchObject({ outcome: "down", reason: "no response within 5 seconds" });
    } finally {
      vi.useRealTimers();
    }
  });

  it("checks every DNS record, in both families", async () => {
    const ping = vi.fn(up);
    const second = async (_: string, family: 4 | 6) => (family === 4 ? ["93.184.216.34", "10.0.0.5"] : []);
    const v6 = async (_: string, family: 4 | 6) => (family === 4 ? ["93.184.216.34"] : ["fd00::1"]);
    for (const lookup of [second, v6]) expect((await probeUrl("https://a.com/", lookup, ping)).outcome).toBe("blocked");
    expect(ping).not.toHaveBeenCalled();
  });

  it("recognises private addresses in every notation", () => {
    for (const ip of ["127.0.0.1", "::1", "::ffff:7f00:1", "::ffff:127.0.0.1", "0:0:0:0:0:ffff:a00:1", "64:ff9b::a9fe:a9fe", "fe80::1", "fd12::1"]) {
      expect(isPrivateIp(ip)).toBe(true);
    }
    for (const ip of ["93.184.216.34", "::ffff:5db8:d822", "2606:4700::1111"]) expect(isPrivateIp(ip)).toBe(false);
  });
});
