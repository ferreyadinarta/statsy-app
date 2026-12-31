import { createClient } from "@supabase/supabase-js";

// Custom domains are saved only after our own checks, so they skip user permissions.
export function createServiceClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
