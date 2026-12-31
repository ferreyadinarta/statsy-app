"use client";

import IncidentCard from "@/components/incidents/IncidentCard";
import { createPublicClient } from "@/lib/supabase/public";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { Wrench, Calendar } from "lucide-react";
import UptimeStrip from "@/components/UptimeStrip";
import SubscribeButton from "@/components/public/SubscribeButton";
import { getOverallStatus, OVERALL_LABEL, statusHeadline } from "@/lib/overall-status";
import { chartDays, uptimeColor, uptimeSpan, type UptimeDay, type UptimeMap } from "@/lib/uptime";
import {
  computeUptimeBars as computeBars,
  maintenanceDayKeys,
  dayKey,
} from "@/lib/maintenance";

type IncidentUpdate = {
  id: string;
  message: string;
  status: "investigating" | "identified" | "monitoring" | "resolved";
  created_at: string;
};

type Incident = {
  id: string;
  title: string;
  description: string | null;
  status: "investigating" | "identified" | "monitoring" | "resolved";
  status_page_id: string;
  created_at: string;
  incident_updates: IncidentUpdate[];
};

type Service = {
  id: string;
  name: string;
  status: "operational" | "degraded" | "outage";
  created_at: string;
};

type StatusPage = {
  id: string;
  name: string;
  slug: string;
};

type PublicMaintenance = {
  id: string;
  title: string;
  description: string | null;
  starts_at: string;
  ends_at: string;
  state: "scheduled" | "in_progress" | "completed" | "cancelled";
  maintenance_window_services?: { service_id: string }[];
};

type Props = {
  page: StatusPage;
  services: Service[];
  uptime: UptimeMap;
  incidents: Incident[];
  maintenance: PublicMaintenance[];
  incidentDays: number;
  lastUpdated: string | null;
};

const INITIAL_SHOW = 3;

type UptimeBar = { date: Date; status: "operational" | "incident" | "maintenance" };

function UptimeBarTrack({
  bars,
  barHeight,
  gap,
  showLabel,
  labelText,
  className = "",
}: {
  bars: UptimeBar[];
  barHeight: number;
  gap: number;
  showLabel?: boolean;
  labelText?: string;
  className?: string;
}) {
  return (
    <div className={`w-full ${className}`}>
      <div className="flex" style={{ gap: `${gap}px` }}>
        {bars.map((bar, i) => {
          const total = bars.length;
          const isFirst = i < 4;
          const isLast = i > total - 5;
          const tooltipAlign = isFirst ? "left-0" : isLast ? "right-0" : "left-1/2 -translate-x-1/2";
          const arrowAlign = isFirst ? "left-3" : isLast ? "right-3" : "left-1/2 -translate-x-1/2";
          return (
            <div key={i} className="flex-1 relative group" style={{ minWidth: 0 }}>
              <div
                className="w-full rounded-[3px] cursor-default transition-all duration-150 group-hover:brightness-125 group-hover:scale-y-110 origin-bottom"
                style={{
                  height: `${barHeight}px`,
                  background:
                    bar.status === "maintenance"
                      ? "#665d50"
                      : bar.status === "operational"
                        ? "#1a7a4a"
                        : "#e8500a",
                }}
              />
              <div className={`absolute bottom-full mb-2 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-20 ${tooltipAlign}`}>
                <div className="px-2.5 py-1.5 rounded-[5px] shadow-xl" style={{ background: "#1a1714", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <p className="text-xs font-bold whitespace-nowrap" style={{ color: "#f5f2eb" }}>
                    {bar.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </p>
                  <p className="text-xs font-medium whitespace-nowrap" style={{ color: bar.status === "operational" ? "#4ade80" : bar.status === "maintenance" ? "#cbb89a" : "#fb923c" }}>
                    {bar.status === "operational" ? "Operational" : bar.status === "maintenance" ? "Scheduled maintenance" : "Incident"}
                  </p>
                </div>
                <div className={`absolute top-full ${arrowAlign} w-0 h-0`} style={{ borderLeft: "5px solid transparent", borderRight: "5px solid transparent", borderTop: "5px solid #1a1714" }} />
              </div>
            </div>
          );
        })}
      </div>
      {showLabel && labelText && (
        <p className="text-xs mt-1.5" style={{ color: "#665d50" }}>{labelText}</p>
      )}
    </div>
  );
}

function ActiveIncidentsSection({ incidents }: { incidents: Incident[] }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? incidents : incidents.slice(0, INITIAL_SHOW);
  const hidden = incidents.length - INITIAL_SHOW;

  return (
    <section className="mt-10 mb-10">
      <h2
        className="text-xl font-black mb-6"
        style={{
          fontFamily: "var(--font-head)",
          color: "#1a1714",
          letterSpacing: "-0.03em",
        }}
      >
        Active incidents
      </h2>
      <div className="flex flex-col gap-6">
        {visible.map((incident) => (
          <IncidentCard key={incident.id} incident={incident} isOwner={false} />
        ))}
      </div>
      {hidden > 0 && !expanded && (
        <button
          onClick={() => setExpanded(true)}
          className="mt-4 text-sm font-semibold cursor-pointer text-[#7c6f5e] hover:text-[#282625]"
        >
          + {hidden} more incident{hidden !== 1 ? "s" : ""} ▾
        </button>
      )}
      {expanded && incidents.length > INITIAL_SHOW && (
        <button
          onClick={() => setExpanded(false)}
          className="mt-4 text-sm font-semibold cursor-pointer text-[#7c6f5e] hover:text-[#282625]"
        >
          Show less ▴
        </button>
      )}
    </section>
  );
}

function MaintenanceBanner({
  m,
  ongoing,
  serviceNames,
}: {
  m: PublicMaintenance;
  ongoing: boolean;
  serviceNames: Record<string, string>;
}) {
  const [expanded, setExpanded] = useState(false);
  const hasDetail = !!(m.description || (m.maintenance_window_services ?? []).length > 0);
  const starts = new Date(m.starts_at);
  const ends = new Date(m.ends_at);

  const dateStr = starts.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const startTime = starts.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const endTime = ends.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const timeRange = `${startTime} – ${endTime}`;

  function getRelative() {
    const now = Date.now();
    if (ongoing) {
      const minsLeft = Math.ceil((ends.getTime() - now) / 60000);
      if (minsLeft <= 0) return "ending soon";
      if (minsLeft < 60) return `${minsLeft}m left`;
      return `${Math.ceil(minsLeft / 60)}h left`;
    } else {
      const minsUntil = Math.ceil((starts.getTime() - now) / 60000);
      if (minsUntil < 60) return `in ${minsUntil}m`;
      if (minsUntil < 1440) return `in ${Math.ceil(minsUntil / 60)}h`;
      return `in ${Math.ceil(minsUntil / 1440)}d`;
    }
  }

  const names = (m.maintenance_window_services ?? [])
    .map((l) => serviceNames[l.service_id])
    .filter(Boolean);

  const accentColor = ongoing ? "#e8500a" : "#665d50";
  const bg = ongoing ? "rgba(232,80,10,0.03)" : "#edeae3";
  const borderColor = ongoing ? "rgba(232,80,10,0.2)" : "#c4bfb4";

  return (
    <div
      className="rounded-[4px] mb-3 overflow-hidden"
      style={{ background: bg, border: `1.5px solid ${borderColor}` }}
    >
      {/* Strip row */}
      <div
        className={`px-5 py-3 flex items-center gap-3 transition-colors duration-150 ${hasDetail ? "cursor-pointer select-none" : ""}`}
        style={hasDetail ? { ["--hover-bg" as string]: ongoing ? "rgba(232,80,10,0.1)" : "#e4e0d8" } : undefined}
        onClick={hasDetail ? () => setExpanded((p) => !p) : undefined}
        onMouseEnter={hasDetail ? (e) => { e.currentTarget.style.background = ongoing ? "rgba(232,80,10,0.1)" : "#e4e0d8"; } : undefined}
        onMouseLeave={hasDetail ? (e) => { e.currentTarget.style.background = ""; } : undefined}
      >
        {ongoing
          ? <Wrench size={13} style={{ color: accentColor, flexShrink: 0 }} />
          : <Calendar size={13} style={{ color: accentColor, flexShrink: 0 }} />}
        <span className="text-sm font-semibold flex-1 min-w-0" style={{ color: "#1a1714" }}>
          {ongoing ? "Maintenance in progress" : "Scheduled maintenance"}
          {m.title ? <span style={{ color: "#665d50" }}> — {m.title}</span> : null}
        </span>
        <span className="text-xs font-semibold flex-shrink-0" style={{ color: accentColor }}>
          {ongoing ? getRelative() : `${dateStr} · ${timeRange}`}
        </span>
        {hasDetail && (
          <span className="flex-shrink-0 text-xs ml-1" style={{ color: "#665d50" }}>
            {expanded ? "▴" : "▾"}
          </span>
        )}
      </div>

      {/* Expanded detail */}
      {hasDetail && (
        <div
          style={{
            display: "grid",
            gridTemplateRows: expanded ? "1fr" : "0fr",
            transition: "grid-template-rows 0.22s ease",
          }}
        >
        <div style={{ overflow: "hidden" }}>
        <div
          className="px-5 pt-3 pb-4 flex flex-col gap-2"
          style={{ borderTop: `1px solid ${borderColor}`, background: "rgba(255,255,255,0.6)" }}
        >
          {ongoing && (
            <p className="text-xs font-semibold" style={{ color: "#665d50" }}>
              {dateStr} · {timeRange}
            </p>
          )}
          {m.description && (
            <p className="text-sm leading-relaxed" style={{ color: "#1a1714" }}>{m.description}</p>
          )}
          {names.length > 0 && (
            <p className="text-xs" style={{ color: "#665d50" }}>
              <span className="font-semibold" style={{ color: "#3d3830" }}>Affects:</span>{" "}
              {names.join(", ")}
            </p>
          )}
        </div>
        </div>
        </div>
      )}
    </div>
  );
}

function ServiceHistory({ days, total }: { days: UptimeDay[]; total: string | null }) {
  return (
    <div className="mt-3">
      <UptimeStrip days={days} height={24} />
      <div className="flex justify-between text-xs mt-1.5" style={{ color: "#665d50" }}>
        <span className="sm:hidden">{Math.min(days.length, 30) - 1} days ago</span>
        <span className="hidden sm:inline">{days.length - 1} days ago</span>
        {total && <span className="font-semibold" style={{ color: "#1a1714" }}>{total}</span>}
        <span>Today</span>
      </div>
    </div>
  );
}

export default function PublicStatusPageClient({
  page,
  services: initialServices,
  uptime: initialUptime,
  incidents: initialIncidents,
  maintenance: initialMaintenance,
  incidentDays: initialIncidentDays,
  lastUpdated: initialLastUpdated,
}: Props) {
  const [services, setServices] = useState<Service[]>(initialServices);
  const [uptime, setUptime] = useState<UptimeMap>(initialUptime);
  const [incidents, setIncidents] = useState<Incident[]>(initialIncidents);
  const [maintenance, setMaintenance] = useState<PublicMaintenance[]>(initialMaintenance);
  const [incidentDays, setIncidentDays] = useState(initialIncidentDays);
  const [lastUpdated, setLastUpdated] = useState<string | null>(initialLastUpdated);

  // What is on screen, readable from realtime callbacks without resubscribing
  const shownServices = useRef<Service[]>(initialServices);
  const shownIncidents = useRef<Incident[]>(initialIncidents);
  // Latest name/status per service from realtime. Catches quick flips (A to B to A)
  // that land while a refresh is still in flight.
  const latestServiceEvent = useRef(new Map<string, string>());

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/public-status/${page.slug}`);
      if (!res.ok) return;
      const data = await res.json();
      shownServices.current = data.services;
      shownIncidents.current = data.incidents;
      setServices(data.services);
      setUptime(data.uptime ?? {});
      setIncidents(data.incidents);
      setMaintenance(data.maintenance ?? []);
      setIncidentDays(data.incidentDays);
      setLastUpdated(data.lastUpdated);
    } catch {
      // silently ignore network errors
    }
  }, [page.slug]);

  useEffect(() => {
    const serviceKey = (s: Partial<Service>) => JSON.stringify([s.name, s.status]);

    // Monitoring also writes last_checked_at / response_time_ms, which this page
    // doesn't show. Only refresh when something visible changed.
    function onServiceChange(payload: RealtimePostgresChangesPayload<Service>) {
      if (payload.eventType === "UPDATE") {
        const { id } = payload.new;
        const key = serviceKey(payload.new);
        const previousKey = latestServiceEvent.current.get(id);
        latestServiceEvent.current.set(id, key);
        const shown = shownServices.current.find((s) => s.id === id);
        const unchanged =
          shown !== undefined &&
          serviceKey(shown) === key &&
          (previousKey === undefined || previousKey === key);
        if (unchanged) return;
      }
      refresh();
    }

    // incident_updates has no status_page_id to filter on, so ignore updates
    // for incidents that aren't on this page. Deletes may only include the id.
    function onIncidentUpdateChange(
      payload: RealtimePostgresChangesPayload<{ id: string; incident_id: string }>,
    ) {
      const isOnPage =
        payload.eventType === "DELETE"
          ? shownIncidents.current.some((i) =>
              i.incident_updates.some((u) => u.id === payload.old.id),
            )
          : shownIncidents.current.some((i) => i.id === payload.new.incident_id);
      if (isOnPage) refresh();
    }

    const supabase = createPublicClient();
    const channel = supabase
      .channel(`public-status-${page.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "services", filter: `status_page_id=eq.${page.id}` }, onServiceChange)
      .on("postgres_changes", { event: "*", schema: "public", table: "incidents", filter: `status_page_id=eq.${page.id}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "incident_updates" }, onIncidentUpdateChange)
      .on("postgres_changes", { event: "*", schema: "public", table: "maintenance_windows", filter: `status_page_id=eq.${page.id}` }, refresh)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [page.id, refresh]);

  // Precise timeouts for maintenance state transitions
  useEffect(() => {
    const now = Date.now();
    const timeouts: ReturnType<typeof setTimeout>[] = [];

    maintenance.forEach((m) => {
      const startsAt = new Date(m.starts_at).getTime();
      const endsAt = new Date(m.ends_at).getTime();
      if (startsAt > now) timeouts.push(setTimeout(refresh, startsAt - now + 300));
      if (endsAt > now) timeouts.push(setTimeout(refresh, endsAt - now + 300));
    });

    return () => timeouts.forEach(clearTimeout);
  }, [maintenance, refresh]);
  const activeIncidents = incidents.filter((i) => i.status !== "resolved");
  const overallStatus = getOverallStatus(services, activeIncidents.length > 0);
  const statusConfig = {
    label: overallStatus === "outage" || overallStatus === "degraded"
      ? statusHeadline(services, null)
      : OVERALL_LABEL[overallStatus],
    ...{
      operational: { bg: "#e8f5ee", border: "#1a7a4a", text: "#1a7a4a" },
      degraded: { bg: "rgba(232,80,10,0.08)", border: "#e8500a", text: "#b83a06" },
      incident: { bg: "rgba(232,80,10,0.08)", border: "#e8500a", text: "#b83a06" },
      outage: { bg: "#fdeae8", border: "#d32f2f", text: "#b71c1c" },
      empty: { bg: "white", border: "#a39b8d", text: "#665d50" },
    }[overallStatus],
  };

  function getServiceStatusColor(status: Service["status"]) {
    switch (status) {
      case "operational":
        return { bg: "#e8f5ee", text: "#1a7a4a", border: "#1a7a4a" };
      case "degraded":
        return {
          bg: "rgba(232,80,10,0.08)",
          text: "#b83a06",
          border: "#e8500a",
        };
      case "outage":
        return { bg: "#fdeae8", text: "#b71c1c", border: "#d32f2f" };
    }
  }

  function getServiceStatusDot(status: Service["status"]) {
    const colorMap = {
      operational: "#1a7a4a",
      degraded: "#e8500a",
      outage: "#d32f2f",
    };
    return (
      <div
        className="w-2 h-2 rounded-full flex-shrink-0"
        style={{ background: colorMap[status] }}
      />
    );
  }

  function getServiceStatusLabel(status: Service["status"]) {
    switch (status) {
      case "operational":
        return "Operational";
      case "degraded":
        return "Degraded";
      case "outage":
        return "Outage";
    }
  }

  function computeUptimeBars() {
    const today = new Date();

    const incidentDayKeys = new Set<string>();
    incidents.forEach((incident) => {
      incidentDayKeys.add(dayKey(new Date(incident.created_at)));
    });

    const mKeys = maintenanceDayKeys(
      maintenance.map((m) => ({
        starts_at: m.starts_at,
        ends_at: m.ends_at,
        state: m.state,
      })),
      today,
    );

    return computeBars({
      days: incidentDays,
      today,
      incidentDayKeys,
      maintenanceDayKeys: mKeys,
    });
  }

  function computeStreak() {
    if (incidents.length === 0) return incidentDays;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const lastIncident = new Date(
      Math.max(...incidents.map((i) => new Date(i.created_at).getTime())),
    );
    lastIncident.setHours(0, 0, 0, 0);
    return Math.floor(
      (today.getTime() - lastIncident.getTime()) / 86400000,
    );
  }

  const { bars: uptimeBars } = computeUptimeBars();
  const streak = computeStreak();
  const hasIssue = overallStatus === "outage" || overallStatus === "degraded" || overallStatus === "incident";
  const hasUptime = services.some((s) => uptime[s.id]);
  // Services without monitoring still get a row, from the same days.
  const blankDays: UptimeDay[] = (Object.values(uptime)[0]?.days ?? []).map(({ day }) => ({ day, uptime: null }));
  const charts = Object.fromEntries(services.map((s) => {
    const days = chartDays(uptime[s.id]?.days ?? blankDays, s.created_at, incidents);
    const last = days.length - 1;
    // A service marked as down or slow by hand is not quiet today.
    if (last >= 0 && s.status !== "operational" && days[last].quiet) days[last] = { ...days[last], quiet: false };
    return [s.id, days];
  }));
  const hasQuietDays = Object.values(charts).some((days) => days.some((d) => d.quiet));
  const pastIncidents = incidents.filter((i) => i.status === "resolved");
  const upcomingMaintenance = maintenance.filter((m) => m.state === "scheduled");
  const ongoingMaintenance = maintenance.filter((m) => m.state === "in_progress");
  const pastMaintenance = maintenance
    .filter((m) => m.state === "completed" || m.state === "cancelled")
    .sort((a, b) => new Date(b.ends_at).getTime() - new Date(a.ends_at).getTime());
  const serviceNames = Object.fromEntries(services.map((s) => [s.id, s.name]));

  return (
    <>
      {/* Header */}
      <div className="mb-8">
        <h1
          className="mb-6 break-words"
          style={{
            fontFamily: "var(--font-head)",
            fontWeight: 900,
            fontSize: "clamp(1.75rem, 6vw, 3rem)",
            letterSpacing: "-0.04em",
            lineHeight: "1",
            color: "#1a1714",
          }}
        >
          {page.name}
        </h1>
        <div
          role="status"
          className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 sm:px-6 py-5 rounded-[4px]"
          style={{ background: statusConfig.bg, border: `1.5px solid ${statusConfig.border}` }}
        >
          <span className="w-3.5 h-3.5 rounded-full flex-shrink-0" style={{ background: statusConfig.border }} />
          <div className="flex-1 basis-48 min-w-0">
            <p
              className="break-words"
              style={{ fontFamily: "var(--font-head)", fontWeight: 900, fontSize: "clamp(1.15rem, 3.5vw, 1.5rem)", letterSpacing: "-0.02em", wordSpacing: "0.06em", lineHeight: 1.2, color: statusConfig.text }}
            >
              {statusConfig.label}
            </p>
            {lastUpdated && (
              <p className="text-sm mt-1" style={{ color: "#3d3830" }}>Last updated {lastUpdated.toLowerCase()}</p>
            )}
          </div>
          {hasIssue && <SubscribeButton statusPageId={page.id} label="Email me when it's fixed" />}
        </div>
      </div>

      {/* ── ACTIVE INCIDENTS ── */}
      {activeIncidents.length > 0 && (
        <ActiveIncidentsSection incidents={activeIncidents} />
      )}

      {/* ── MAINTENANCE BANNERS ── */}
      {(ongoingMaintenance.length > 0 || upcomingMaintenance.length > 0) && (
        <div className="mb-8">
          {ongoingMaintenance.map((m) => (
            <MaintenanceBanner key={m.id} m={m} ongoing serviceNames={serviceNames} />
          ))}
          {upcomingMaintenance.map((m) => (
            <MaintenanceBanner key={m.id} m={m} ongoing={false} serviceNames={serviceNames} />
          ))}
        </div>
      )}

      {/* ── SERVICES ── */}
      <section className="mb-10">
        {services.length === 0 ? activeIncidents.length > 0 ? null : (
          <div
            className="flex flex-col items-center text-center py-16 rounded-[4px]"
            style={{ border: "1.5px solid #e4dfd4", background: "white" }}
          >
            <p className="text-sm" style={{ color: "#665d50" }}>
              Nothing to show yet. Check back soon.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {services.map((service) => {
              const colors = getServiceStatusColor(service.status);
              return (
                <div
                  key={service.id}
                  className="px-4 sm:px-6 py-4 sm:py-5 rounded-[4px] bg-white"
                  style={{ border: `1.5px solid ${service.status === "operational" ? "#e4dfd4" : colors.border}` }}
                >
                  <div className="flex items-center justify-between">
                  <span
                    className="text-base sm:text-lg font-bold min-w-0 break-words mr-3"
                    style={{
                      fontFamily: "var(--font-head)",
                      color: "#1a1714",
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {service.name}
                  </span>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {getServiceStatusDot(service.status)}
                    <span
                      className="text-sm sm:text-base font-semibold"
                      style={{ color: service.status === "operational" ? "#1a1714" : colors.text }}
                    >
                      {getServiceStatusLabel(service.status)}
                    </span>
                  </div>
                  </div>
                  {charts[service.id].length > 0 && (
                    <ServiceHistory
                      days={charts[service.id]}
                      total={uptime[service.id] ? `${uptime[service.id].uptimePct}% ${uptimeSpan(uptime[service.id])}` : null}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
        {hasQuietDays && (
          <p className="flex items-center gap-2 text-xs mt-3" style={{ color: "#665d50" }}>
            <span className="w-2.5 h-3 rounded-[1px] flex-shrink-0" style={{ background: uptimeColor(null, true) }} />
            No incident reported, uptime not measured
          </p>
        )}
      </section>


      {/* Incident history, only when there is no measured uptime to show */}
      {services.length > 0 && !hasUptime && !hasIssue && (
        <section className="mb-10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 gap-0.5">
            <span className="text-sm font-medium" style={{ color: "#665d50" }}>
              Incidents over the last {incidentDays} days
            </span>
            <span className="text-sm font-semibold" style={{ color: activeIncidents.length > 0 || streak === 0 ? "#b83a06" : "#1a7a4a" }}>
              {activeIncidents.length > 0
                ? "Incident ongoing"
                : streak === 0
                ? "Incident today"
                : `${streak} day${streak === 1 ? "" : "s"} without incident`}
            </span>
          </div>

          {uptimeBars.some((b) => b.status === "maintenance") && (
            <div className="flex items-center gap-4 mb-3 text-xs" style={{ color: "#665d50" }}>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-3 rounded-[2px]" style={{ background: "#1a7a4a" }} /> Operational
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-3 rounded-[2px]" style={{ background: "#e8500a" }} /> Incident
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-3 rounded-[2px]" style={{ background: "#665d50" }} /> Maintenance
              </span>
            </div>
          )}

          {/* Mobile: last 30 bars */}
          <UptimeBarTrack
            bars={uptimeBars.slice(-30)}
            barHeight={36}
            gap={3}
            showLabel={incidentDays > 30}
            labelText="last 30 days"
            className="sm:hidden"
          />
          {/* Desktop: all bars */}
          <UptimeBarTrack
            bars={uptimeBars}
            barHeight={32}
            gap={3}
            className="hidden sm:block"
          />
        </section>
      )}

      {/* ── PAST INCIDENTS ── */}
      <section className="mt-10">
        <h2
          className="text-xl font-black mb-6"
          style={{
            fontFamily: "var(--font-head)",
            color: "#1a1714",
            letterSpacing: "-0.03em",
          }}
        >
          Past incidents
        </h2>
        {pastIncidents.length === 0 ? (
          <div
            className="flex items-center gap-3 px-6 py-5 rounded-[4px]"
            style={{ border: "1.5px solid #e4dfd4", background: "white" }}
          >
            <div
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ background: hasIssue ? "#a39b8d" : "#1a7a4a" }}
            />
            <p className="text-sm font-medium text-pretty" style={{ color: "#3d3830" }}>
              No {hasIssue ? "earlier " : ""}incidents posted in the past {incidentDays} days
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {pastIncidents.map((incident) => (
              <IncidentCard
                key={incident.id}
                incident={incident}
                isOwner={false}
              />
            ))}
          </div>
        )}
      </section>

      {/* ── PAST MAINTENANCE ── */}
      {pastMaintenance.length > 0 && (
        <PastMaintenanceSection pastMaintenance={pastMaintenance} serviceNames={serviceNames} />
      )}
    </>
  );
}

const MAINTENANCE_INITIAL_SHOW = 3;

function PastMaintenanceSection({ pastMaintenance, serviceNames }: { pastMaintenance: PublicMaintenance[]; serviceNames: Record<string, string> }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? pastMaintenance : pastMaintenance.slice(0, MAINTENANCE_INITIAL_SHOW);
  const hidden = pastMaintenance.length - MAINTENANCE_INITIAL_SHOW;

  return (
        <section className="mt-10">
          <h2
            className="text-xl font-black mb-6"
            style={{ fontFamily: "var(--font-head)", color: "#1a1714", letterSpacing: "-0.03em" }}
          >
            Past maintenance
          </h2>
          <div className="flex flex-col gap-6">
            {visible.map((m) => {
              const cancelled = m.state === "cancelled";
              const starts = new Date(m.starts_at);
              const ends = new Date(m.ends_at);
              const dateStr = starts.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
              const startTime = starts.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
              const endTime = ends.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
              const badgeColor = cancelled ? "#665d50" : "#1a7a4a";
              const headerBg = cancelled ? "rgba(26,23,20,0.04)" : "#e8f5ee";
              return (
                <div
                  key={m.id}
                  className="rounded-[4px] overflow-hidden"
                  style={{ border: "1.5px solid #1a1714", background: "white", boxShadow: "3px 3px 0 #1a1714" }}
                >
                  {/* Header */}
                  <div
                    className="px-6 py-4"
                    style={{ background: headerBg, borderBottom: `2px solid ${badgeColor}` }}
                  >
                    <div className="mb-2">
                      <span
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-bold"
                        style={{ background: badgeColor, color: "white" }}
                      >
                        <Wrench size={10} />
                        {cancelled ? "Cancelled" : "Completed"}
                      </span>
                    </div>
                    <h3
                      className="text-xl font-black"
                      style={{ fontFamily: "var(--font-head)", color: "#1a1714", letterSpacing: "-0.03em", lineHeight: "1.2" }}
                    >
                      {m.title}
                    </h3>
                    <span className="text-xs font-medium mt-1 block" style={{ color: "#665d50" }}>
                      {dateStr} · {startTime} – {endTime}
                    </span>
                  </div>

                  {/* Description or affected services */}
                  {(m.description || (m.maintenance_window_services ?? []).length > 0) && (
                    <div className="px-6 py-4">
                      {m.description && (
                        <p className="text-sm leading-relaxed" style={{ color: "#3d3830" }}>{m.description}</p>
                      )}
                      {(m.maintenance_window_services ?? []).length > 0 && (
                        <p className="text-xs mt-1" style={{ color: "#665d50" }}>
                          Affected: {(m.maintenance_window_services ?? []).map((l) => serviceNames[l.service_id]).filter(Boolean).join(", ")}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {hidden > 0 && !expanded && (
            <button
              onClick={() => setExpanded(true)}
              className="mt-4 text-sm font-semibold cursor-pointer"
              style={{ color: "#7c6f5e" }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#282625")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "#7c6f5e")}
            >
              + {hidden} more {hidden === 1 ? "window" : "windows"} ▾
            </button>
          )}
          {expanded && pastMaintenance.length > MAINTENANCE_INITIAL_SHOW && (
            <button
              onClick={() => setExpanded(false)}
              className="mt-4 text-sm font-semibold cursor-pointer"
              style={{ color: "#7c6f5e" }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#282625")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "#7c6f5e")}
            >
              Show less ▴
            </button>
          )}
        </section>
  );
}
