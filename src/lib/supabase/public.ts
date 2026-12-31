import { createClient } from "@supabase/supabase-js";

// Public pages read as a visitor, so a signed-in viewer sees the same thing as anyone else.
export function createPublicClient(options?: { fetch?: typeof fetch }) {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "statsy-public" },
    ...(options?.fetch ? { global: { fetch: options.fetch } } : {}),
  });
}
