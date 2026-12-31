import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";
import { buildStatusFeed, feedUrl, loadStatusFeed, type FeedIncident, type FeedMaintenance } from "./status-feed";
import { buildUptime, responseChartDays, responsePath } from "./uptime";

const NOW = Date.parse("2026-12-31T12:00:00Z");
const page = { id: "p1", slug: "acme", name: "Acme & <Sons>", created_at: "2026-01-01T00:00:00+00:00", custom_domain: null as string | null, user_id: "u1" };
const incident: FeedIncident = {
  id: "i1", title: 'API <down> & "slow"', description: "First line\nsecond", status: "resolved", created_at: "2026-12-20T10:00:00+00:00",
  incident_updates: [
    { message: "Looking <script>alert(1)</script>", status: "investigating", created_at: "2026-12-20T10:00:00+00:00" },
    { message: "Fixed\u0000 it", status: "resolved", created_at: "2026-12-20T12:00:00+00:00" },
  ],
};
const maintenance: FeedMaintenance = {
  id: "m1", title: "Upgrade", description: null, starts_at: "2027-01-02T02:00:00+00:00", ends_at: "2027-01-02T04:00:00+00:00",
  state: "scheduled", started_at: null, completed_at: null, created_at: "2026-12-30T00:00:00+00:00", maintenance_window_services: [{ service_id: "s1" }, { service_id: "hidden" }],
};
const build = (extra = {}) => buildStatusFeed({ page, incidents: [incident], maintenance: [maintenance], services: [{ id: "s1", name: "API" }], now: NOW, ...extra });
const ids = (feed: string) => [...feed.matchAll(/<entry>\s*<id>([^<]+)</g)].map((m) => m[1]);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("buildStatusFeed", () => {
  it("escapes names, titles and messages", () => {
    const feed = build();
    expect(feed).toContain("<title>Acme &amp; &lt;Sons&gt; status</title>");
    expect(feed).toContain("<title>Resolved: API &lt;down&gt; &amp; &quot;slow&quot;</title>");
    // Once for HTML, once more for XML.
    expect(feed).toContain("&amp;lt;script&amp;gt;");
    expect(feed).not.toContain("<script");
    expect(feed).toContain("First line&lt;br/&gt;second");
    expect(feed).toContain("Fixed it");
    // Every tag that was opened is closed.
    const open = [...feed.matchAll(/<([a-z]+)(?:\s[^>]*[^/])?>/g)].length;
    expect([...feed.matchAll(/<\/[a-z]+>/g)]).toHaveLength(open);
  });

  it("drops characters XML can't hold but keeps emoji", () => {
    const feed = build({ incidents: [{ ...incident, title: "Bad\u0008\ud800 but \u{1f680}" }] });
    expect(feed).toContain("Resolved: Bad but \u{1f680}<");
  });

  it("puts the latest activity first", () => {
    const old = { ...incident, id: "i0", created_at: "2026-12-01T00:00:00Z", incident_updates: [] };
    const revived = { ...old, id: "i2", incident_updates: [{ message: "again", status: "monitoring", created_at: "2026-12-31T00:00:00Z" }] };
    const feed = build({ incidents: [old, incident, revived] });
    expect(ids(feed)).toEqual(["incident/i2", "maintenance/m1", "incident/i1", "incident/i0"].map((id) => `tag:statsy.page,2026:${id}`));
    expect(feed).toContain("<updated>2026-12-31T00:00:00.000Z</updated>");
    expect(feed.indexOf("Fixed it")).toBeLessThan(feed.indexOf("Looking"));
  });

  it("keeps ids when the address changes", () => {
    const moved = build({ page: { ...page, slug: "new", custom_domain: "status.acme.com" } });
    expect(ids(moved)).toEqual(ids(build()));
    expect(moved).toContain('href="https://status.acme.com/feed.xml"');
    expect(feedUrl(page)).toBe("https://acme.statsy.page/feed.xml");
  });

  it("names only services the page shows and follows the clock", () => {
    expect(build()).toContain("Affects: API&lt;");
    expect(build()).toContain("Scheduled maintenance: Upgrade");
    expect(build({ now: Date.parse("2027-01-02T03:00:00Z") })).toContain("Maintenance in progress: Upgrade");
    expect(build({ now: Date.parse("2027-01-03T00:00:00Z") })).toContain("Maintenance completed: Upgrade");
    expect(build({ maintenance: [{ ...maintenance, state: "cancelled" }] })).toContain("Maintenance cancelled: Upgrade");
  });
});

function stubDb(answer: (table: string, url: URL) => { status?: number; body: unknown }) {
  const urls: string[] = [];
  const request = async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    urls.push(decodeURIComponent(url.href));
    const { status = 200, body } = answer(url.pathname.split("/").pop()!, url);
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  };
  return { urls, request, db: createClient("http://db.test", "key", { global: { fetch: request } }) };
}

describe("loadStatusFeed", () => {
  const rows = (ownerPages: string[], found = true) => (table: string, url: URL) => ({
    body: table === "status_pages" ? (url.searchParams.has("slug") ? (found ? [page] : []) : ownerPages.map((id) => ({ id })))
      : table === "services" ? [{ id: "s1", name: "API" }]
      : table === "incidents" ? [incident] : [maintenance],
  });

  it("uses the plan's history window", async () => {
    const free = stubDb(rows(["p1"]));
    expect(await loadStatusFeed(free.db, "acme", async () => "free", NOW)).toMatchObject({ status: 200 });
    expect(free.urls.find((u) => u.includes("/incidents"))).toContain("created_at.gte.2026-12-24");
    expect(free.urls.find((u) => u.includes("/services"))).not.toContain("monitor_url");
    const pro = stubDb(rows(["p1"]));
    await loadStatusFeed(pro.db, "acme", async () => "pro", NOW);
    expect(pro.urls.find((u) => u.includes("/incidents"))).toContain("created_at.gte.2026-10-02");
  });

  it("returns 404 for unknown pages and 503 when the database is down", async () => {
    expect(await loadStatusFeed(stubDb(rows([], false)).db, "nope", async () => "free", NOW)).toEqual({ status: 404 });
    const down = stubDb((table, url) => table === "incidents" ? { status: 400, body: { code: "57014" } } : rows(["p1"])(table, url));
    expect(await loadStatusFeed(down.db, "acme", async () => "free", NOW)).toEqual({ status: 503 });
  });

  it("has no entries for a paused page", async () => {
    const { db, urls } = stubDb(rows(["older", "p1"]));
    const feed = await loadStatusFeed(db, "acme", async () => "free", NOW);
    expect(feed).toMatchObject({ status: 200 });
    expect("body" in feed && feed.body).not.toContain("<entry>");
    expect(urls.some((u) => u.includes("/incidents"))).toBe(false);
  });
});

describe("feed address", () => {
  const rewrite = async (url: string) =>
    (await proxy(new NextRequest(url, { headers: { host: new URL(url).host } }))).headers.get("x-middleware-rewrite");

  it("works on subdomains and custom domains", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://db.test");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "key");
    vi.stubGlobal("fetch", stubDb(() => ({ body: { slug: "acme" } })).request);
    expect(await rewrite("https://acme.statsy.page/feed.xml")).toBe("https://acme.statsy.page/acme/feed.xml");
    expect(await rewrite("https://status.acme.com/feed.xml")).toBe("https://status.acme.com/acme/feed.xml");
    expect(await rewrite("https://status.acme.com/other")).toBe("https://status.acme.com/acme");
  });
});

describe("response time chart", () => {
  const today = new Date("2026-12-31T10:00:00Z");
  const row = (day: number, ms = 100, failures = 0) => ({ service_id: "a", day: `2026-12-${day}`, checks: 10, failures, response_ms_total: ms * (10 - failures) });

  it("averages answered checks, and only when asked", () => {
    expect(buildUptime([row(31)], 7, today).a.responseDays).toBeUndefined();
    const days = buildUptime([row(31, 200, 5), row(30, 1, 10)], 7, today, true).a.responseDays!;
    expect(days.slice(-2).map((d) => d.ms)).toEqual([null, 200]);
  });

  it("needs five measured days and starts at the first", () => {
    const days = (n: number) => buildUptime(Array.from({ length: n }, (_, i) => row(31 - i)), 90, today, true).a.responseDays;
    expect(responseChartDays(days(4))).toEqual([]);
    expect(responseChartDays(days(5))).toHaveLength(5);
    expect(responseChartDays(undefined)).toEqual([]);
  });

  it("leaves gaps for days without data", () => {
    const days = [100, 50, null, 100, null, 25].map((ms, i) => ({ day: String(i), ms }));
    expect(responsePath(days, 100, 500, 100)).toBe("M0 0L100 50M300 0h0.01M500 75h0.01");
  });
});
