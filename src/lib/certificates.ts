import { promises as dns } from "node:dns";
import { isIP } from "node:net";
import { connect } from "node:tls";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { JobOptions } from "@/lib/cron";
import { formatExpiry, sendCertificateEmail, type CertificateWarning } from "@/lib/email";
import { resolvePublicHost, type LookupHost } from "@/lib/monitoring/probe";
import { getWebhooks, postToWebhook } from "@/lib/monitoring/webhooks";
import { PLAN_LIMITS, resolvePlan, type SubscriptionInfo } from "@/lib/plan-shared";
import { fetchAll, groupBy, sendOnce, tallyEach, type Tally } from "@/lib/send-once";

const DAY = 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 5_000;
const CHECK_CONCURRENCY = 20;
// Leaves the rest of the run for sending.
const CHECK_BUDGET_MS = 150_000;
const STAGES = [1, 3, 7, 14] as const;

export type Certificate = { validFrom: number; validTo: number };
export type Target = { hostname: string; port: number };

// "https://acme.com/health" -> "acme.com". Null when there is no certificate to read.
export function certificateHost(monitorUrl: string | null): string | null {
  if (!monitorUrl || !URL.canParse(monitorUrl)) return null;
  const url = new URL(monitorUrl);
  return url.protocol === "https:" ? url.host : null;
}

// The warning that applies now: 14, 7, 3 or 1 days left, or 0 once expired.
export function warningStage({ validFrom, validTo }: Certificate, now: number): number | null {
  if (validTo <= now) return 0;
  const left = (validTo - now) / DAY;
  const stage = STAGES.find((days) => left <= days);
  // Certificates that live a week renew late by design, so early warnings would never stop.
  return stage && stage * 3 * DAY <= validTo - validFrom ? stage : null;
}

export const daysLeft = (validTo: number, now: number) => Math.max(0, Math.ceil((validTo - now) / DAY));

// Connects to an address that was already checked, so DNS can't change in between.
export function readCertificate(address: string, { hostname, port }: Target): Promise<Certificate> {
  return new Promise((resolve, reject) => {
    const socket = connect({
      host: address,
      port,
      ...(isIP(hostname) || hostname.startsWith("[") ? {} : { servername: hostname }),
      // Expired certificates must be readable too. Nothing is sent over this connection.
      rejectUnauthorized: false,
    });
    const timer = setTimeout(() => socket.destroy(new Error("timeout")), TIMEOUT_MS);
    socket.once("secureConnect", () => {
      const { valid_from, valid_to } = socket.getPeerCertificate();
      const certificate = { validFrom: Date.parse(valid_from), validTo: Date.parse(valid_to) };
      if (Number.isNaN(certificate.validFrom + certificate.validTo)) reject(new Error("no certificate"));
      else resolve(certificate);
      socket.destroy();
    });
    socket.on("error", reject);
    socket.once("close", () => {
      clearTimeout(timer);
      reject(new Error("closed"));
    });
  });
}

const lookupHost: LookupHost = async (hostname, family) =>
  (await dns.lookup(hostname, { family, all: true })).map((r) => r.address);

// Null when the certificate can't be read. The normal checks report sites that are down.
export async function checkCertificate(
  host: string,
  lookup: LookupHost = lookupHost,
  read: typeof readCertificate = readCertificate,
): Promise<Certificate | null> {
  const url = new URL(`https://${host}`);
  const target = { hostname: url.hostname, port: Number(url.port) || 443 };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<{ addresses: string[] }>((resolve) => {
    timer = setTimeout(() => resolve({ addresses: [] }), TIMEOUT_MS);
  });
  const { addresses } = await Promise.race([resolvePublicHost(target.hostname, lookup), timeout]);
  clearTimeout(timer);
  for (const address of addresses.slice(0, 2)) {
    try {
      return await read(address, target);
    } catch {
      // Try the next address.
    }
  }
  return null;
}

type ServiceRow = {
  id: string;
  name: string;
  user_id: string;
  status_page_id: string;
  monitor_url: string | null;
  status_pages: { name: string; slug: string } | null;
};

// sent: host -> "<expiry>/<stage>" of the last warning, for hosts still monitored.
type Mark = { day?: string; sent?: Record<string, string> };

export function chatWarning(warnings: CertificateWarning[], slug: string): string {
  return [
    ...warnings.map((w) => w.daysLeft <= 0
      ? `🔴 The SSL certificate for ${w.host} has expired (${formatExpiry(w.expiresAt)})`
      : `🟠 The SSL certificate for ${w.host} expires in ${w.daysLeft} day${w.daysLeft === 1 ? "" : "s"} (${formatExpiry(w.expiresAt)})`),
    "Renew it, or visitors will see a security warning. Subscribers weren't told.",
    `Dashboard: https://statsy.page/dashboard/${slug}`,
  ].join("\n");
}

const defaults = {
  check: (host: string) => checkCertificate(host),
  sendEmail: sendCertificateEmail as (email: Parameters<typeof sendCertificateEmail>[0]) => Promise<unknown>,
  sendChat: (url: string, message: string) => postToWebhook(url, message),
};

export async function runCertificateChecks(
  supabase: SupabaseClient,
  { now, deadline, dryRun }: JobOptions,
  { check, sendEmail, sendChat }: typeof defaults = defaults,
): Promise<Tally> {
  const services = await fetchAll<ServiceRow>((from, to) =>
    supabase
      .from("services")
      .select("id, name, user_id, status_page_id, monitor_url, status_pages(name, slug)")
      .order("created_at", { ascending: true })
      .order("id")
      .range(from, to),
  );
  const subscriptions = await fetchAll<SubscriptionInfo & { user_id: string }>((from, to) =>
    supabase.from("subscriptions").select("user_id, plan, status, current_period_end").order("user_id").range(from, to),
  );
  const planOf = new Map(subscriptions.map((s) => [s.user_id, resolvePlan(s, new Date(now))]));

  // Services over the plan limit get no alerts, the same as outages.
  const watched = [...groupBy(services, (s) => s.status_page_id).values()].flatMap((onPage) =>
    onPage.slice(0, PLAN_LIMITS[planOf.get(onPage[0].user_id) ?? "free"].services).flatMap((s) => {
      const host = certificateHost(s.monitor_url);
      return host ? [{ ...s, host }] : [];
    }),
  );

  const certificates = new Map<string, Certificate>();
  const hosts = [...new Set(watched.map((s) => s.host))];
  const checks = await tallyEach(hosts, CHECK_CONCURRENCY, Math.min(deadline, Date.now() + CHECK_BUDGET_MS), async (host) => {
    const certificate = await check(host);
    if (certificate) certificates.set(host, certificate);
    return certificate ? "read" : "unreadable";
  });

  const today = new Date(now).toISOString().slice(0, 10);
  const stageOf = (host: string) => {
    const certificate = certificates.get(host);
    return certificate ? warningStage(certificate, now) : null;
  };
  const owners = [...groupBy(watched, (s) => s.user_id)]
    .filter(([, own]) => own.some((s) => stageOf(s.host) !== null));

  const tally = await tallyEach(owners, 3, deadline, ([userId, own]) =>
    sendOnce(supabase.auth.admin, userId, "certificate_alerts", async (user) => {
      if (!user.email) return { skip: "no_email" };
      const saved: Mark = user.app_metadata?.certificate_alerts ?? {};
      if (saved.day === today) return { skip: "already_sent" };

      const byHost = groupBy(own, (s) => s.host);
      const sent: Record<string, string> = {};
      const warnings: CertificateWarning[] = [];
      for (const [host, onHost] of byHost) {
        const certificate = certificates.get(host);
        const stage = stageOf(host);
        const before = saved.sent?.[host];
        // Servers behind one name can differ, so remember a warning even if today's looks fine.
        if (before) sent[host] = before;
        if (!certificate || stage === null) continue;
        sent[host] = `${certificate.validTo / 1000}/${stage}`;
        if (sent[host] === before) continue;
        warnings.push({
          host,
          services: [...new Set(onHost.map((s) => s.name))],
          daysLeft: daysLeft(certificate.validTo, now),
          expiresAt: new Date(certificate.validTo),
        });
      }
      if (warnings.length === 0) return { skip: "already_sent" };
      warnings.sort((a, b) => a.daysLeft - b.daysLeft);

      return {
        mark: { day: today, sent } satisfies Mark,
        send: async () => {
          const chats = getWebhooks(supabase, [...new Set(own.map((s) => s.status_page_id))]).then((webhooks) =>
            Promise.all([...webhooks].map(([pageId, url]) => {
              const onPage = own.filter((s) => s.status_page_id === pageId);
              const forPage = warnings.filter((w) => onPage.some((s) => s.host === w.host));
              const slug = onPage[0]?.status_pages?.slug;
              return forPage.length > 0 && slug ? sendChat(url, chatWarning(forPage, slug)) : false;
            })),
          );
          const [email, chat] = await Promise.allSettled([
            sendEmail({ to: user.email!, warnings, idempotencyKey: `certificates/${userId}/${today}` }),
            chats,
          ]);
          if (email.status === "fulfilled") return;
          // Told in chat, so keep the mark rather than post it there again tomorrow.
          if (chat.status === "fulfilled" && chat.value.some(Boolean)) {
            console.error(`certificate email failed for user ${userId}, chat alert sent:`, email.reason);
            return;
          }
          throw email.reason;
        },
      };
    }, dryRun),
  );

  return {
    ...tally,
    hosts: hosts.length,
    unreadable: checks.unreadable ?? 0,
    failed_checks: checks.failed ?? 0,
    unchecked: checks.out_of_time ?? 0,
  };
}
