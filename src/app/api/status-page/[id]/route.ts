import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { slugError } from "@/lib/slug";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const slug = typeof body?.slug === "string" ? body.slug.trim() : "";
  if (!name || name.length > 80) {
    return NextResponse.json({ error: "Use a name of 1 to 80 characters." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("status_pages")
    .select("slug")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!current) return NextResponse.json({ error: "Page not found." }, { status: 404 });

  // An older address may break newer rules, so only check a changed one.
  const invalidSlug = slug === current.slug ? null : slugError(slug);
  if (invalidSlug) return NextResponse.json({ error: invalidSlug }, { status: 400 });

  const { data: page, error } = await supabase
    .from("status_pages")
    .update({ name, slug })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id, name, slug")
    .single();
  if (error?.code === "23505") {
    return NextResponse.json({ error: "That address is taken. Try another." }, { status: 409 });
  }
  if (error) {
    console.error("Failed to update status page:", error);
    return NextResponse.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ page });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();

  const { error } = await supabase
    .from("status_pages")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to delete status page:", error);
    return NextResponse.json({ error: "Failed to delete page." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
