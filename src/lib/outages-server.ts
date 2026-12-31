import { createClient } from "@supabase/supabase-js";
import type { Outage } from "@/lib/outages";
import { createTimeoutFetch } from "@/lib/supabase/resilience";

type PageOutage = Outage & { status_page_id: string };

// Includes outages that began earlier but were still open in the window.
// Any failure, such as a missing table, returns nothing instead of breaking the page.
export async function getRecentOutagesForPages(statusPageIds: string[], days: number): Promise<PageOutage[]> {
  if (statusPageIds.length === 0) return [];
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { global: { fetch: createTimeoutFetch({ requestMs: 4_000, totalMs: 4_000 }) } },
  );
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from("service_outages")
    .select("id, service_id, status_page_id, started_at, ended_at, reason")
    .in("status_page_id", statusPageIds)
    .or(`ended_at.is.null,ended_at.gte.${since}`)
    .order("started_at", { ascending: false });
  return error ? [] : (data as PageOutage[]);
}

export async function getRecentOutages(statusPageId: string, days: number): Promise<Outage[]> {
  const rows = await getRecentOutagesForPages([statusPageId], days);
  return rows.map(({ id, service_id, started_at, ended_at, reason }) => ({ id, service_id, started_at, ended_at, reason }));
}
