import { afterEach, describe, expect, it, vi } from "vitest";
import { getRecentOutages } from "./outages-server";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function respond(status: number, body: unknown) {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://db.test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "key");
  const request = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
  vi.stubGlobal("fetch", request);
  return request;
}

describe("getRecentOutages", () => {
  it("returns [] before the migration has run", async () => {
    respond(404, { code: "PGRST205", message: "missing" });
    expect(await getRecentOutages("p1", 7)).toEqual([]);
  });

  it("includes outages that are still open", async () => {
    const row = { id: "o1", service_id: "s1", started_at: "2026-12-01T00:00:00Z", ended_at: null, reason: "HTTP 503" };
    const request = respond(200, [{ ...row, status_page_id: "p1" }]);
    expect(await getRecentOutages("p1", 7)).toEqual([row]);
    expect(decodeURIComponent(String(request.mock.calls[0][0]))).toContain("or=(ended_at.is.null,ended_at.gte.");
  });
});
