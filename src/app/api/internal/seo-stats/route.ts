import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createSign, timingSafeEqual } from "crypto";
import sitemap from "@/app/sitemap";
import { cleanSource, findOpportunities, withChange } from "@/lib/seo-insights";
import { createTimeoutFetch } from "@/lib/supabase/resilience";

// Read-only marketing stats for the daily SEO agent: Google Search Console
// performance, index coverage and signup counts. Protected by SEO_STATS_TOKEN (Bearer).
// Ask for one part at a time with ?part=search, ?part=signups or ?part=index.
// Without it you get search and signups, not the slower index check.
//
// Env:
//   SEO_STATS_TOKEN              random secret shared with the agent
//   GSC_SERVICE_ACCOUNT_JSON     Google service account key (JSON string)
//   GSC_SITE_URL                 e.g. "sc-domain:statsy.page" or "https://statsy.page/"

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DAY_MS = 24 * 60 * 60 * 1000;
// Search Console data lags ~2-3 days; end the window before the gap.
const GSC_LAG_DAYS = 3;
const WINDOW_DAYS = 28;
const MAX_INSPECTIONS = 60;

function authorized(req: NextRequest): boolean {
  const expected = process.env.SEO_STATS_TOKEN;
  const header = req.headers.get("authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function base64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

async function getGoogleAccessToken(): Promise<string> {
  const key = JSON.parse(process.env.GSC_SERVICE_ACCOUNT_JSON!) as {
    client_email: string;
    private_key: string;
  };
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(
    JSON.stringify({
      iss: key.client_email,
      scope: "https://www.googleapis.com/auth/webmasters.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  const signature = base64url(signer.sign(key.private_key));

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claims}.${signature}`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`google_token_${res.status}`);
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

type GscRow = { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number };

async function querySearchConsole(
  token: string,
  startDate: string,
  endDate: string,
  dimensions: string[],
  rowLimit: number,
) {
  const site = encodeURIComponent(process.env.GSC_SITE_URL!);
  const res = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${site}/searchAnalytics/query`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ startDate, endDate, dimensions, rowLimit }),
      signal: AbortSignal.timeout(20_000),
    },
  );
  if (!res.ok) throw new Error(`gsc_${res.status}`);
  const data = (await res.json()) as { rows?: GscRow[] };
  return (data.rows ?? []).map((r) => ({
    key: r.keys?.join(" | ") ?? "total",
    keys: r.keys ?? [],
    clicks: r.clicks,
    impressions: r.impressions,
    ctr: Math.round(r.ctr * 1000) / 10,
    position: Math.round(r.position * 10) / 10,
  }));
}

function slim<T extends { keys: string[] }>(source: T): Omit<T, "keys"> {
  const { keys: _, ...row } = source;
  void _;
  return row;
}

async function getSearchConsoleStats() {
  if (!process.env.GSC_SERVICE_ACCOUNT_JSON || !process.env.GSC_SITE_URL) {
    return { error: "gsc_not_configured" };
  }
  const end = new Date(Date.now() - GSC_LAG_DAYS * DAY_MS);
  const [startDate, endDate] = [isoDate(new Date(end.getTime() - (WINDOW_DAYS - 1) * DAY_MS)), isoDate(end)];
  const prevStart = isoDate(new Date(end.getTime() - (2 * WINDOW_DAYS - 1) * DAY_MS));
  const prevEnd = isoDate(new Date(end.getTime() - WINDOW_DAYS * DAY_MS));

  try {
    const token = await getGoogleAccessToken();
    const query = (dimensions: string[], rowLimit: number, previous = false) =>
      querySearchConsole(token, previous ? prevStart : startDate, previous ? prevEnd : endDate, dimensions, rowLimit);
    const [totals, prevTotals, byQuery, prevByQuery, byPage, prevByPage, byPageQuery, byDate, byCountry, byDevice] = await Promise.all([
      query([], 1), query([], 1, true),
      query(["query"], 150), query(["query"], 500, true),
      query(["page"], 100), query(["page"], 100, true),
      query(["page", "query"], 1000),
      query(["date"], WINDOW_DAYS), query(["country"], 8), query(["device"], 3),
    ]);
    const pairs = byPageQuery.map(({ keys, ...r }) => ({ ...r, page: keys[0], query: keys[1] }));
    return {
      startDate, endDate,
      totals: totals[0] ?? null,
      previousTotals: prevTotals[0] ?? null,
      opportunities: findOpportunities(pairs, byPage, prevByPage),
      byQuery: withChange(byQuery, prevByQuery).map(slim),
      byPage: withChange(byPage, prevByPage).map(slim),
      byDate: byDate.map(slim), byCountry: byCountry.map(slim), byDevice: byDevice.map(slim),
    };
  } catch (e) {
    return { startDate, endDate, error: e instanceof Error ? e.message : "gsc_failed" };
  }
}

// Whether Google has each sitemap page in its index, and when it last looked.
async function getIndexStatus() {
  if (!process.env.GSC_SERVICE_ACCOUNT_JSON || !process.env.GSC_SITE_URL) {
    return { error: "gsc_not_configured" };
  }
  try {
    const token = await getGoogleAccessToken();
    const urls = (await sitemap()).map((e) => e.url).slice(0, MAX_INSPECTIONS);
    const pages = await mapLimit(urls, 8, async (url) => {
      try {
        const res = await fetch("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ inspectionUrl: url, siteUrl: process.env.GSC_SITE_URL }),
          signal: AbortSignal.timeout(20_000),
        });
        if (!res.ok) return { url, error: `inspect_${res.status}` };
        const status = ((await res.json()) as { inspectionResult?: { indexStatusResult?: Record<string, string> } })
          .inspectionResult?.indexStatusResult;
        return {
          url,
          indexed: status?.verdict === "PASS",
          state: status?.coverageState ?? "unknown",
          lastCrawl: status?.lastCrawlTime ?? null,
          googleCanonical: status?.googleCanonical !== url ? status?.googleCanonical : undefined,
        };
      } catch {
        return { url, error: "inspect_timeout" };
      }
    });
    return {
      checked: pages.length,
      indexed: pages.filter((p) => "indexed" in p && p.indexed).length,
      notIndexed: pages.filter((p) => !("indexed" in p) || !p.indexed),
      pages,
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "inspect_failed" };
  }
}

async function mapLimit<T, R>(items: T[], limit: number, run: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await run(items[i]);
      }
    }),
  );
  return out;
}

async function getSignupStats() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { global: { fetch: createTimeoutFetch({ requestMs: 10_000, totalMs: 20_000 }) } },
  );
  const since = new Date(Date.now() - WINDOW_DAYS * DAY_MS).toISOString();

  const [{ data: pages, error: pagesError }, { data: users, error: usersError }, { data: allPages, error: allPagesError }] =
    await Promise.all([
      supabase.from("status_pages").select("created_at").gte("created_at", since),
      supabase.auth.admin.listUsers({ perPage: 1000 }),
      supabase.from("status_pages").select("user_id, services(monitor_url)"),
    ]);
  if (pagesError || usersError || allPagesError) return { error: "db_failed" };

  const perDay = (dates: string[]) =>
    dates.reduce<Record<string, number>>((acc, d) => {
      const day = d.slice(0, 10);
      acc[day] = (acc[day] ?? 0) + 1;
      return acc;
    }, {});

  const recentSignups = users.users.map((u) => u.created_at).filter((d) => d >= since);
  // How far recent signups got: page, then service, then a monitored URL.
  const recentIds = new Set(users.users.filter((u) => u.created_at >= since).map((u) => u.id));
  const monitoringIds = new Set((allPages ?? []).filter((p) => p.services.some((x) => x.monitor_url)).map((p) => p.user_id));
  const reached = (test: (services: { monitor_url: string | null }[]) => boolean) =>
    new Set((allPages ?? []).filter((p) => recentIds.has(p.user_id) && test(p.services)).map((p) => p.user_id)).size;

  const bySource = users.users
    .filter((u) => u.created_at >= since)
    .reduce<Record<string, { signups: number; monitoring: number }>>((acc, u) => {
      const source = cleanSource(u.user_metadata?.source) ?? "unknown";
      acc[source] ??= { signups: 0, monitoring: 0 };
      acc[source].signups++;
      if (monitoringIds.has(u.id)) acc[source].monitoring++;
      return acc;
    }, {});

  const pageDates = (pages ?? []).map((p) => p.created_at as string);

  return {
    since: since.slice(0, 10),
    totalUsers: users.users.length,
    signups: recentSignups.length,
    signupsPerDay: perDay(recentSignups),
    activation: {
      madePage: reached(() => true),
      addedService: reached((s) => s.length > 0),
      monitoring: reached((s) => s.some((x) => x.monitor_url)),
    },
    // The page each signup came from, and how many of them went on to monitor a URL.
    bySource,
    statusPagesCreated: pageDates.length,
    statusPagesPerDay: perDay(pageDates),
  };
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const part = req.nextUrl.searchParams.get("part");
  const [searchConsole, signups, index] = await Promise.all([
    !part || part === "search" ? getSearchConsoleStats() : undefined,
    !part || part === "signups" ? getSignupStats() : undefined,
    part === "index" ? getIndexStatus() : undefined,
  ]);
  return NextResponse.json(
    { generatedAt: new Date().toISOString(), searchConsole, signups, index },
    { headers: { "Cache-Control": "no-store" } },
  );
}
