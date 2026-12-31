import { createClient } from "@/lib/supabase/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { postToWebhook, webhookKind } from "@/lib/monitoring/webhooks";

function getServiceClient() {
  return createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}

async function getOwnedPage(req: NextRequest, pageId: unknown) {
  const user = getUserFromRequest(req);
  if (!user || typeof pageId !== "string") return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("status_pages")
    .select("id, name")
    .eq("id", pageId)
    .eq("user_id", user.id)
    .single();
  return data;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const page = await getOwnedPage(req, body?.status_page_id);
  if (!page) return NextResponse.json({ error: "Status page not found." }, { status: 404 });

  const url = typeof body.url === "string" ? body.url.trim() : "";
  const kind = webhookKind(url);
  if (!kind) {
    return NextResponse.json({ error: "Paste a Discord or Slack webhook URL." }, { status: 400 });
  }
  if (!(await postToWebhook(url, `Statsy is connected. Alerts for ${page.name} will show up here.`))) {
    return NextResponse.json({ error: "The test message didn't go through. Check the URL." }, { status: 400 });
  }

  const { error } = await getServiceClient()
    .from("alert_webhooks")
    .upsert({ status_page_id: page.id, url });
  if (error) {
    console.error("alert webhook save error:", error);
    return NextResponse.json({ error: "Couldn't save the webhook. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ kind });
}

export async function DELETE(req: NextRequest) {
  const page = await getOwnedPage(req, req.nextUrl.searchParams.get("status_page_id"));
  if (!page) return NextResponse.json({ error: "Status page not found." }, { status: 404 });
  const { error } = await getServiceClient().from("alert_webhooks").delete().eq("status_page_id", page.id);
  if (error) {
    console.error("alert webhook delete error:", error);
    return NextResponse.json({ error: "Couldn't remove the webhook. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
