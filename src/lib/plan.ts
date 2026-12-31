import { createClient } from "@/lib/supabase/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { createTimeoutFetch, isTransientDbError, PUBLIC_DB_LIMITS } from "@/lib/supabase/resilience";
import { unstable_cache } from "next/cache";
import { graceEndsAt, resolvePlan, type Plan, type GraceInfo, type SubscriptionInfo } from "@/lib/plan-shared";
export type { Plan, GraceInfo } from "@/lib/plan-shared";
export { PLAN_LIMITS } from "@/lib/plan-shared";

type SubscriptionRow = SubscriptionInfo | null;

export type TrialInfo = {
  isTrialing: boolean;
  endsAt: Date | null;
  daysLeft: number;
};

// Per-user cached subscription fetch — invalidated by Paddle webhook via
// revalidateTag(`user-plan-${userId}`). Service role client used so no
// session cookies are baked into the cache entry.
function getSubscriptionCache(userId: string) {
  return unstable_cache(
    async (): Promise<SubscriptionRow> => {
      const supabase = createServiceClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        { global: { fetch: createTimeoutFetch(PUBLIC_DB_LIMITS) } },
      );
      const { data, error } = await supabase
        .from("subscriptions")
        .select("plan, status, current_period_end")
        .eq("user_id", userId)
        .single();
      // Throwing keeps this out of the cache. Returning null would cache a
      // paying user as free for an hour.
      if (isTransientDbError(error)) {
        throw new Error("Subscription lookup failed: database unavailable");
      }
      return data ?? null;
    },
    [`subscription-${userId}`],
    { tags: [`user-plan-${userId}`], revalidate: 3600 },
  );
}

function computePlanAndGrace(data: SubscriptionRow): { plan: Plan; graceInfo: GraceInfo; trialInfo: TrialInfo } {
  const noTrial: TrialInfo = { isTrialing: false, endsAt: null, daysLeft: 0 };

  if (!data) {
    return { plan: "free", graceInfo: { inGrace: false, endsAt: null, daysLeft: 0 }, trialInfo: noTrial };
  }

  const plan = resolvePlan(data);
  let graceInfo: GraceInfo = { inGrace: false, endsAt: null, daysLeft: 0 };
  let trialInfo: TrialInfo = noTrial;
  const daysUntil = (end: Date) => Math.max(0, Math.ceil((end.getTime() - Date.now()) / 86400000));

  if (plan === "pro" && data.status === "trialing" && data.current_period_end) {
    const endsAt = new Date(data.current_period_end);
    trialInfo = { isTrialing: true, endsAt, daysLeft: daysUntil(endsAt) };
  } else if (data.status === "past_due" && data.current_period_end) {
    const endsAt = graceEndsAt(data.current_period_end);
    graceInfo = { inGrace: plan === "pro", endsAt, daysLeft: daysUntil(endsAt) };
  }

  return { plan, graceInfo, trialInfo };
}

export async function getUserPlanAndGrace(
  userId: string,
): Promise<{ plan: Plan; graceInfo: GraceInfo; trialInfo: TrialInfo }> {
  const data = await getSubscriptionCache(userId)();
  return computePlanAndGrace(data);
}

// Used by API routes and pages that need plan only (no grace info needed).
export async function getUserPlan(userId: string): Promise<Plan> {
  return (await getUserPlanAndGrace(userId)).plan;
}

export async function getUserPlanFull(userId: string) {
  const supabase = await createClient();

  const { data } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("user_id", userId)
    .single();

  return data ?? null;
}
