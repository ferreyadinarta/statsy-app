export type Plan = "free" | "pro";

export type GraceInfo = {
  inGrace: boolean;
  endsAt: Date | null;
  daysLeft: number;
};

export const PLAN_LIMITS = {
  free: {
    pages: 1,
    services: 10,
    subscribers: 50,
    historyDays: 7,
    activeMaintenance: 1 as number | null,
  },
  pro: {
    pages: 3,
    services: 50,
    subscribers: 500,
    historyDays: 90,
    activeMaintenance: null as number | null,
  },
};

export type SubscriptionInfo = {
  plan: string;
  status: string;
  current_period_end: string | null;
};

const GRACE_MS = 7 * 24 * 60 * 60 * 1000;

export function graceEndsAt(periodEnd: string): Date {
  return new Date(new Date(periodEnd).getTime() + GRACE_MS);
}

// The one place that decides who has Pro.
export function resolvePlan(sub: SubscriptionInfo | null | undefined, now = new Date()): Plan {
  if (!sub) return "free";
  if (sub.status === "active" || sub.status === "trialing") return sub.plan === "pro" ? "pro" : "free";
  if (!sub.current_period_end) return "free";
  if (sub.status === "cancelled") return now < new Date(sub.current_period_end) ? "pro" : "free";
  if (sub.status === "past_due") return now < graceEndsAt(sub.current_period_end) ? "pro" : "free";
  return "free";
}
