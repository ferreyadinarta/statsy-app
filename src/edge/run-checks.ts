import "./env";
import { createClient } from "@supabase/supabase-js";
import { runChecks } from "@/lib/monitoring/run-checks";
import { createTimeoutFetch } from "@/lib/supabase/resilience";

declare const Deno: {
  env: { get(name: string): string | undefined };
  resolveDns(query: string, recordType: "A" | "AAAA"): Promise<string[]>;
  serve(handler: (req: Request) => Promise<Response>): unknown;
};

const DB_LIMITS = { requestMs: 8_000, totalMs: 60_000 };
const LOCK_MS = 120_000;

let activeRunStartedAt: number | null = null;

function serviceRoleKey(): string | undefined {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  try {
    return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default;
  } catch {
    return undefined;
  }
}

async function lookupHost(hostname: string, family: 4 | 6): Promise<string> {
  const [address] = await Deno.resolveDns(hostname, family === 4 ? "A" : "AAAA");
  if (!address) throw new Error(`No ${family === 4 ? "A" : "AAAA"} record for ${hostname}`);
  return address;
}

Deno.serve(async (req) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = Deno.env.get("SUPABASE_URL");
  const key = serviceRoleKey();
  if (!url || !key) {
    return Response.json({ error: "Missing Supabase credentials" }, { status: 500 });
  }

  const startedAt = Date.now();
  if (activeRunStartedAt !== null && startedAt - activeRunStartedAt < LOCK_MS) {
    return Response.json({ skipped: "previous run still active" });
  }

  activeRunStartedAt = startedAt;
  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: createTimeoutFetch(DB_LIMITS) },
    });
    const { status, body } = await runChecks(supabase, { lookupHost });
    return Response.json(body, { status });
  } finally {
    if (activeRunStartedAt === startedAt) activeRunStartedAt = null;
  }
});
