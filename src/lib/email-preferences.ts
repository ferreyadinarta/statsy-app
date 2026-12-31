import { createHmac, timingSafeEqual } from "crypto";
import type { User } from "@supabase/supabase-js";

function sign(userId: string): string {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new Error("Missing CRON_SECRET");
  return createHmac("sha256", secret).update(`email-preferences:${userId}`).digest("hex");
}

export function unsubscribeUrl(userId: string): string {
  return `https://statsy.page/api/email-preferences?u=${userId}&t=${sign(userId)}`;
}

export function isValidUnsubscribe(userId: string, token: string): boolean {
  const given = Buffer.from(token);
  const expected = Buffer.from(sign(userId));
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export function hasOptedOut(user: Pick<User, "app_metadata">): boolean {
  return user.app_metadata?.email_opt_out === true;
}
