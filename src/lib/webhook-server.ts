import { createClient } from "@supabase/supabase-js";
import { getWebhooks, webhookKind, type WebhookKind } from "@/lib/monitoring/webhooks";
import { createTimeoutFetch } from "@/lib/supabase/resilience";

// Returns only the kind: the URL itself is a secret and never goes to the browser.
export async function getWebhookKind(pageId: string): Promise<WebhookKind | null> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { global: { fetch: createTimeoutFetch({ requestMs: 4_000, totalMs: 4_000 }) } },
  );
  const url = (await getWebhooks(supabase, [pageId])).get(pageId);
  return url ? webhookKind(url) : null;
}
