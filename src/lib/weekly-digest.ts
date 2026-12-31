import type { SupabaseClient } from "@supabase/supabase-js";
import type { JobOptions } from "@/lib/cron";
import { sendWeeklyDigestEmail, type DigestPage } from "@/lib/email";
import { hasOptedOut, unsubscribeUrl } from "@/lib/email-preferences";
import { totalDowntimeMs } from "@/lib/outages";
import { getRecentOutagesForPages } from "@/lib/outages-server";
import { fetchAll, groupBy, sendOnce, tallyEach, type Tally } from "@/lib/send-once";
import { getUptime } from "@/lib/uptime-server";

const DAY = 24 * 60 * 60 * 1000;

type PageRow = {
  id: string;
  name: string;
  slug: string;
  user_id: string;
  services: { id: string; name: string; status: DigestPage["services"][number]["status"] }[];
  incidents: { id: string }[];
};

// "2026-W53": the week that contains this week's Thursday, in UTC.
export function isoWeek(time: number): string {
  const thursday = new Date(time);
  thursday.setUTCDate(thursday.getUTCDate() + 4 - (thursday.getUTCDay() || 7));
  const year = thursday.getUTCFullYear();
  const week = Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / (7 * DAY)) + 1;
  return `${year}-W${String(week).padStart(2, "0")}`;
}

// Something was measured or happened this week.
export function hasNews(page: DigestPage): boolean {
  return page.outageCount > 0 || page.incidentCount > 0 || page.services.some((s) => s.uptimePct !== null);
}

const defaults = {
  send: sendWeeklyDigestEmail as (email: Parameters<typeof sendWeeklyDigestEmail>[0]) => Promise<unknown>,
  loadUptime: getUptime,
  loadOutages: getRecentOutagesForPages,
};

export async function runWeeklyDigest(
  supabase: SupabaseClient,
  { now, deadline, dryRun }: JobOptions,
  { send, loadUptime, loadOutages }: typeof defaults = defaults,
): Promise<Tally> {
  const weekStart = now - 7 * DAY;
  const week = isoWeek(now);

  const rows = await fetchAll<PageRow>((from, to) =>
    supabase
      .from("status_pages")
      .select("id, name, slug, user_id, services (id, name, status), incidents (id)")
      // Older incidents still open count for this week too.
      .or(`created_at.gte.${new Date(weekStart).toISOString()},status.neq.resolved`, { referencedTable: "incidents" })
      .order("created_at", { ascending: true })
      .order("id")
      .range(from, to),
  );
  const byUser = groupBy(rows.filter((p) => p.services.length > 0), (p) => p.user_id);

  return tallyEach([...byUser], 3, deadline, ([userId, pages]) =>
    sendOnce(supabase.auth.admin, userId, "weekly_digest", async (user) => {
      if (!user.email) return { skip: "no_email" };
      if (hasOptedOut(user)) return { skip: "opted_out" };
      if (user.app_metadata?.weekly_digest === week) return { skip: "already_sent" };

      const [uptime, outages] = await Promise.all([
        loadUptime(pages.flatMap((p) => p.services.map((s) => s.id)), 7),
        loadOutages(pages.map((p) => p.id), 7),
      ]);
      const report = pages.map((page): DigestPage => {
        const pageOutages = outages.filter((o) => o.status_page_id === page.id);
        return {
          name: page.name,
          slug: page.slug,
          services: page.services.map((s) => ({
            name: s.name,
            status: s.status,
            uptimePct: uptime[s.id]?.uptimePct ?? null,
            measuredDays: uptime[s.id]?.measuredDays ?? 0,
            avgResponseMs: uptime[s.id]?.avgResponseMs ?? null,
          })),
          incidentCount: page.incidents.length,
          outageCount: pageOutages.length,
          downtimeMs: totalDowntimeMs(pageOutages, weekStart, now),
        };
      }).filter(hasNews);
      if (report.length === 0) return { skip: "nothing_to_report" };

      return {
        mark: week,
        send: () => send({
          to: user.email!,
          pages: report,
          unsubscribeUrl: unsubscribeUrl(userId),
          idempotencyKey: `weekly-digest/${userId}/${week}`,
        }),
      };
    }, dryRun),
  );
}
