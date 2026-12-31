import { NextRequest } from "next/server";
import { runJob } from "@/lib/cron";
import { runTrialReminders } from "@/lib/trial-reminders";

// Runs daily from vercel.json. Safe to call again: one email per trial end date and step.
export const maxDuration = 300;

export function GET(req: NextRequest) {
    return runJob(req, "trial-reminders", runTrialReminders);
}
