import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createTimeoutFetch } from "@/lib/supabase/resilience";
import type { Tally } from "@/lib/send-once";

// Stops new work half a minute before Vercel ends a 300 second run.
const RUN_MS = 270_000;

export type JobOptions = { now: number; deadline: number; dryRun: boolean };

// Checks the secret, then answers with counts only. ?dry=1 sends and saves nothing.
export async function runJob(
  req: NextRequest,
  name: string,
  job: (supabase: SupabaseClient, options: JobOptions) => Promise<Tally>,
) {
  const auth = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: createTimeoutFetch({ requestMs: 10_000, totalMs: RUN_MS + 20_000 }) },
  });
  const now = Date.now();
  const dryRun = req.nextUrl.searchParams.get("dry") === "1";
  try {
    const counts = await job(supabase, { now, deadline: now + RUN_MS, dryRun });
    if (counts.failed || counts.out_of_time) console.error(`${name} incomplete:`, counts);
    return NextResponse.json({ dryRun, ...counts });
  } catch (e) {
    console.error(`${name} failed:`, e);
    return NextResponse.json({ error: "Job failed" }, { status: 500 });
  }
}
