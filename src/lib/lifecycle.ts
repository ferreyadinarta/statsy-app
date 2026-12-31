import type { ActivationStage } from "@/lib/email";

const DAY = 24 * 60 * 60 * 1000;

// Two reminders at most. Windows are wide so a missed cron run doesn't skip anyone;
// app_metadata records what was sent. Accounts older than a week are never emailed.
const STEPS = [
  { key: "activation_1", fromDays: 1, toDays: 3 },
  { key: "activation_2", fromDays: 4, toDays: 7 },
] as const;

export type LifecycleStep = (typeof STEPS)[number]["key"];

export function dueStep(createdAt: string, sent: Record<string, unknown>, now: number): LifecycleStep | null {
  const age = (now - new Date(createdAt).getTime()) / DAY;
  const step = STEPS.find((s) => age >= s.fromDays && age < s.toDays);
  return step && !sent[step.key] ? step.key : null;
}

export function activationStage(
  pages: { services: { monitor_url: string | null }[] }[],
): ActivationStage | null {
  if (pages.length === 0) return "no_page";
  const services = pages.flatMap((p) => p.services);
  if (services.length === 0) return "no_service";
  return services.some((s) => s.monitor_url) ? null : "no_monitor";
}
