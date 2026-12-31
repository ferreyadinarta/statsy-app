import { createPublicClient } from "@/lib/supabase/public";
import { NextRequest, NextResponse } from "next/server";
import { getUserPlan, PLAN_LIMITS } from "@/lib/plan";
import { createTimeoutFetch, isTransientDbError, PUBLIC_DB_LIMITS } from "@/lib/supabase/resilience";
import { getUptime } from "@/lib/uptime-server";

// Open pages keep showing their last known status when they get an error.
function unavailable() {
  return NextResponse.json(
    { error: "Status temporarily unavailable" },
    {
      status: 503,
      headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" },
    },
  );
}

function resolveMaintenanceState(
  starts_at: string,
  ends_at: string,
  storedState: string,
): "scheduled" | "in_progress" | "completed" | "cancelled" {
  if (storedState === "cancelled") return "cancelled";
  const now = new Date();
  if (now >= new Date(ends_at)) return "completed";
  if (now >= new Date(starts_at)) return "in_progress";
  return "scheduled";
}

function computeLastUpdated(
  services: { created_at: string; last_checked_at: string | null }[],
  incidents: {
    created_at: string;
    incident_updates: { created_at: string }[];
  }[],
): string | null {
  const allDates = [
    ...services.map((s) => new Date(s.last_checked_at ?? s.created_at).getTime()),
    ...incidents.map((i) => new Date(i.created_at).getTime()),
    ...incidents.flatMap((i) =>
      i.incident_updates.map((u) => new Date(u.created_at).getTime()),
    ),
  ];
  if (allDates.length === 0) return null;
  const diffMs = new Date().getTime() - Math.max(...allDates);
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins} minute${diffMins === 1 ? "" : "s"} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;
  return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const supabase = createPublicClient({ fetch: createTimeoutFetch(PUBLIC_DB_LIMITS) });

  const { data: page, error: pageError } = await supabase
    .from("status_pages")
    .select("*")
    .eq("slug", slug)
    .single();

  if (isTransientDbError(pageError)) return unavailable();
  if (pageError || !page) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const [
    { data: services, error: servicesError },
    ownerPlan,
    { data: ownerPages, error: ownerPagesError },
  ] = await Promise.all([
    supabase
      .from("services")
      // No monitor_url: it can hold private paths or tokens.
      .select("id, name, status, created_at, last_checked_at")
      .eq("status_page_id", page.id)
      .order("created_at", { ascending: true }),
    getUserPlan(page.user_id),
    supabase
      .from("status_pages")
      .select("id")
      .eq("user_id", page.user_id)
      .order("created_at", { ascending: true }),
  ]);

  if (isTransientDbError(servicesError) || isTransientDbError(ownerPagesError)) {
    return unavailable();
  }

  const pageLimit = PLAN_LIMITS[ownerPlan].pages;
  const allowedPageIds = (ownerPages ?? []).slice(0, pageLimit).map((p) => p.id);
  const pagePaused = !allowedPageIds.includes(page.id);

  const daysToShow = PLAN_LIMITS[ownerPlan].historyDays;
  const dateThreshold = new Date();
  dateThreshold.setDate(dateThreshold.getDate() - daysToShow);

  const { data: incidents, error: incidentsError } = await supabase
    .from("incidents")
    .select(`*, incident_updates(id, message, status, created_at)`)
    .eq("status_page_id", page.id)
    // Open incidents always show, however old.
    .or(`created_at.gte.${dateThreshold.toISOString()},status.neq.resolved`)
    .order("created_at", { ascending: false });

  const { data: maintenance, error: maintenanceError } = await supabase
    .from("maintenance_windows")
    .select(
      "id, title, description, starts_at, ends_at, state, started_at, completed_at, maintenance_window_services(service_id)",
    )
    .eq("status_page_id", page.id)
    .gte("ends_at", dateThreshold.toISOString())
    .order("starts_at", { ascending: false });

  if (isTransientDbError(incidentsError) || isTransientDbError(maintenanceError)) {
    return unavailable();
  }

  const trimmedServices = (services ?? []).slice(0, PLAN_LIMITS[ownerPlan].services);
  const lastUpdated = computeLastUpdated(trimmedServices, incidents ?? []);
  const uptime = await getUptime(trimmedServices.map((s) => s.id), daysToShow);

  return NextResponse.json(
    {
      pagePaused,
      services: trimmedServices,
      uptime,
      incidents: incidents ?? [],
      maintenance: (maintenance ?? []).map((m) => ({
        ...m,
        state: resolveMaintenanceState(m.starts_at, m.ends_at, m.state),
      })),
      incidentDays: daysToShow,
      lastUpdated,
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET",
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function OPTIONS() {
  return new Response(null, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET",
    },
  });
}
