import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { getUserPlan, PLAN_LIMITS } from "@/lib/plan";
import { getUserFromRequest } from "@/lib/auth";
import { nameFromUrl, normalizeUrl, slugError, slugify } from "@/lib/slug";
import { runFirstCheck } from "@/lib/monitoring/first-check";

// One URL in, a live status page with one monitored service out.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const url = normalizeUrl(typeof body?.url === "string" ? body.url : "");
  if (!url) {
    return NextResponse.json({ error: "Enter a website address, like yourapp.com" }, { status: 400 });
  }

  const user = getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const supabase = await createClient();
  const plan = await getUserPlan(user.id);
  const { count, error: countError } = await supabase
    .from("status_pages")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);
  if (countError) {
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
  if ((count ?? 0) >= PLAN_LIMITS[plan].pages) {
    return NextResponse.json({ error: "Page limit reached." }, { status: 403 });
  }

  const name = nameFromUrl(url);
  const base = slugify(name).slice(0, 40).replace(/^-+|-+$/g, "") || "my-app";
  const suffix = () => Math.random().toString(36).slice(2, 6).padEnd(4, "0");
  const candidates = [base, `${base}-status`, `${base}-${suffix()}`, `${base}-${suffix()}`]
    .filter((slug) => !slugError(slug));

  let page: { id: string; slug: string } | null = null;
  for (const slug of candidates) {
    const { data, error } = await supabase
      .from("status_pages")
      .insert({ name, slug, user_id: user.id })
      .select("id, slug")
      .single();
    if (data) {
      page = data;
      break;
    }
    if (error?.code !== "23505") {
      console.error("onboarding page insert error:", error);
      break;
    }
  }
  if (!page) {
    return NextResponse.json({ error: "Couldn't create your page. Please try again." }, { status: 500 });
  }

  const { data: service, error: serviceError } = await supabase
    .from("services")
    .insert({ name: "Website", status: "operational", status_page_id: page.id, user_id: user.id, monitor_url: url })
    .select("id")
    .single();
  if (serviceError || !service) {
    // The page exists, and its empty state offers the same form again.
    console.error("onboarding service insert error:", serviceError);
    return NextResponse.json({ slug: page.slug, check: null });
  }

  const { check } = await runFirstCheck(supabase, service.id, url);
  return NextResponse.json({ slug: page.slug, check });
}
