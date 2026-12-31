import { createClient } from "@supabase/supabase-js";
import { createTimeoutFetch } from "@/lib/supabase/resilience";
import { buildUptime, dayWindow, type DailyStat, type UptimeMap } from "@/lib/uptime";

// History is extra detail, so any failure returns nothing instead of breaking the page.
export async function getUptime(serviceIds: string[], days: number, withResponse = false): Promise<UptimeMap> {
  if (serviceIds.length === 0) return {};
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { global: { fetch: createTimeoutFetch({ requestMs: 4_000, totalMs: 4_000 }) } },
  );
  const today = new Date();
  const { data, error } = await supabase
    .from("service_daily_stats")
    .select("service_id, day, checks, failures, response_ms_total")
    .in("service_id", serviceIds)
    .gte("day", dayWindow(days, today)[0]);
  if (error) return {};
  return buildUptime(data as DailyStat[], days, today, withResponse);
}
