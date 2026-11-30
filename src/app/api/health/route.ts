import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createTimeoutFetch } from "@/lib/supabase/resilience";

export async function GET() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { global: { fetch: createTimeoutFetch({ requestMs: 8_000, totalMs: 8_000 }) } },
  );

  const { error } = await supabase.from("status_pages").select("id").limit(1);

  if (error) {
    return NextResponse.json({ ok: false, error: "db_unreachable" }, { status: 503 });
  }

  return NextResponse.json({ ok: true });
}