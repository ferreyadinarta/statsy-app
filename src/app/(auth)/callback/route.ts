import { createClient } from "@/lib/supabase/server";
import { cleanSource } from "@/lib/seo-insights";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";

const VALID_OTP_TYPES: EmailOtpType[] = [
  "signup", "invite", "magiclink", "recovery", "email_change", "email",
];

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const token_hash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const type = VALID_OTP_TYPES.includes(rawType as EmailOtpType)
    ? (rawType as EmailOtpType)
    : null;
  const rawNext = searchParams.get("next") || (await cookies()).get("statsy_next")?.value || "/dashboard";
  // Only allow relative paths — block open redirects like //evil.com or https://evil.com
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";

  const supabase = await createClient();

  if (token_hash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash, type });
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  } else if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const source = cleanSource((await cookies()).get("statsy_source")?.value);
      // A new Google or GitHub account: record what brought them, like the email form does.
      if (source && data.user && !data.user.user_metadata?.source && Date.now() - Date.parse(data.user.created_at) < 10 * 60_000) {
        const { error: sourceError } = await supabase.auth.updateUser({ data: { source } });
        if (sourceError) console.error("[callback] source not saved:", sourceError.message);
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
