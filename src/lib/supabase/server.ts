import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Pass `fetch` to limit how long database calls can take (see resilience.ts).
export async function createClient(options?: { fetch?: typeof fetch }) {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      ...(options?.fetch ? { global: { fetch: options.fetch } } : {}),
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component — middleware handles session refresh
          }
        },
      },
    },
  );
}
