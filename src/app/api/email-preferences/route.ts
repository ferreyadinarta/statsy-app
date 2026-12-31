import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { isValidUnsubscribe } from "@/lib/email-preferences";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readUser(req: NextRequest): string | null {
  const userId = req.nextUrl.searchParams.get("u") ?? "";
  const token = req.nextUrl.searchParams.get("t") ?? "";
  return UUID_REGEX.test(userId) && isValidUnsubscribe(userId, token) ? userId : null;
}

function page(title: string, body: string, status = 200) {
  return new NextResponse(
    `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><meta name="robots" content="noindex"/><title>${title} - Statsy</title></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f5f2eb;color:#1a1714;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
<main style="background:white;border:1.5px solid #1a1714;border-radius:4px;box-shadow:6px 6px 0 #1a1714;padding:40px;margin:24px;max-width:420px;"><h1 style="margin:0 0 12px;font-size:1.4rem;letter-spacing:-0.03em;">${title}</h1>${body}</main></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
  );
}

const invalid = () => page("Invalid link", "<p>This link is invalid or has expired.</p>", 400);

// Mail scanners open links, so opening this only asks. The button does the change.
export async function GET(req: NextRequest) {
  if (!readUser(req)) return invalid();
  return page(
    "Stop Statsy emails?",
    `<p style="line-height:1.6;">You'll stop getting weekly reports and setup reminders. Alerts about your services will still arrive.</p>
<form method="post"><button style="background:#1a1714;color:#f5f2eb;border:0;border-radius:4px;padding:12px 24px;font-size:0.9rem;font-weight:600;cursor:pointer;">Stop these emails</button></form>`,
  );
}

export async function POST(req: NextRequest) {
  const userId = readUser(req);
  if (!userId) return invalid();
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  const { error } = await supabase.auth.admin.updateUserById(userId, {
    app_metadata: { email_opt_out: true },
  });
  if (error) {
    console.error("email opt-out error:", error);
    return page("Something went wrong", "<p>Please try again in a minute.</p>", 500);
  }
  return page("You're unsubscribed", "<p>You won't get weekly reports or reminders anymore.</p>");
}
