import type { SupabaseClient, User } from "@supabase/supabase-js";
import { EmailRejectedError } from "@/lib/email";

export type AdminUsers = Pick<SupabaseClient["auth"]["admin"], "getUserById" | "updateUserById">;

// mark: the new value for this email's app_metadata key. Skip: why nobody is emailed.
export type Prepared = { mark: unknown; send: () => Promise<unknown> } | { skip: string };

export type Tally = Record<string, number>;

// Marks before sending: a crash means a missed email, never a repeated one.
export async function sendOnce(
  admin: AdminUsers,
  userId: string,
  key: string,
  prepare: (user: User) => Prepared | Promise<Prepared>,
  dryRun = false,
): Promise<string> {
  const { data, error } = await admin.getUserById(userId);
  if (error || !data.user) return "failed";
  const prepared = await prepare(data.user);
  if ("skip" in prepared) return prepared.skip;
  if (dryRun) return "due";

  // Supabase merges top-level keys, so sending only ours can't undo a newer opt-out.
  const save = (value: unknown) => admin.updateUserById(userId, { app_metadata: { [key]: value } });
  const { error: markError } = await save(prepared.mark);
  if (markError) return "failed";
  try {
    await prepared.send();
    return "sent";
  } catch (e) {
    console.error(`${key} email failed for user ${userId}:`, e);
    // Certainly not delivered, so a later run may try again.
    if (e instanceof EmailRejectedError) await save(data.user.app_metadata?.[key] ?? null);
    return "failed";
  }
}

// Counts outcomes. Whoever is left at the deadline is picked up by running again.
export async function tallyEach<T>(
  items: T[],
  concurrency: number,
  deadline: number,
  fn: (item: T) => Promise<string>,
): Promise<Tally> {
  const tally: Tally = {};
  const queue = [...items];
  const add = (outcome: string, n = 1) => { tally[outcome] = (tally[outcome] ?? 0) + n; };
  async function worker() {
    while (queue.length > 0 && Date.now() < deadline) {
      const item = queue.shift()!;
      add(await fn(item).catch((e) => {
        console.error("scheduled job item failed:", e);
        return "failed";
      }));
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  if (queue.length > 0) add("out_of_time", queue.length);
  return tally;
}

export function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
  return groups;
}

const PAGE_SIZE = 1000;

// Supabase returns at most 1000 rows at a time.
export async function fetchAll<T>(
  query: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  while (true) {
    const { data, error } = await query(rows.length, rows.length + PAGE_SIZE - 1);
    if (error || !data) throw new Error("Database read failed", { cause: error });
    rows.push(...(data as T[]));
    if (data.length < PAGE_SIZE) return rows;
  }
}
