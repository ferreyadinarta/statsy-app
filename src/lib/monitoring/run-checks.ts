import type { SupabaseClient } from "@supabase/supabase-js";
import { sendOwnerStatusAlert, sendSubscriberStatusChangeAlert } from "@/lib/email";
import { formatDowntime } from "@/lib/outages";
import { PLAN_LIMITS, resolvePlan, type Plan, type SubscriptionInfo } from "@/lib/plan-shared";
import { processMaintenanceTransitions } from "@/lib/maintenance";
import { isTransientDbError } from "@/lib/supabase/resilience";
import { probeUrl, type LookupHost } from "@/lib/monitoring/probe";
import { closeOutage, closeStaleOutages, openOutage } from "@/lib/monitoring/outage-log";
import { getWebhooks, postToWebhook } from "@/lib/monitoring/webhooks";

const DEFAULT_DEGRADED_THRESHOLD_MS = 3000;
const CONSECUTIVE_FAILURE_THRESHOLD = 2;
const CONSECUTIVE_SLOW_THRESHOLD = 2;
// Cron runs every minute; aiming half a minute early never misses the next run.
const SCHEDULE_MARGIN_MS = 30_000;
const RECHECK_MS = 60_000;
const DAY_MS = 24 * 60 * 60 * 1000;
const CHECK_CONCURRENCY = 10;
const SUBSCRIBER_LIMIT = 500;
// How often to refresh display metrics in the logged services table.
const DISPLAY_REFRESH_MS = 15 * 60 * 1000;

export type RunChecksDeps = {
  lookupHost: LookupHost;
  fetch?: typeof fetch;
};

export type RunChecksResult = { status: number; body: Record<string, unknown> };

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

type SubscriptionRow = SubscriptionInfo & { user_id: string };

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
  reason: string | null;
  downtimeMs: number | null;
  inMaintenance: boolean;
  notifySubscribers: boolean;
};

type CheckResult = {
  service_id: string;
  failed: boolean;
  response_time_ms: number | null;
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

function getIntervalMs(plan: Plan, checkIntervalMinutes: number | null): number {
  return plan === "pro" ? Math.max(1, checkIntervalMinutes ?? 1) * 60_000 : 5 * 60_000;
}

// Services in maintenance now, and those whose window ended in the last day.
async function getMaintenance(supabase: SupabaseClient, now: number) {
  const { data, error } = await supabase
    .from("maintenance_windows")
    .select("state, maintenance_window_services(service_id)")
    .or(`state.eq.in_progress,and(state.eq.completed,completed_at.gte.${new Date(now - DAY_MS).toISOString()})`);
  const active = new Set<string>();
  const ended = new Set<string>();
  for (const w of (data ?? []) as { state: string; maintenance_window_services: { service_id: string }[] }[]) {
    for (const { service_id } of w.maintenance_window_services ?? []) (w.state === "in_progress" ? active : ended).add(service_id);
  }
  return { active, ended, error };
}

async function getSubscribers(supabase: SupabaseClient, pageId: string) {
  const all: { email: string; token: string }[] = [];
  while (true) {
    const { data, error } = await supabase
      .from("subscribers")
      .select("email, token")
      .eq("status_page_id", pageId)
      .order("email")
      .range(all.length, all.length + SUBSCRIBER_LIMIT - 1);
    if (error) console.error("run-checks subscriber lookup error:", error);
    all.push(...(data ?? []));
    if (!data || data.length < SUBSCRIBER_LIMIT) return all;
  }
}

function chatMessage(task: NotificationTask, page: PageRow, hasOpenIncident: boolean): string {
  const dashboard = `https://statsy.page/dashboard/${page.slug}`;
  const lines = task.newStatus === "operational"
    ? [`✅ ${task.serviceName} is back up${task.downtimeMs === null ? "" : ` after ${formatDowntime(task.downtimeMs)}`}`]
    : [`${task.newStatus === "outage" ? "🔴" : "🟠"} ${task.serviceName}: ${task.newStatus}${task.reason ? ` (${task.reason})` : ""}`];
  if (task.inMaintenance) lines.push("This is during scheduled maintenance. Subscribers weren't emailed.");
  if (hasOpenIncident) lines.push("Your status page still has an open incident. Resolve it from the dashboard.");
  lines.push(`Dashboard: ${dashboard}`, `${page.name}: https://${page.slug}.statsy.page`);
  return lines.join("\n");
}

async function logFailures(sends: Promise<unknown>[]) {
  const results = await Promise.allSettled(sends);
  const failed = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
  if (failed.length > 0) {
    console.error(`${failed.length}/${results.length} alert sends failed:`, failed.map((f) => f.reason));
  }
}

async function sendAlerts(supabase: SupabaseClient, tasks: NotificationTask[]) {
  const ownerIds = [...new Set(tasks.map((t) => t.ownerId))];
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

  const pageIds = [...new Set(tasks.map((t) => t.statusPageId))];
  const [{ data: pages, error: pagesError }, webhooks, { data: openIncidents }] = await Promise.all([
    supabase.from("status_pages").select("id, name, slug, user_id").in("id", pageIds),
    getWebhooks(supabase, pageIds),
    supabase.from("incidents").select("status_page_id").in("status_page_id", pageIds).neq("status", "resolved"),
  ]);
  if (pagesError) console.error("run-checks alert page lookup error:", pagesError);
  const pageMap = new Map<string, PageRow>((pages as PageRow[] | null)?.map((p) => [p.id, p]) ?? []);
  const pagesWithIncident = new Set((openIncidents ?? []).map((i) => i.status_page_id as string));

  // Read now, while the run still has database time; sending comes after the owners.
  const subscriberPageIds = [...new Set(tasks.filter((t) => t.notifySubscribers).map((t) => t.statusPageId))];
  const subscribersLoading = Promise.all(
    subscriberPageIds.map(async (id) => [id, await getSubscribers(supabase, id)] as const),
  );

  const ownerSends: Promise<unknown>[] = [];
  for (const task of tasks) {
    const page = pageMap.get(task.statusPageId);
    if (!page) continue;
    const hasOpenIncident = task.newStatus === "operational" && pagesWithIncident.has(page.id);

    const ownerEmail = ownerEmailMap.get(task.ownerId);
    if (ownerEmail) {
      ownerSends.push(sendOwnerStatusAlert({
        to: ownerEmail,
        serviceName: task.serviceName,
        newStatus: task.newStatus,
        pageSlug: page.slug,
        pageName: page.name,
        reason: task.reason,
        downtimeMs: task.downtimeMs,
        inMaintenance: task.inMaintenance,
        hasOpenIncident,
      }));
    }

    const webhookUrl = webhooks.get(task.statusPageId);
    if (webhookUrl) {
      ownerSends.push(
        postToWebhook(webhookUrl, chatMessage(task, page, hasOpenIncident)).then((ok) => {
          if (!ok) throw new Error("chat webhook failed");
        }),
      );
    }
  }
  const [subscribers] = await Promise.all([subscribersLoading, logFailures(ownerSends)]);

  const subscriberMap = new Map(subscribers);
  await logFailures(tasks.map(async (task) => {
    const page = pageMap.get(task.statusPageId);
    const list = task.notifySubscribers ? subscriberMap.get(task.statusPageId) ?? [] : [];
    if (!page || list.length === 0) return;
    await sendSubscriberStatusChangeAlert({
      subscribers: list,
      serviceName: task.serviceName,
      newStatus: task.newStatus,
      pageSlug: page.slug,
      pageName: page.name,
      isPro: task.isPro,
      downtimeMs: task.downtimeMs,
    });
  }));
}

export async function runChecks(supabase: SupabaseClient, deps: RunChecksDeps): Promise<RunChecksResult> {
  const startedAt = Date.now();
  const maintenanceEmails: (() => Promise<unknown>)[] = [];
  try {
    await processMaintenanceTransitions(supabase, maintenanceEmails);
  } catch (e) {
    console.error("maintenance transition error:", e);
  }
  try {
    return await checkDueServices(supabase, deps, startedAt);
  } finally {
    // Subscriber mail waits until outages have been checked and owners told.
    for (const send of maintenanceEmails) await send();
  }
}

async function checkDueServices(
  supabase: SupabaseClient,
  { lookupHost, fetch: ping = fetch }: RunChecksDeps,
  startedAt: number,
): Promise<RunChecksResult> {
  const runAt = new Date(startedAt).toISOString();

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

  const maintenance = await getMaintenance(supabase, startedAt);
  // Without this, subscribers could be alerted about planned work. Retry next run.
  if (isTransientDbError(maintenance.error)) {
    console.error("run-checks maintenance lookup error:", maintenance.error);
    return { status: 503, body: { error: "Failed to fetch maintenance" } };
  }

  const planMap = new Map<string, Plan>();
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
  const checkResults: CheckResult[] = [];

  await runWithConcurrency(dueServices as ServiceRow[], CHECK_CONCURRENCY, async (service) => {
    const plan = planMap.get(service.user_id) ?? "free";
    const intervalMs = getIntervalMs(plan, service.check_interval_minutes);
    const nextRunAfter = (ms: number) => new Date(startedAt + ms - SCHEDULE_MARGIN_MS).toISOString();
    const lastWrite = service.last_checked_at
      ? Date.now() - new Date(service.last_checked_at).getTime()
      : Infinity;

    const probe = await probeUrl(service.monitor_url, lookupHost, ping);
    if (probe.outcome === "blocked") {
      // SSRF-blocked URL: advance schedule, keep state.
      stateUpdates.push({
        service_id: service.id,
        next_check_at: nextRunAfter(intervalMs),
        last_status_code: null,
        consecutive_failures: service.consecutive_failures,
        consecutive_slow_responses: service.consecutive_slow_responses,
      });
      if (lastWrite >= DISPLAY_REFRESH_MS) {
        await supabase.from("services").update({ last_checked_at: runAt }).eq("id", service.id);
      }
      return;
    }
    const { statusCode, responseTimeMs } = probe;
    const pingFailed = probe.outcome === "down";
    const inMaintenance = maintenance.active.has(service.id);
    if (!inMaintenance) {
      checkResults.push({ service_id: service.id, failed: pingFailed, response_time_ms: responseTimeMs });
    }

    const degradedThresholdMs = service.degraded_threshold_ms ?? DEFAULT_DEGRADED_THRESHOLD_MS;

    let newConsecutiveFailures: number;
    let newConsecutiveSlowResponses: number;
    let newStatus: "operational" | "degraded" | "outage";
    let needsRecheck = false;

    if (pingFailed) {
      newConsecutiveFailures = (service.consecutive_failures ?? 0) + 1;
      newConsecutiveSlowResponses = 0;
      newStatus = newConsecutiveFailures >= CONSECUTIVE_FAILURE_THRESHOLD ? "outage" : service.status;
      needsRecheck = newConsecutiveFailures < CONSECUTIVE_FAILURE_THRESHOLD;
    } else {
      newConsecutiveFailures = 0;
      const isSlow = (responseTimeMs ?? 0) >= degradedThresholdMs;
      newConsecutiveSlowResponses = isSlow ? (service.consecutive_slow_responses ?? 0) + 1 : 0;
      if (service.status === "outage" && (service.consecutive_failures ?? 0) > 0) {
        // First good check; an outage with 0 failures means the second one can end it.
        newStatus = "outage";
        needsRecheck = true;
      } else if (isSlow && newConsecutiveSlowResponses >= CONSECUTIVE_SLOW_THRESHOLD) {
        newStatus = "degraded";
      } else if (!isSlow || service.status === "outage") {
        newStatus = "operational";
      } else {
        newStatus = service.status;
      }
    }

    const nextCheckAt = nextRunAfter(needsRecheck ? RECHECK_MS : intervalMs);
    const statusChanged = newStatus !== service.status;

    // Unsaved status change: skip so the next run retries, never alert twice.
    if (statusChanged) {
      const { data: changed, error: statusError } = await supabase.from("services").update({
        status: newStatus,
        last_checked_at: runAt,
        response_time_ms: responseTimeMs,
      }).eq("id", service.id).eq("status", service.status).select("id");
      if (statusError) {
        console.error(`run-checks status update error for service ${service.id}:`, statusError);
        return;
      }
      // Another run already made this change and sent the alerts.
      if (!changed?.length) return;
    }

    let downtimeMs: number | null = null;
    let notifySubscribers = !inMaintenance;
    let outlastedMaintenance = false;
    if (newStatus === "outage" && pingFailed && !inMaintenance) {
      // An outage that began during maintenance is announced once the window is over.
      const mayOutlast = !statusChanged && !needsRecheck && maintenance.ended.has(service.id);
      if (statusChanged || mayOutlast) {
        const opened = await openOutage(supabase, {
          service_id: service.id,
          status_page_id: service.status_page_id,
          started_at: runAt,
          reason: probe.reason,
        });
        outlastedMaintenance = mayOutlast && opened;
      }
    } else if (statusChanged && service.status === "outage") {
      const outageStart = await closeOutage(supabase, service.id, runAt);
      if (outageStart) {
        downtimeMs = startedAt - new Date(outageStart).getTime();
        // Only announced outages are logged, so subscribers are waiting for this.
        notifySubscribers = true;
      }
      // Subscribers never heard about an outage that stayed inside maintenance.
      if (outageStart === null && maintenance.ended.has(service.id)) notifySubscribers = false;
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

    if ((statusChanged || outlastedMaintenance) && !overLimitServiceIds.has(service.id)) {
      notificationTasks.push({
        serviceName: service.name,
        statusPageId: service.status_page_id,
        newStatus,
        isPro: plan === "pro",
        ownerId: service.user_id,
        reason: probe.reason,
        downtimeMs,
        inMaintenance: inMaintenance && !notifySubscribers,
        notifySubscribers,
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

  if (checkResults.length > 0) {
    const { error: statsError } = await supabase.rpc("record_service_checks", { results: checkResults });
    // PGRST202: the v2 migration hasn't been run yet.
    if (statsError && statsError.code !== "PGRST202") console.error("run-checks stats error:", statsError);
  }

  await closeStaleOutages(supabase, runAt);

  if (notificationTasks.length > 0) await sendAlerts(supabase, notificationTasks);

  return { status: 200, body: { checked: dueServices.length } };
}
