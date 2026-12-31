import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { cleanSource } from "@/lib/seo-insights";
import { normalizeUrl } from "@/lib/slug";
import { sendSignupConfirmationEmail } from "@/lib/email";

export async function POST(request: NextRequest) {
  const { email, password, site, plan, source } = await request.json();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  }
  if (!password || password.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
  }

  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );

  const redirectTo = `${process.env.NEXT_PUBLIC_APP_URL}/callback`;

  const { data, error } = await supabaseAdmin.auth.admin.generateLink({
    type: "signup",
    email,
    password,
    options: { redirectTo, data: { source: cleanSource(source) } },
  });

  if (error) {
    console.error("[signup] generateLink error:", error.message);
    const taken = error.code === "email_exists" || /already.*registered/i.test(error.message);
    return NextResponse.json(
      { error: taken ? "That email already has an account. Log in instead." : "Couldn't create your account. Please try again." },
      { status: 400 },
    );
  }

  const { hashed_token, verification_type } = data.properties;
  if (hashed_token && verification_type) {
    // Build direct callback URL with token_hash — bypasses Supabase's PKCE redirect
    // which would fail without a code verifier on admin-generated links
    const startUrl = typeof site === "string" ? normalizeUrl(site.slice(0, 300)) : null;
    // The address travels in the link, so it works on another device too.
    const next = plan === "pro" ? "/billing" : startUrl ? `/dashboard?site=${encodeURIComponent(startUrl)}` : "/dashboard";
    const confirmLink = `${process.env.NEXT_PUBLIC_APP_URL}/callback?token_hash=${hashed_token}&type=${verification_type}&next=${encodeURIComponent(next)}`;
    const sent = await sendSignupConfirmationEmail({ to: email, confirmLink })
      .then((result) => !result?.error, () => false);
    if (!sent) {
      console.error("[signup] confirmation email failed");
      return NextResponse.json({ error: "We couldn't send your confirmation email. Please try again." }, { status: 502 });
    }
  }

  return NextResponse.json({ ok: true });
}
