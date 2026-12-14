declare const Deno: { env: { toObject(): Record<string, string> } };

// Supabase's process.env already mirrors its secrets and is read-only; only fill a missing one.
const g = globalThis as { process?: { env: Record<string, string | undefined> } };
g.process ??= { env: Deno.env.toObject() };

export {};
