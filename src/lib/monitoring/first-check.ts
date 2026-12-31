import { promises as dns } from "dns";
import type { SupabaseClient } from "@supabase/supabase-js";
import { probeUrl } from "./probe";

export type FirstCheck = { ok: boolean; message: string };

// Gives the owner a result right away. The scheduled checks still decide outages,
// so one failed first check only warns.
export async function runFirstCheck(
  supabase: SupabaseClient,
  serviceId: string,
  monitorUrl: string,
): Promise<{ check: FirstCheck; fields: Record<string, unknown> }> {
  const result = await probeUrl(
    monitorUrl,
    async (hostname, family) => (await dns.lookup(hostname, { family, all: true })).map((r) => r.address),
  );
  if (result.outcome === "blocked") {
    return { check: { ok: false, message: "That address is private, so Statsy can't check it." }, fields: {} };
  }

  const fields = {
    last_checked_at: new Date().toISOString(),
    response_time_ms: result.responseTimeMs,
    ...(result.outcome === "up" ? { status: "operational" } : {}),
  };
  const { error } = await supabase.from("services").update(fields).eq("id", serviceId);
  if (error) console.error("first check save error:", error);

  return {
    check: result.outcome === "up"
      ? { ok: true, message: `It's up. Responded in ${result.responseTimeMs}ms.` }
      : {
          ok: false,
          // Common with link shorteners and APIs: the site works, but nothing lives at this address.
          message: result.statusCode === 404
            ? "That address says page not found (404), so your page would show it as down. Use a link that always opens."
            : `First check failed: ${result.reason}. Is the URL right?`,
        },
    fields: error ? {} : fields,
  };
}
