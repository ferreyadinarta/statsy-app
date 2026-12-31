import { NextRequest } from "next/server";
import { runJob } from "@/lib/cron";
import { runWeeklyDigest } from "@/lib/weekly-digest";

// Runs Mondays from vercel.json. Safe to call again: each user gets one per ISO week.
export const maxDuration = 300;

export function GET(req: NextRequest) {
    return runJob(req, "weekly-digest", runWeeklyDigest);
}
