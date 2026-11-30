// Keeps a slow or unavailable database from holding serverless functions open.
//
// Limits each request and also the total time across all requests made through
// the returned fetch. The total matters because postgrest-js retries failed
// reads up to 3 times. It never retries an AbortError, so that is what both
// limits throw. Create one per request: the total starts counting immediately.
export function createTimeoutFetch({
  requestMs,
  totalMs,
}: {
  requestMs: number;
  totalMs: number;
}): typeof fetch {
  const deadline = Date.now() + totalMs;

  return async (input, init) => {
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      throw new DOMException("Supabase time limit reached", "AbortError");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(requestMs, remaining));
    // Don't keep the process alive only for this timer.
    (timer as { unref?: () => void }).unref?.();

    const signal = init?.signal
      ? AbortSignal.any([init.signal, controller.signal])
      : controller.signal;

    try {
      // The timer keeps running on success so it also covers reading the body.
      return await fetch(input, { ...init, signal });
    } catch (error) {
      clearTimeout(timer);
      throw error;
    }
  };
}

// Limits for pages and public endpoints, where someone is waiting.
export const PUBLIC_DB_LIMITS = { requestMs: 8_000, totalMs: 15_000 };

// True when the database couldn't answer (timeout, overload, connection or
// gateway failure), as opposed to answering "no such row" or rejecting a query.
// Callers must not treat this as missing data.
export function isTransientDbError(
  error: { code?: string | null } | null | undefined,
): boolean {
  if (!error) return false;
  // Aborted requests, network failures and gateway error pages have no code.
  if (!error.code) return true;
  // Postgres: 08 connection, 53 out of resources, 57 cancelled or shutting down.
  // PostgREST: PGRST000-003 can't connect, or timed out waiting for a connection.
  return /^(08|53|57)/.test(error.code) || /^PGRST00[0-3]$/.test(error.code);
}
