import { createClient, type User } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { sendActivationEmail } from "@/lib/email";
import { hasOptedOut, unsubscribeUrl } from "@/lib/email-preferences";
import { activationStage, dueStep } from "@/lib/lifecycle";

// Runs daily from vercel.json. Add ?dry=1 to see who is due without sending.
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const dryRun = req.nextUrl.searchParams.get("dry") === "1";

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );

  const users: User[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return NextResponse.json({ error: "Failed to list users" }, { status: 500 });
    users.push(...data.users);
    if (data.users.length < 1000) break;
  }

  const now = Date.now();
  const due = users.flatMap((user) => {
    if (!user.email || !user.email_confirmed_at || hasOptedOut(user)) return [];
    const step = dueStep(user.created_at, user.app_metadata?.lifecycle ?? {}, now);
    return step ? [{ user, step }] : [];
  });
  if (due.length === 0) return NextResponse.json({ due: 0, sent: 0 });

  const { data: pages, error: pagesError } = await supabase
    .from("status_pages")
    .select("slug, user_id, services(monitor_url)")
    .in("user_id", due.map((d) => d.user.id))
    .order("created_at", { ascending: true });
  // Without pages, everyone would look like they never made one.
  if (pagesError || !pages) return NextResponse.json({ error: "Failed to load pages" }, { status: 500 });

  const counts: Record<string, number> = {};
  let sent = 0;
  let failed = 0;
  for (const { user, step } of due) {
    const own = pages.filter((p) => p.user_id === user.id);
    const stage = activationStage(own);
    if (!stage) continue;
    counts[stage] = (counts[stage] ?? 0) + 1;
    if (dryRun) continue;

    // Record first, so a failure means a missed email and never a repeated one.
    const { error: markError } = await supabase.auth.admin.updateUserById(user.id, {
      app_metadata: {
        lifecycle: { ...user.app_metadata?.lifecycle, [step]: new Date(now).toISOString() },
      },
    });
    if (markError) {
      failed++;
      continue;
    }
    try {
      const { error } = await sendActivationEmail({
        to: user.email!,
        stage,
        pageSlug: own[0]?.slug ?? null,
        unsubscribeUrl: unsubscribeUrl(user.id),
      });
      if (error) throw error;
      sent++;
    } catch (e) {
      failed++;
      console.error(`lifecycle email failed for user ${user.id}:`, e);
    }
  }

  return NextResponse.json({ stages: counts, sent, failed, dryRun });
}
