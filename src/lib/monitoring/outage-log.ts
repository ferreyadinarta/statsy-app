import type { SupabaseClient } from "@supabase/supabase-js";

type DbError = { code?: string | null } | null;

// The outage migration may not have been run yet, and that must stay silent.
function report(action: string, error: DbError) {
  const missingTable = ["PGRST205", "PGRST200", "42P01"].includes(error?.code ?? "");
  if (error && !missingTable) console.error(`outage log ${action} error:`, error);
}

// False when the service already has an open outage, or it couldn't be saved.
export async function openOutage(
  supabase: SupabaseClient,
  outage: { service_id: string; status_page_id: string; started_at: string; reason: string | null },
): Promise<boolean> {
  const { error } = await supabase.from("service_outages").insert(outage);
  if (error?.code !== "23505") report("open", error);
  return !error;
}

// The start of the outage it closed, null if none was open, undefined if unknown.
export async function closeOutage(
  supabase: SupabaseClient,
  serviceId: string,
  endedAt: string,
): Promise<string | null | undefined> {
  const { data, error } = await supabase
    .from("service_outages")
    .update({ ended_at: endedAt })
    .eq("service_id", serviceId)
    .is("ended_at", null)
    .select("started_at");
  if (error) {
    report("close", error);
    return undefined;
  }
  return (data?.[0]?.started_at as string | undefined) ?? null;
}

// Covers a status changed by hand, a removed monitor URL, or a close that failed to save.
export async function closeStaleOutages(supabase: SupabaseClient, endedAt: string): Promise<void> {
  const { data, error } = await supabase
    .from("service_outages")
    .select("id, services!inner(status, monitor_url)")
    .is("ended_at", null);
  if (error) return report("cleanup", error);
  const open = data as unknown as { id: string; services: { status: string; monitor_url: string | null } }[];
  const stale = open.filter((o) => o.services.status !== "outage" || !o.services.monitor_url).map((o) => o.id);
  if (stale.length === 0) return;
  const { error: closeError } = await supabase.from("service_outages").update({ ended_at: endedAt }).in("id", stale);
  report("cleanup", closeError);
}
