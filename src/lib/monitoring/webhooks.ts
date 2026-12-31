import type { SupabaseClient } from "@supabase/supabase-js";

export type WebhookKind = "discord" | "slack";

// Only these hosts are allowed, so an alert can't be pointed at an internal address.
export function webhookKind(input: string): WebhookKind | null {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.port || url.username || url.password) return null;
  if (/^(?:(?:ptb|canary)\.)?discord(?:app)?\.com$/.test(url.hostname) && url.pathname.startsWith("/api/webhooks/")) {
    return "discord";
  }
  if (url.hostname === "hooks.slack.com" && url.pathname.startsWith("/services/")) return "slack";
  return null;
}

export async function postToWebhook(
  url: string,
  message: string,
  send: typeof fetch = fetch,
): Promise<boolean> {
  const kind = webhookKind(url);
  if (!kind) return false;
  const body = kind === "discord"
    ? { content: message.slice(0, 1900), allowed_mentions: { parse: [] } }
    : { text: message.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") };
  try {
    const res = await send(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function getWebhooks(
  supabase: SupabaseClient,
  pageIds: string[],
): Promise<Map<string, string>> {
  const { data } = await supabase
    .from("alert_webhooks")
    .select("status_page_id, url")
    .in("status_page_id", pageIds);
  return new Map((data ?? []).map((w) => [w.status_page_id as string, w.url as string]));
}
