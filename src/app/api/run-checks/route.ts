import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { promises as dns } from "dns";
import { runChecks } from "@/lib/monitoring/run-checks";
import { createTimeoutFetch } from "@/lib/supabase/resilience";

// Fallback only: the scheduled runs use supabase/functions/run-checks.
export const maxDuration = 120;
const DB_LIMITS = { requestMs: 8_000, totalMs: 60_000 };

// Skips overlapping runs on this instance.
let activeRunStartedAt: number | null = null;

async function lookupHost(hostname: string, family: 4 | 6): Promise<string[]> {
  return (await dns.lookup(hostname, { family, all: true })).map((r) => r.address);
}

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const startedAt = Date.now();
  if (activeRunStartedAt !== null && startedAt - activeRunStartedAt < maxDuration * 1000) {
    return NextResponse.json({ skipped: "previous run still active" });
  }

  activeRunStartedAt = startedAt;
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { global: { fetch: createTimeoutFetch(DB_LIMITS) } },
    );
    const { status, body } = await runChecks(supabase, { lookupHost });
    return NextResponse.json(body, { status });
  } finally {
    if (activeRunStartedAt === startedAt) activeRunStartedAt = null;
  }
}
