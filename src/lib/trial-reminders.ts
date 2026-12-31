import type { SupabaseClient } from "@supabase/supabase-js";
import type { JobOptions } from "@/lib/cron";
import { sendTrialEndingEmail } from "@/lib/email";
import { fetchAll, sendOnce, tallyEach, type Tally } from "@/lib/send-once";

const DAY = 24 * 60 * 60 * 1000;

// Each step stays due until the next one, so a missed or failed run catches up a day later.
export function trialStep(endsAt: string, now: number): { step: 3 | 1; daysLeft: number } | null {
  const left = (new Date(endsAt).getTime() - now) / DAY;
  if (!(left > 0) || left > 3.5) return null;
  return left <= 1.5 ? { step: 1, daysLeft: Math.round(left) } : { step: 3, daysLeft: Math.min(3, Math.round(left)) };
}

type Mark = { ends?: string; steps?: number[] };

export async function runTrialReminders(
  supabase: SupabaseClient,
  { now, deadline, dryRun }: JobOptions,
  send: (email: Parameters<typeof sendTrialEndingEmail>[0]) => Promise<unknown> = sendTrialEndingEmail,
): Promise<Tally> {
  const trials = await fetchAll<{ user_id: string; current_period_end: string }>((from, to) =>
    supabase
      .from("subscriptions")
      .select("user_id, current_period_end")
      .eq("status", "trialing")
      .gt("current_period_end", new Date(now).toISOString())
      .lte("current_period_end", new Date(now + 3.5 * DAY).toISOString())
      .order("user_id")
      .range(from, to),
  );

  return tallyEach(trials, 3, deadline, ({ user_id: userId, current_period_end: endsAt }) =>
    sendOnce(supabase.auth.admin, userId, "trial_reminder", (user) => {
      const due = trialStep(endsAt, now);
      if (!due) return { skip: "not_due" };
      if (!user.email) return { skip: "no_email" };
      const ends = new Date(endsAt).toISOString().slice(0, 10);
      const saved: Mark = user.app_metadata?.trial_reminder ?? {};
      const steps = saved.ends === ends ? saved.steps ?? [] : [];
      if (steps.includes(due.step)) return { skip: "already_sent" };
      return {
        mark: { ends, steps: [...steps, due.step] } satisfies Mark,
        send: () => send({
          to: user.email!,
          daysLeft: due.daysLeft,
          idempotencyKey: `trial-reminder/${userId}/${ends}/${due.step}`,
        }),
      };
    }, dryRun),
  );
}
