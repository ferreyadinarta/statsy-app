import type { SupabaseClient } from "@supabase/supabase-js";
import { sendOwnerStatusAlert, sendSubscriberStatusChangeAlert } from "@/lib/email";
import { PLAN_LIMITS } from "@/lib/plan-shared";
import { processMaintenanceTransitions } from "@/lib/maintenance";
import { isTransientDbError } from "@/lib/supabase/resilience";

const DEFAULT_DEGRADED_THRESHOLD_MS = 3000;
const PING_TIMEOUT_MS = 5000;
const CONSECUTIVE_FAILURE_THRESHOLD = 2;
const CONSECUTIVE_SLOW_THRESHOLD = 2;
const CHECK_CONCURRENCY = 10;
const SUBSCRIBER_LIMIT = 500;
// How often to refresh display metrics in the logged services table.
const DISPLAY_REFRESH_MS = 15 * 60 * 1000;

export type RunChecksDeps = {
  lookupHost: (hostname: string, family: 4 | 6) => Promise<string>;
  fetch?: typeof fetch;
};

export type RunChecksResult = { status: number; body: Record<string, unknown> };

function isPrivateIp(ip: string): boolean {
  // Unwrap IPv6-mapped IPv4 (::ffff:192.168.1.1)
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) ip = mapped[1];

  if (ip === "::1" || ip === "::" || ip === "0:0:0:0:0:0:0:1") return true;
  return [
    /^127\./,
    /^10\./,
    /^172\.(1[6-9]|2\d|3[01])\./,
    /^192\.168\./,
    /^169\.254\./,
    /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
    /^0\./,
    /^f[cd][0-9a-f]{2}:/i,
    /^fe[89ab][0-9a-f]:/i,
  ].some((re) => re.test(ip));
}

function ipLiteral(hostname: string): string | null {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) return hostname;
  if (hostname.startsWith("[") && hostname.endsWith("]")) return hostname.slice(1, -1);
  return null;
}

type UrlCheck = "safe" | "blocked" | "unresolvable";

async function checkUrl(urlStr: string, lookupHost: RunChecksDeps["lookupHost"]): Promise<UrlCheck> {
  let url: URL;
  try {
    url = new URL(urlStr);
  } catch {
    return "unresolvable";
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return "blocked";
  const literal = ipLiteral(url.hostname);
  if (literal) return isPrivateIp(literal) ? "blocked" : "safe";
  try {
    let address: string;
    try {
      address = await lookupHost(url.hostname, 4);
    } catch {
      address = await lookupHost(url.hostname, 6);
    }
    return isPrivateIp(address) ? "blocked" : "safe";
  } catch {
    return "unresolvable";
  }
}

async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<void>,
): Promise<void> {
  const queue = [...items];
  async function worker() {
    while (queue.length > 0) {
      const item = queue.shift()!;
      await fn(item);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
}

// Columns from service_monitoring_view (services + service_monitor_state)
type ServiceRow = {
  id: string;
  name: string;
  user_id: string;
  status_page_id: string;
  monitor_url: string;
  last_checked_at: string | null;
  next_check_at: string | null;
  check_interval_minutes: number | null;
  degraded_threshold_ms: number | null;
  status: "operational" | "degraded" | "outage";
  consecutive_failures: number;
  consecutive_slow_responses: number;
};

type SubscriptionRow = {
  user_id: string;
  plan: string;
  status: string;
  current_period_end: string | null;
};

type PageRow = {
  id: string;
  name: string;
  slug: string;
  user_id: string;
};

type NotificationTask = {
  serviceName: string;
  statusPageId: string;
  newStatus: "operational" | "degraded" | "outage";
  isPro: boolean;
  ownerId: string;
};

type StateUpdate = {
  service_id: string;
  next_check_at: string;
  last_status_code: number | null;
  consecutive_failures: number;
  consecutive_slow_responses: number;
};

type ScheduleOnlyUpdate = {
  service_id: string;
  next_check_at: string;
};

function resolvePlan(sub: SubscriptionRow | undefined): "free" | "pro" {
  if (!sub) return "free";
  if (sub.plan === "pro" && (sub.status === "active" || sub.status === "trialing")) return "pro";
  if (sub.status === "cancelled" && sub.current_period_end && new Date() < new Date(sub.current_period_end)) return "pro";
  return "free";
}

function getIntervalMs(plan: "free" | "pro", checkIntervalMinutes: number | null): number {
  return plan === "pro" ? Math.max(1, checkIntervalMinutes ?? 1) * 60_000 : 5 * 60_000;
}

export async function runChecks(
  supabase: SupabaseClient,
  { lookupHost, fetch: ping = fetch }: RunChecksDeps,
): Promise<RunChecksResult> {
  try {
    await processMaintenanceTransitions(supabase);
  } catch (e) {
    console.error("maintenance transition error:", e);
  }

  const runAt = new Date().toISOString();

  const { data: dueServices, error } = await supabase
    .from("service_monitoring_view")
    .select("id, name, user_id, status_page_id, monitor_url, last_checked_at, next_check_at, check_interval_minutes, degraded_threshold_ms, status, consecutive_failures, consecutive_slow_responses")
    .or(`next_check_at.is.null,next_check_at.lte.${runAt}`);

  if (error || !dueServices) {
    console.error("run-checks fetch error:", error);
    return { status: 500, body: { error: "Failed to fetch services" } };
  }

  if (dueServices.length === 0) return { status: 200, body: { checked: 0 } };

  const userIds = [...new Set((dueServices as ServiceRow[]).map((s) => s.user_id))];

  const subscriptionsResult = await supabase
    .from("subscriptions")
    .select("user_id, plan, status, current_period_end")
    .in("user_id", userIds);
  // Without plans, Pro users would be treated as free. Retry next run.
  if (isTransientDbError(subscriptionsResult.error)) {
    console.error("run-checks plan lookup error:", subscriptionsResult.error);
    return { status: 503, body: { error: "Failed to fetch plans" } };
  }

  const planMap = new Map<string, "free" | "pro">();
  for (const userId of userIds) {
    const sub = (subscriptionsResult.data as SubscriptionRow[] | null)?.find((s) => s.user_id === userId);
    planMap.set(userId, resolvePlan(sub));
  }

  // Free users' services beyond the plan limit get no alerts
  const overLimitServiceIds = new Set<string>();
  const freePlanPageIds = [...new Set(
    (dueServices as ServiceRow[])
      .filter((s) => planMap.get(s.user_id) === "free")
      .map((s) => s.status_page_id),
  )];
  if (freePlanPageIds.length > 0) {
    const { data: orderedServices, error: orderedError } = await supabase
      .from("services")
      .select("id, status_page_id")
      .in("status_page_id", freePlanPageIds)
      .order("created_at", { ascending: true });
    if (isTransientDbError(orderedError)) {
      console.error("run-checks service limit lookup error:", orderedError);
      return { status: 503, body: { error: "Failed to fetch service limits" } };
    }
    if (orderedServices) {
      const countByPage = new Map<string, number>();
      for (const svc of orderedServices) {
        const n = (countByPage.get(svc.status_page_id) ?? 0) + 1;
        countByPage.set(svc.status_page_id, n);
        if (n > PLAN_LIMITS.free.services) overLimitServiceIds.add(svc.id);
      }
    }
  }

  const notificationTasks: NotificationTask[] = [];
  const stateUpdates: StateUpdate[] = [];
  const scheduleOnlyUpdates: ScheduleOnlyUpdate[] = [];

  await runWithConcurrency(dueServices as ServiceRow[], CHECK_CONCURRENCY, async (service) => {
    const plan = planMap.get(service.user_id) ?? "free";
    const intervalMs = getIntervalMs(plan, service.check_interval_minutes);
    const nextCheckAt = new Date(Date.now() + intervalMs).toISOString();
    const lastWrite = service.last_checked_at
      ? Date.now() - new Date(service.last_checked_at).getTime()
      : Infinity;

    const start = Date.now();
    let statusCode: number | null = null;
    let responseTimeMs: number | null = null;
    let pingFailed = false;

    try {
      const urlCheck = await checkUrl(service.monitor_url, lookupHost);
      if (urlCheck === "blocked") {
        // SSRF-blocked URL: advance schedule, keep state.
        stateUpdates.push({
          service_id: service.id,
          next_check_at: nextCheckAt,
          last_status_code: null,
          consecutive_failures: service.consecutive_failures,
          consecutive_slow_responses: service.consecutive_slow_responses,
        });
        if (lastWrite >= DISPLAY_REFRESH_MS) {
          await supabase.from("services").update({ last_checked_at: runAt }).eq("id", service.id);
        }
        return;
      }
      if (urlCheck === "unresolvable") {
        responseTimeMs = Date.now() - start;
        pingFailed = true;
      } else {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), PING_TIMEOUT_MS);
        try {
          const res = await ping(service.monitor_url, {
            method: "GET",
            signal: controller.signal,
            redirect: "manual",
          });
          clearTimeout(timeoutId);
          responseTimeMs = Date.now() - start;
          statusCode = res.status;
          void res.body?.cancel().catch(() => {});
          const isUp = res.ok || (res.status >= 300 && res.status < 400) || res.status === 401 || res.status === 403;
          if (!isUp) pingFailed = true;
        } catch (fetchErr) {
          clearTimeout(timeoutId);
          responseTimeMs = Date.now() - start;
          pingFailed = true;
          if (!(fetchErr instanceof Error && fetchErr.name === "AbortError")) {
            console.error(`run-checks fetch error for service ${service.id}:`, fetchErr);
          }
        }
      }
    } catch (err) {
      responseTimeMs = Date.now() - start;
      pingFailed = true;
      console.error(`run-checks unexpected error for service ${service.id}:`, err);
    }

    const degradedThresholdMs = service.degraded_threshold_ms ?? DEFAULT_DEGRADED_THRESHOLD_MS;

    let newConsecutiveFailures: number;
    let newConsecutiveSlowResponses: number;
    let newStatus: "operational" | "degraded" | "outage";

    if (pingFailed) {
      newConsecutiveFailures = (service.consecutive_failures ?? 0) + 1;
      newConsecutiveSlowResponses = 0;
      newStatus = newConsecutiveFailures >= CONSECUTIVE_FAILURE_THRESHOLD ? "outage" : service.status;
    } else {
      newConsecutiveFailures = 0;
      const isSlow = (responseTimeMs ?? 0) >= degradedThresholdMs;
      newConsecutiveSlowResponses = isSlow ? (service.consecutive_slow_responses ?? 0) + 1 : 0;
      if (isSlow && newConsecutiveSlowResponses >= CONSECUTIVE_SLOW_THRESHOLD) {
        newStatus = "degraded";
      } else if (!isSlow) {
        newStatus = "operational";
      } else {
        newStatus = service.status;
      }
    }

    const statusChanged = newStatus !== service.status;

    // Unsaved status change: skip so the next run retries, never alert twice.
    if (statusChanged) {
      const { error: statusError } = await supabase.from("services").update({
        status: newStatus,
        last_checked_at: runAt,
        response_time_ms: responseTimeMs,
      }).eq("id", service.id);
      if (statusError) {
        console.error(`run-checks status update error for service ${service.id}:`, statusError);
        return;
      }
    }

    const countersChanged =
      newConsecutiveFailures !== (service.consecutive_failures ?? 0) ||
      newConsecutiveSlowResponses !== (service.consecutive_slow_responses ?? 0);

    if (countersChanged || statusChanged || service.next_check_at === null) {
      stateUpdates.push({
        service_id: service.id,
        next_check_at: nextCheckAt,
        last_status_code: statusCode,
        consecutive_failures: newConsecutiveFailures,
        consecutive_slow_responses: newConsecutiveSlowResponses,
      });
    } else {
      scheduleOnlyUpdates.push({ service_id: service.id, next_check_at: nextCheckAt });
    }

    if (!statusChanged && lastWrite >= DISPLAY_REFRESH_MS) {
      await supabase.from("services").update({
        last_checked_at: runAt,
        response_time_ms: responseTimeMs,
      }).eq("id", service.id);
    }

    if (statusChanged && !overLimitServiceIds.has(service.id)) {
      notificationTasks.push({
        serviceName: service.name,
        statusPageId: service.status_page_id,
        newStatus,
        isPro: plan === "pro",
        ownerId: service.user_id,
      });
    }
  });

  if (stateUpdates.length > 0) {
    const { error: stateError } = await supabase.from("service_monitor_state").upsert(stateUpdates, { onConflict: "service_id" });
    if (stateError) console.error("run-checks state update error:", stateError);
  }
  if (scheduleOnlyUpdates.length > 0) {
    const { error: scheduleError } = await supabase.from("service_monitor_state").upsert(scheduleOnlyUpdates, { onConflict: "service_id" });
    if (scheduleError) console.error("run-checks schedule update error:", scheduleError);
  }

  const emailPromises: Promise<unknown>[] = [];

  if (notificationTasks.length > 0) {
    const ownerIds = [...new Set(notificationTasks.map((t) => t.ownerId))];
    const ownerResults = await Promise.allSettled(
      ownerIds.map((uid) => supabase.auth.admin.getUserById(uid)),
    );
    const ownerEmailMap = new Map<string, string>();
    ownerResults.forEach((result, i) => {
      const lookupError = result.status === "rejected" ? result.reason : result.value.error;
      if (lookupError) {
        console.error(`run-checks owner lookup error for user ${ownerIds[i]}:`, lookupError);
      }
      const email = result.status === "fulfilled" ? result.value.data.user?.email : undefined;
      if (email) ownerEmailMap.set(ownerIds[i], email);
    });

    const changedPageIds = [...new Set(notificationTasks.map((t) => t.statusPageId))];
    const { data: pages, error: pagesError } = await supabase
      .from("status_pages")
      .select("id, name, slug, user_id")
      .in("id", changedPageIds);
    if (pagesError) console.error("run-checks alert page lookup error:", pagesError);
    const pageMap = new Map<string, PageRow>((pages as PageRow[] | null)?.map((p) => [p.id, p]) ?? []);

    for (const task of notificationTasks) {
      const page = pageMap.get(task.statusPageId);
      if (!page) continue;

      const ownerEmail = ownerEmailMap.get(task.ownerId);
      if (ownerEmail) {
        emailPromises.push(sendOwnerStatusAlert({
          to: ownerEmail,
          serviceName: task.serviceName,
          newStatus: task.newStatus,
          pageSlug: page.slug,
          pageName: page.name,
        }));
      }

      let offset = 0;
      while (true) {
        const { data: subscribers, error: subscribersError } = await supabase
          .from("subscribers")
          .select("email, token")
          .eq("status_page_id", task.statusPageId)
          .range(offset, offset + SUBSCRIBER_LIMIT - 1);
        if (subscribersError) console.error("run-checks subscriber lookup error:", subscribersError);

        if (!subscribers || subscribers.length === 0) break;

        emailPromises.push(sendSubscriberStatusChangeAlert({
          subscribers,
          serviceName: task.serviceName,
          newStatus: task.newStatus,
          pageSlug: page.slug,
          pageName: page.name,
          isPro: task.isPro,
        }));

        if (subscribers.length < SUBSCRIBER_LIMIT) break;
        offset += SUBSCRIBER_LIMIT;
      }
    }
  }

  if (emailPromises.length > 0) {
    const results = await Promise.allSettled(emailPromises);
    const failed = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
    if (failed.length > 0) {
      console.error(`${failed.length}/${results.length} email sends failed:`, failed.map((f) => f.reason));
    }
  }

  return { status: 200, body: { checked: dueServices.length } };
}
