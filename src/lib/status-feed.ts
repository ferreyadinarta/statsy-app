import type { SupabaseClient } from "@supabase/supabase-js";
import { escapeHtml } from "@/lib/html";
import { formatWindowRange, type MaintenanceState } from "@/lib/maintenance";
import { PLAN_LIMITS, type Plan } from "@/lib/plan-shared";
import { isTransientDbError } from "@/lib/supabase/resilience";

type PageAddress = { slug: string; custom_domain?: string | null };

export function publicPageUrl(page: PageAddress): string {
  return page.custom_domain ? `https://${page.custom_domain}` : `https://${page.slug}.statsy.page`;
}

export function feedUrl(page: PageAddress): string {
  return `${publicPageUrl(page)}/feed.xml`;
}

export type FeedPage = PageAddress & { id: string; name: string; created_at: string };

export type FeedIncident = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  created_at: string;
  incident_updates: { message: string; status: string; created_at: string }[];
};

export type FeedMaintenance = {
  id: string;
  title: string;
  description: string | null;
  starts_at: string;
  ends_at: string;
  state: MaintenanceState;
  started_at: string | null;
  completed_at: string | null;
  created_at?: string;
  maintenance_window_services?: { service_id: string }[];
};

type Entry = { id: string; title: string; published: string; updated: string; html: string };

// Characters XML doesn't allow, even escaped.
const INVALID_XML = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g;

const xml = (value: string) => escapeHtml(value.replace(INVALID_XML, ""));
const iso = (value: string | number) => new Date(value).toISOString();
const capital = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
const paragraph = (text: string) => `<p>${escapeHtml(text).replace(/\r?\n/g, "<br/>")}</p>`;

function incidentEntry(incident: FeedIncident): Entry {
  const updates = [...incident.incident_updates].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const latest = Math.max(Date.parse(incident.created_at), ...updates.map((u) => Date.parse(u.created_at)));
  return {
    id: `incident/${incident.id}`,
    title: `${capital(incident.status)}: ${incident.title}`,
    published: iso(incident.created_at),
    updated: iso(latest),
    html: [
      ...updates.map((u) =>
        `<p><strong>${escapeHtml(capital(u.status))}</strong>, ${iso(u.created_at).slice(0, 16).replace("T", " ")} UTC</p>${paragraph(u.message)}`),
      ...(incident.description ? [paragraph(incident.description)] : []),
    ].join(""),
  };
}

const MAINTENANCE_LABEL: Record<MaintenanceState, string> = {
  scheduled: "Scheduled maintenance",
  in_progress: "Maintenance in progress",
  completed: "Maintenance completed",
  cancelled: "Maintenance cancelled",
};

function maintenanceEntry(m: FeedMaintenance, serviceNames: Map<string, string>, now: number): Entry {
  const created = m.created_at ?? m.starts_at;
  // The stored state can lag behind the clock by a minute or more.
  const state = m.state === "completed" || m.state === "cancelled" ? m.state
    : now >= Date.parse(m.ends_at) ? "completed"
    : now >= Date.parse(m.starts_at) ? "in_progress" : m.state;
  const updated = {
    scheduled: created,
    in_progress: m.started_at ?? m.starts_at,
    completed: m.completed_at ?? m.ends_at,
    cancelled: created,
  }[state];
  const names = (m.maintenance_window_services ?? []).flatMap((l) => serviceNames.get(l.service_id) ?? []);
  return {
    id: `maintenance/${m.id}`,
    title: `${MAINTENANCE_LABEL[state]}: ${m.title}`,
    published: iso(created),
    updated: iso(updated),
    html: [
      paragraph(formatWindowRange(m.starts_at, m.ends_at)),
      ...(m.description ? [paragraph(m.description)] : []),
      ...(names.length > 0 ? [paragraph(`Affects: ${names.join(", ")}`)] : []),
    ].join(""),
  };
}

export function buildStatusFeed({ page, incidents, maintenance, services, now }: {
  page: FeedPage;
  incidents: FeedIncident[];
  maintenance: FeedMaintenance[];
  services: { id: string; name: string }[];
  now: number;
}): string {
  const names = new Map(services.map((s) => [s.id, s.name]));
  const entries = [
    ...incidents.map(incidentEntry),
    ...maintenance.map((m) => maintenanceEntry(m, names, now)),
  ].sort((a, b) => b.updated.localeCompare(a.updated) || a.id.localeCompare(b.id));
  const url = xml(publicPageUrl(page));
  // Database ids, so renaming the page or changing its domain never repeats old entries.
  const tag = "tag:statsy.page,2026:";

  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${tag}page/${page.id}</id>
  <title>${xml(`${page.name} status`)}</title>
  <updated>${entries[0]?.updated ?? iso(page.created_at)}</updated>
  <author><name>${xml(page.name)}</name></author>
  <link rel="self" type="application/atom+xml" href="${xml(feedUrl(page))}"/>
  <link rel="alternate" type="text/html" href="${url}"/>
${entries.map((e) => `  <entry>
    <id>${tag}${e.id}</id>
    <title>${xml(e.title)}</title>
    <published>${e.published}</published>
    <updated>${e.updated}</updated>
    <link rel="alternate" type="text/html" href="${url}"/>
    <content type="html">${xml(e.html)}</content>
  </entry>
`).join("")}</feed>
`;
}

export type FeedResult = { status: 200; body: string } | { status: 404 | 503 };

// Reads as a visitor and follows the same plan limits as the public page.
export async function loadStatusFeed(
  supabase: SupabaseClient,
  slug: string,
  getPlan: (userId: string) => Promise<Plan>,
  now = Date.now(),
): Promise<FeedResult> {
  const { data: page, error } = await supabase.from("status_pages").select("*").eq("slug", slug).maybeSingle();
  if (isTransientDbError(error)) return { status: 503 };
  if (error || !page) return { status: 404 };

  const [plan, ownerPages, services] = await Promise.all([
    getPlan(page.user_id),
    supabase.from("status_pages").select("id").eq("user_id", page.user_id).order("created_at", { ascending: true }),
    supabase.from("services").select("id, name").eq("status_page_id", page.id).order("created_at", { ascending: true }),
  ]);
  if (ownerPages.error || services.error) return { status: 503 };

  const limits = PLAN_LIMITS[plan];
  const paused = !ownerPages.data.slice(0, limits.pages).some((p) => p.id === page.id);
  // A paused page only shows its name, so its feed has no entries.
  if (paused) return { status: 200, body: buildStatusFeed({ page, incidents: [], maintenance: [], services: [], now }) };

  const since = new Date(now);
  since.setDate(since.getDate() - limits.historyDays);
  const [incidents, maintenance] = await Promise.all([
    supabase
      .from("incidents")
      .select("*, incident_updates(message, status, created_at)")
      .eq("status_page_id", page.id)
      // Open incidents always show, however old.
      .or(`created_at.gte.${since.toISOString()},status.neq.resolved`),
    supabase
      .from("maintenance_windows")
      .select("*, maintenance_window_services(service_id)")
      .eq("status_page_id", page.id)
      .gte("ends_at", since.toISOString()),
  ]);
  // An empty feed would look like "nothing happened".
  if (incidents.error || maintenance.error) return { status: 503 };

  return {
    status: 200,
    body: buildStatusFeed({
      page,
      incidents: incidents.data,
      maintenance: maintenance.data,
      services: services.data.slice(0, limits.services),
      now,
    }),
  };
}
