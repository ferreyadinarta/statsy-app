import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { sendPasswordResetEmail } from "@/lib/email";

export async function POST(request: NextRequest) {
  const { email } = await request.json();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  }

  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );

  const { data, error } = await supabaseAdmin.auth.admin.generateLink({
    type: "recovery",
    email,
  });

  // Always return 200 to avoid leaking which emails are registered
  if (error) {
    console.error("[reset-password] generateLink error:", error.message);
  } else if (data?.properties?.hashed_token) {
    // Supabase's own link returns tokens our server callback can't read.
    const params = new URLSearchParams({ token_hash: data.properties.hashed_token, type: "recovery", next: "/reset-password" });
    await sendPasswordResetEmail({
      to: email,
      resetLink: `${process.env.NEXT_PUBLIC_APP_URL}/callback?${params}`,
    });
  }

  return NextResponse.json({ ok: true });
}
