import { createServer, type RequestListener, type Server } from "http";
import type { AddressInfo } from "net";
import { createClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it } from "vitest";
import { processMaintenanceTransitions } from "../maintenance";
import { createTimeoutFetch, isTransientDbError } from "./resilience";

let server: Server | undefined;

async function startServer(handler: RequestListener) {
  server = createServer(handler);
  await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

function clientFor(url: string, limits: { requestMs: number; totalMs: number }) {
  return createClient(url, "test-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: createTimeoutFetch(limits) },
  });
}

afterEach(async () => {
  server?.closeAllConnections();
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()));
  server = undefined;
});

describe("createTimeoutFetch", () => {
  it("gives up on a stuck database without retrying", async () => {
    let requests = 0;
    const url = await startServer(() => {
      requests++;
    });

    const startedAt = Date.now();
    const { error } = await clientFor(url, { requestMs: 200, totalMs: 5_000 })
      .from("services")
      .select("id");

    expect(isTransientDbError(error)).toBe(true);
    expect(requests).toBe(1);
    expect(Date.now() - startedAt).toBeLessThan(900);
  });

  it("stops 503 retries once the total time is used up", async () => {
    let requests = 0;
    const url = await startServer((_req, res) => {
      requests++;
      res.writeHead(503).end("{}");
    });

    const startedAt = Date.now();
    const { error } = await clientFor(url, { requestMs: 200, totalMs: 500 })
      .from("services")
      .select("id");

    expect(isTransientDbError(error)).toBe(true);
    expect(requests).toBe(1);
    expect(Date.now() - startedAt).toBeLessThan(2_500);
  });

  it("also times out when the response body stalls", async () => {
    const url = await startServer((_req, res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.write("[");
    });

    const startedAt = Date.now();
    const response = await createTimeoutFetch({ requestMs: 200, totalMs: 5_000 })(url);

    await expect(response.text()).rejects.toThrow();
    expect(Date.now() - startedAt).toBeLessThan(1_500);
  });

  it("returns data normally", async () => {
    const url = await startServer((_req, res) => {
      res.writeHead(200, { "Content-Type": "application/json" }).end('[{"id":"a"}]');
    });

    const { data, error } = await clientFor(url, { requestMs: 2_000, totalMs: 2_000 })
      .from("services")
      .select("id");

    expect(error).toBeNull();
    expect(data).toEqual([{ id: "a" }]);
  });
});

describe("isTransientDbError", () => {
  it("is false when there is no error", () => {
    expect(isTransientDbError(null)).toBe(false);
  });

  it("is true for timeouts, overload, connection and gateway failures", () => {
    for (const code of ["", undefined, "57014", "53300", "08006", "PGRST000", "PGRST003"]) {
      expect(isTransientDbError({ code })).toBe(true);
    }
  });

  it("is false for missing rows and rejected queries", () => {
    for (const code of ["PGRST116", "PGRST200", "42501", "23505"]) {
      expect(isTransientDbError({ code })).toBe(false);
    }
  });
});

describe("processMaintenanceTransitions", () => {
  it("doesn't count or email a completion it couldn't save", async () => {
    const tables: string[] = [];
    const url = await startServer((req, res) => {
      tables.push(`${req.method} ${req.url!.split("?")[0]}`);
      if (req.method === "PATCH") {
        res.writeHead(500, { "Content-Type": "application/json" }).end('{"code":"57014"}');
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json" }).end(
        JSON.stringify([
          {
            id: "m1",
            status_page_id: "p1",
            title: "Upgrade",
            description: null,
            starts_at: "2020-01-01T00:00:00Z",
            ends_at: "2020-01-01T01:00:00Z",
            state: "in_progress",
            started_at: "2020-01-01T00:00:00Z",
            completed_at: null,
            notified_scheduled: true,
            notified_completed: false,
          },
        ]),
      );
    });

    const result = await processMaintenanceTransitions(
      clientFor(url, { requestMs: 2_000, totalMs: 5_000 }),
    );

    expect(result).toEqual({ started: 0, completed: 0, emailed: 0 });
    // No status page or subscriber lookup, so no email was prepared.
    expect(tables).toEqual([
      "GET /rest/v1/maintenance_windows",
      "PATCH /rest/v1/maintenance_windows",
    ]);
  });
});
