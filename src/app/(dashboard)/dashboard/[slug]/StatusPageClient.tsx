// src/app/(dashboard)/dashboard/[slug]/StatusPageClient.tsx
"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import {
    Plus,
    Edit2,
    Trash2,
    Code2,
    Copy,
    Check,
    Zap,
} from "lucide-react";
import DeleteServiceConfirm from "@/components/services/DeleteServiceConfirm";
import AddServiceModal from "@/components/services/AddServiceModal";
import EditServiceModal from "@/components/services/EditServiceModal";
import CreateIncidentModal from "@/components/incidents/CreateIncidentModal";
import IncidentCard from "@/components/incidents/IncidentCard";
import ScheduleMaintenanceModal from "@/components/maintenance/ScheduleMaintenanceModal";
import UrlQuickStart from "@/components/onboarding/UrlQuickStart";
import OutageLog from "@/components/dashboard/OutageLog";
import type { Outage } from "@/lib/outages";
import StatusSummary from "@/components/dashboard/StatusSummary";
import { formatMs, timeAgo } from "@/lib/time";
import SetupChecklist from "@/components/onboarding/SetupChecklist";
import UptimeStrip from "@/components/UptimeStrip";
import ResponseTimes from "@/components/dashboard/ResponseTimes";
import { useToast } from "@/lib/use-toast";
import { chartDays, uptimeSpan, type ServiceUptime, type UptimeMap } from "@/lib/uptime";
import MaintenanceCard, { type Maintenance } from "@/components/maintenance/MaintenanceCard";

type IncidentStatus = "investigating" | "identified" | "monitoring" | "resolved";

type IncidentUpdate = {
    id: string;
    message: string;
    status: IncidentStatus;
    created_at: string;
};

type Incident = {
    id: string;
    title: string;
    description: string | null;
    status: IncidentStatus;
    status_page_id: string;
    created_at: string;
    incident_updates: IncidentUpdate[];
};

type Service = {
    id: string;
    name: string;
    status: "operational" | "degraded" | "outage";
    created_at: string;
    monitor_url: string | null;
    last_checked_at: string | null;
    response_time_ms: number | null;
    check_interval_minutes: number | null;
    degraded_threshold_ms: number | null;
};

type StatusPage = {
    id: string;
    name: string;
    slug: string;
};

import type { GraceInfo } from "@/lib/plan-shared";
import { PLAN_LIMITS } from "@/lib/plan-shared";

type Props = {
    page: StatusPage;
    services: Service[];
    incidents: Incident[];
    subscriberCount: number;
    plan: "free" | "pro";
    graceInfo: GraceInfo;
    uptime: UptimeMap;
    outages: Outage[];
    hasWebhook: boolean;
    incidentService: string | null;
    incidentSlow: boolean;
};

function incidentTitleFor(service: string, slow: boolean) {
    return `${service} is ${slow ? "slow" : "down"}`;
}

// ── Syntax Highlighting ──────────────────────────────────────────────────────

function HighlightedHtml({ code }: { code: string }) {
    const TOKEN_RE = /(<\/?\w[\w:-]*\s*\/?>?|\/?>|[\w:-]+=|"[^"]*")/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let key = 0;
    while ((match = TOKEN_RE.exec(code)) !== null) {
        if (match.index > lastIndex)
            parts.push(code.slice(lastIndex, match.index));
        const t = match[0];
        let color = "#9ca3af";
        if (t.startsWith("<") || t === ">" || t === "/>") color = "#6ee7b7";
        else if (t.endsWith("=")) color = "#93c5fd";
        else if (t.startsWith('"')) color = "#fcd34d";
        parts.push(
            <span key={key++} style={{ color }}>
                {t}
            </span>,
        );
        lastIndex = match.index + t.length;
    }
    if (lastIndex < code.length) parts.push(code.slice(lastIndex));
    return <>{parts}</>;
}

function HighlightedJs({ code }: { code: string }) {
    const TOKEN_RE =
        /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:var|function|return|if|fetch|else|null|true|false)\b|\/\/.*)/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let key = 0;
    while ((match = TOKEN_RE.exec(code)) !== null) {
        if (match.index > lastIndex)
            parts.push(code.slice(lastIndex, match.index));
        const t = match[0];
        let color = "#9ca3af";
        if (t.startsWith('"') || t.startsWith("'")) color = "#86efac";
        else if (/^\/\//.test(t)) color = "#6b7280";
        else color = "#c084fc";
        parts.push(
            <span key={key++} style={{ color }}>
                {t}
            </span>,
        );
        lastIndex = match.index + t.length;
    }
    if (lastIndex < code.length) parts.push(code.slice(lastIndex));
    return <>{parts}</>;
}

// ── Embed Badge Section ──────────────────────────────────────────────────────

function EmbedBadgeSection({ slug, services }: { slug: string; services: { id: string; status: string }[] }) {
    const [activeTab, setActiveTab] = useState<"iframe" | "js">("iframe");
    const [copied, setCopied] = useState(false);
    const [badgeTick, setBadgeTick] = useState(0);
    const servicesSig = services.map((s) => `${s.id}:${s.status}`).join(",");

    useEffect(() => {
        const id = setInterval(() => setBadgeTick((k) => k + 1), 60_000);
        return () => clearInterval(id);
    }, []);

    const badgeUrl = `${process.env.NEXT_PUBLIC_APP_URL}/badge/${slug}`;
    const pageUrl = `https://${slug}.statsy.page`;

    const iframeSnippet = `<iframe
  src="${badgeUrl}"
  width="280"
  height="36"
  scrolling="no"
  style="border:none;overflow:hidden;"
  title="${slug} status"
></iframe>`;

    const jsSnippet = `<div id="statsy-badge-${slug}"></div>
<script>
  (function() {
    fetch("${process.env.NEXT_PUBLIC_APP_URL}/api/badge/${slug}")
      .then(function(r) { return r.json(); })
      .then(function(d) {
        var colors = {
          operational: { bg: "#e8f5ee", border: "#1a7a4a", text: "#1a7a4a", dot: "#1a7a4a" },
          degraded:    { bg: "rgba(232,80,10,0.1)", border: "#e8500a", text: "#b83a06", dot: "#e8500a" },
          outage:      { bg: "#fdeae8", border: "#d32f2f", text: "#b71c1c", dot: "#d32f2f" }
        };
        var c = colors[d.status] || colors.operational;
        var el = document.getElementById("statsy-badge-${slug}");
        if (!el) return;
        el.innerHTML = '<a href="${pageUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:8px;padding:7px 14px;border-radius:999px;border:1.5px solid '+c.border+';background:'+c.bg+';text-decoration:none;font-size:13px;font-weight:600;color:'+c.text+';font-family:-apple-system,BlinkMacSystemFont,sans-serif;">'
          + '<span style="width:8px;height:8px;border-radius:50%;background:'+c.dot+';flex-shrink:0;"></span>'
          + '<strong style="color:#1a1714;font-size:12px;">' + d.name + '</strong>'
          + '<span style="color:#c4bfb4;">·</span>'
          + d.label
          + '</a>';
      });
  })();
</script>`;

    const activeSnippet = activeTab === "iframe" ? iframeSnippet : jsSnippet;

    function copyToClipboard() {
        navigator.clipboard.writeText(activeSnippet).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    }

    const tabs = [
        {
            id: "iframe" as const,
            label: "iFrame",
            tag: "Easiest",
            description: "Drop-in, zero dependencies",
        },
        {
            id: "js" as const,
            label: "JS Snippet",
            tag: "Flexible",
            description: "Inline, fully styleable",
        },
    ];

    return (
        <section className="mb-10">
            {/* Header */}
            <div className="flex items-start justify-between mb-6">
                <div>
                    <h2
                        className="text-xl font-black mb-1.5"
                        style={{
                            fontFamily: "var(--font-head)",
                            color: "#1a1714",
                            letterSpacing: "-0.03em",
                        }}
                    >
                        Status badge
                    </h2>
                    <p
                        className="text-sm font-medium"
                        style={{ color: "#665d50" }}
                    >
                        Add a live status badge to your site.
                    </p>
                </div>
                <Code2
                    size={18}
                    style={{ color: "#665d50", flexShrink: 0, marginTop: 4 }}
                />
            </div>

            {/* Live Preview */}
            <div
                className="mb-3 rounded-[4px] overflow-hidden"
                style={{ border: "1.5px solid #e4dfd4" }}
            >
                <div
                    className="px-4 py-2 flex items-center gap-2"
                    style={{
                        borderBottom: "1.5px solid #e4dfd4",
                        background: "#faf8f4",
                    }}
                >
                    <span
                        className="text-xs font-bold"
                        style={{ color: "#3d3830" }}
                    >
                        Preview
                    </span>
                    <span
                        className="text-xs font-medium"
                        style={{ color: "#665d50" }}
                    >
                        Refreshes every minute
                    </span>
                </div>
                <div
                    className="flex items-center justify-center py-8"
                    style={{
                        background:
                            "radial-gradient(circle, #e4dfd4 1px, transparent 1px)",
                        backgroundSize: "18px 18px",
                        backgroundColor: "#fdfcf9",
                    }}
                >
                    <iframe
                        key={`${servicesSig}-${badgeTick}`}
                        src={badgeUrl}
                        width={320}
                        height={36}
                        style={{
                            border: "none",
                            overflow: "hidden",
                            display: "block",
                        }}
                        title={`${slug} status badge`}
                    />
                </div>
            </div>

            {/* Embed Method Tabs + Code */}
            <div
                className="rounded-[4px] overflow-hidden"
                style={{ border: "1.5px solid #e4dfd4", background: "white" }}
            >
                {/* Tab Bar */}
                <div
                    className="flex items-stretch"
                    style={{
                        background: "#faf8f4",
                        borderBottom: "1.5px solid #e4dfd4",
                    }}
                >
                    {tabs.map((tab) => {
                        const active = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => {
                                    setActiveTab(tab.id);
                                    setCopied(false);
                                }}
                                className="flex items-center gap-2.5 px-4 py-3 transition-all cursor-pointer text-left relative"
                                style={{
                                    background: "transparent",
                                    borderRight: "1.5px solid #e4dfd4",
                                    
                                }}
                            >
                                {active && (
                                    <span
                                        style={{
                                            position: "absolute",
                                            bottom: 0,
                                            left: 0,
                                            right: 0,
                                            height: 2,
                                            background: "#1a7a4a",
                                        }}
                                    />
                                )}
                                <div className="flex flex-col gap-0.5">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="text-xs font-bold"
                                            style={{
                                                color: active
                                                    ? "#1a1714"
                                                    : "#665d50",
                                                fontFamily:
                                                    "ui-monospace, monospace",
                                            }}
                                        >
                                            {tab.label}
                                        </span>
                                        <span
                                            className="text-xs font-bold px-1.5 py-0.5 rounded-full"
                                            style={{
                                                background: active
                                                    ? "#e8f5ee"
                                                    : "#f0ece4",
                                                color: active
                                                    ? "#1a7a4a"
                                                    : "#665d50",
                                            }}
                                        >
                                            {tab.tag}
                                        </span>
                                    </div>
                                    <span
                                        className="text-xs"
                                        style={{
                                            color: active
                                                ? "#665d50"
                                                : "#665d50",
                                        }}
                                    >
                                        {tab.description}
                                    </span>
                                </div>
                            </button>
                        );
                    })}
                </div>

                {/* Code Block */}
                <div style={{ background: "#16120e", position: "relative" }}>
                    <div
                        className="flex items-center justify-between px-4 pt-3 pb-2"
                        style={{ borderBottom: "1px solid #2a2318" }}
                    >
                        <span
                            className="text-xs font-semibold"
                            style={{
                                color: "#6b7280",
                                fontFamily: "ui-monospace, monospace",
                            }}
                        >
                            {activeTab === "iframe" ? "html" : "javascript"}
                        </span>
                        <button
                            onClick={copyToClipboard}
                            className="flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] text-xs font-semibold transition-all cursor-pointer"
                            style={{
                                background: copied ? "#1a3d2b" : "#2a2318",
                                color: copied ? "#6ee7b7" : "#9ca3af",
                                border: `1px solid ${copied ? "#1a7a4a" : "#3f3732"}`,
                            }}
                        >
                            {copied ? (
                                <>
                                    <Check size={10} strokeWidth={3} className="pop-in" />
                                    Copied
                                </>
                            ) : (
                                <>
                                    <Copy size={10} strokeWidth={2.5} />
                                    Copy
                                </>
                            )}
                        </button>
                    </div>
                    <pre
                        className="px-5 py-4 text-xs overflow-x-auto"
                        style={{
                            color: "#9ca3af",
                            fontFamily:
                                "ui-monospace, 'Cascadia Code', 'JetBrains Mono', monospace",
                            lineHeight: 1.8,
                            whiteSpace: "pre",
                            minHeight: 120,
                            margin: 0,
                        }}
                    >
                        {activeTab === "iframe" ? (
                            <HighlightedHtml code={activeSnippet} />
                        ) : (
                            <HighlightedJs code={activeSnippet} />
                        )}
                    </pre>
                </div>

                {/* Hint Footer */}
                <div
                    className="px-4 py-2.5"
                    style={{
                        borderTop: "1.5px solid #e4dfd4",
                        background: "#faf8f4",
                    }}
                >
                    <span className="text-xs" style={{ color: "#665d50" }}>
                        {activeTab === "iframe"
                            ? "Works in HTML, Notion, Webflow, etc."
                            : "Paste it before </body>. Works on any website."}
                    </span>
                </div>
            </div>
        </section>
    );
}

// ── Status Helpers ───────────────────────────────────────────────────────────

function getStatusColor(status: Service["status"]) {
    switch (status) {
        case "operational": return { bg: "#e8f5ee", text: "#1a7a4a", border: "#1a7a4a" };
        case "degraded": return { bg: "rgba(232,80,10,0.08)", text: "#b83a06", border: "#e8500a" };
        case "outage": return { bg: "#fdeae8", text: "#b71c1c", border: "#d32f2f" };
    }
}

function getStatusLabel(status: Service["status"]) {
    switch (status) {
        case "operational": return "Operational";
        case "degraded": return "Degraded";
        case "outage": return "Outage";
    }
}

// ── ServiceCard ──────────────────────────────────────────────────────────────

function ServiceCard({
    service,
    incidents,
    uptime,
    paused,
    isNew,
    onEdit,
    onDelete,
    onAddMonitoring,
}: {
    service: Service;
    incidents: Incident[];
    uptime?: ServiceUptime;
    paused: boolean;
    isNew: boolean;
    onEdit: () => void;
    onDelete: () => void;
    onAddMonitoring: () => void;
}) {
    const colors = getStatusColor(service.status);
    const healthy = service.status === "operational";
    const chart = uptime ? chartDays(uptime.days, service.created_at, incidents) : [];
    return (
        <div
            className={`px-5 py-4 rounded-[4px] ${isNew ? "row-enter" : ""}`}
            style={{
                border: `1.5px solid ${paused || healthy ? "#e4dfd4" : colors.border}`,
                background: paused ? "#faf9f5" : "white",
                opacity: paused ? 0.6 : 1,
                transition: "border-color 200ms ease-out",
            }}
        >
            <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
                <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: paused ? "#a39b8d" : colors.border, transition: "background-color 200ms ease-out" }} />
                <div className="min-w-0">
                    <span className="text-sm font-semibold break-words block" style={{ color: "#1a1714" }}>
                        {service.name}
                    </span>
                    {service.monitor_url ? (
                        <span className="text-xs mt-0.5 block" style={{ color: "#665d50" }}>
                            {service.last_checked_at ? `Checked ${timeAgo(service.last_checked_at)}` : "First check coming up"}
                            {service.last_checked_at && service.response_time_ms != null && `, ${formatMs(service.response_time_ms)}`}
                        </span>
                    ) : (
                        <span className="text-xs mt-0.5 block" style={{ color: "#665d50" }}>
                            Updated by hand.{" "}
                            <button
                                type="button"
                                onClick={onAddMonitoring}
                                className="underline underline-offset-2 cursor-pointer hover:text-[#b83a06]"
                            >
                                Turn on monitoring
                            </button>
                        </span>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
                {paused ? (
                    <span className="text-sm font-semibold mr-1" style={{ color: "#665d50" }}>Paused</span>
                ) : (
                    <span className="text-sm font-semibold mr-1" style={{ color: healthy ? "#1a1714" : colors.text }}>
                        {getStatusLabel(service.status)}
                    </span>
                )}
                <button
                    onClick={() => !paused && onEdit()}
                    disabled={paused}
                    className="inline-flex items-center justify-center w-9 h-9 pointer-coarse:w-11 pointer-coarse:h-11 rounded-[4px] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label={`Edit ${service.name}`}
                    style={{ color: "#665d50" }}
                    onMouseEnter={(e) => { if (!paused) e.currentTarget.style.color = "#1a1714"; }}
                    onMouseLeave={(e) => { if (!paused) e.currentTarget.style.color = "#665d50"; }}
                    title={paused ? "Upgrade to edit" : "Edit service"}
                >
                    <Edit2 size={14} strokeWidth={2} />
                </button>
                <button
                    onClick={onDelete}
                    className="inline-flex items-center justify-center w-9 h-9 pointer-coarse:w-11 pointer-coarse:h-11 rounded-[4px] transition-colors cursor-pointer"
                    aria-label={`Delete ${service.name}`}
                    style={{ color: "#665d50" }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = "#d32f2f")}
                    onMouseLeave={(e) => (e.currentTarget.style.color = "#665d50")}
                    title="Delete service"
                >
                    <Trash2 size={14} strokeWidth={2} />
                </button>
            </div>
            </div>
            {uptime && !paused && (
                <div className="mt-3">
                    {chart.length > 0 && <UptimeStrip days={chart} />}
                    <p className="text-xs mt-1.5" style={{ color: "#665d50" }}>
                        <strong style={{ color: "#1a1714" }}>{uptime.uptimePct}%</strong> {uptimeSpan(uptime)}
                        {uptime.avgResponseMs !== null && <>, {formatMs(uptime.avgResponseMs)} average response</>}
                    </p>
                    <ResponseTimes days={uptime.responseDays} serviceName={service.name} />
                </div>
            )}
        </div>
    );
}

// ── Main Component ───────────────────────────────────────────────────────────

export default function StatusPageClient({
    page,
    services: initialServices,
    incidents: initialIncidents,
    subscriberCount,
    plan,
    graceInfo,
    uptime,
    outages,
    hasWebhook,
    incidentService,
    incidentSlow,
}: Props) {
    const { success, error: showError } = useToast();
    const [localServices, setLocalServices] = useState<Service[]>(initialServices);
    const [localIncidents, setLocalIncidents] = useState<Incident[]>(initialIncidents);

    // Only rows added during this visit ease in.
    const [knownIds] = useState(() => new Set([...initialServices, ...initialIncidents].map((x) => x.id)));

    const [showAddModal, setShowAddModal] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    const [focusMonitorUrl, setFocusMonitorUrl] = useState(false);
    const [deletingService, setDeletingService] = useState<Service | null>(null);
    const [showCreateIncident, setShowCreateIncident] = useState(incidentService !== null);
    const [incidentTitle, setIncidentTitle] = useState(incidentService ? incidentTitleFor(incidentService, incidentSlow) : "");
    const [maintenance, setMaintenance] = useState<Maintenance[]>([]);
    const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
    const [editingMaintenance, setEditingMaintenance] = useState<Maintenance | null>(null);

    const loadMaintenance = useCallback(async () => {
        const res = await fetch(`/api/public-status/${page.slug}`);
        if (res.ok) {
            const data = await res.json();
            setMaintenance(data.maintenance ?? []);
        }
    }, [page.slug]);

    useEffect(() => {
        loadMaintenance();
    }, [loadMaintenance]);

    const serviceNames = useMemo(
        () => Object.fromEntries(localServices.map((s) => [s.id, s.name])),
        [localServices],
    );

    const overLimitServiceIds = useMemo(
        () => new Set(localServices.slice(PLAN_LIMITS[plan].services).map((s) => s.id)),
        [localServices, plan],
    );

    const atLimit = localServices.length >= (plan === "pro" ? PLAN_LIMITS.pro.services : PLAN_LIMITS.free.services);

    const activeMaintenanceCount = maintenance.filter(
        (m) => m.state === "scheduled" || m.state === "in_progress",
    ).length;
    const maintenanceLimit = PLAN_LIMITS[plan].activeMaintenance;
    const atMaintenanceLimit = maintenanceLimit != null && activeMaintenanceCount >= maintenanceLimit;

    useEffect(() => {
        const supabase = createClient();
        const channel = supabase
            .channel(`services:${page.id}`)
            .on(
                "postgres_changes",
                { event: "UPDATE", schema: "public", table: "services", filter: `status_page_id=eq.${page.id}` },
                (payload) => {
                    setLocalServices((prev) =>
                        prev.map((s) => (s.id === payload.new.id ? { ...s, ...(payload.new as Service) } : s))
                    );
                }
            )
            .on(
                "postgres_changes",
                { event: "*", schema: "public", table: "maintenance_windows", filter: `status_page_id=eq.${page.id}` },
                () => { loadMaintenance(); }
            )
            .subscribe();
        return () => { supabase.removeChannel(channel); };
    }, [page.id, loadMaintenance]);

    const activeIncidents = localIncidents.filter((i) => i.status !== "resolved");
    const resolvedIncidents = localIncidents.filter((i) => i.status === "resolved");
    const hasServiceIssues = localServices.some((s) => s.status === "outage" || s.status === "degraded");

    const affected = localServices.find((s) => s.status === "outage") ?? localServices.find((s) => s.status === "degraded");

    const downSince = outages.find((o) => !o.ended_at && localServices.some((s) => s.id === o.service_id && s.status === "outage"))?.started_at ?? null;

    // During a problem the services and incident come first, setup can wait.
    const hasProblem = hasServiceIssues || activeIncidents.length > 0;
    const setupChecklist = localServices.length > 0 && (
        <SetupChecklist
            slug={page.slug}
            hasMonitoring={localServices.some((s) => s.monitor_url)}
            hasWebhook={hasWebhook}
            onAddMonitoring={handleAddMonitoring}
        />
    );

    function handleServiceAdded(service: Service) {
        setLocalServices((prev) => [...prev, service]);
    }

    async function handleQuickAdd(url: string): Promise<string | null> {
        const res = await fetch("/api/services", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: "Website", status: "operational", status_page_id: page.id, monitor_url: url }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) return data.error ?? "Something went wrong. Please try again.";
        handleServiceAdded(data.service);
        if (data.check?.ok) success(data.check.message);
        else if (data.check) showError(data.check.message);
        return null;
    }

    // Edits an unmonitored service if there is one, otherwise adds a new one.
    function handleAddMonitoring() {
        const target = localServices.find((s) => !s.monitor_url && !overLimitServiceIds.has(s.id));
        if (target) {
            setEditingService(target);
            setFocusMonitorUrl(true);
        } else {
            setShowAddModal(true);
        }
    }

    function openIncident(title = "") {
        setIncidentTitle(title);
        setShowCreateIncident(true);
    }

    function handleServiceEdited(service: Service) {
        setLocalServices((prev) => prev.map((s) => (s.id === service.id ? service : s)));
    }

    function handleServiceDeleted(serviceId: string) {
        setLocalServices((prev) => prev.filter((s) => s.id !== serviceId));
    }

    function handleIncidentCreated(incident: Incident) {
        setLocalIncidents((prev) => [incident, ...prev]);
    }

    function handleIncidentDeleted(incidentId: string) {
        setLocalIncidents((prev) => prev.filter((i) => i.id !== incidentId));
    }

    function handleIncidentUpdated(incidentId: string, newStatus: IncidentStatus, update: IncidentUpdate) {
        setLocalIncidents((prev) =>
            prev.map((i) =>
                i.id === incidentId
                    ? { ...i, status: newStatus, incident_updates: [update, ...i.incident_updates] }
                    : i,
            ),
        );
    }

    return (
        <>
            {graceInfo.inGrace && (
                <div
                    className="flex items-start justify-between gap-4 px-5 py-4 rounded-[4px] mb-6"
                    style={{
                        background: "rgba(232,80,10,0.06)",
                        border: "1.5px solid rgba(232,80,10,0.35)",
                    }}
                >
                    <div className="flex flex-col gap-1">
                        <p
                            className="text-sm font-semibold"
                            style={{ color: "#1a1714" }}
                        >
                            Payment failed. {graceInfo.daysLeft} day
                            {graceInfo.daysLeft === 1 ? "" : "s"} left in your
                            grace period
                        </p>
                        <p className="text-xs" style={{ color: "#665d50" }}>
                            Your Pro features are still active. If payment
                            isn&apos;t resolved by{" "}
                            <span style={{ color: "#1a1714", fontWeight: 600 }}>
                                {graceInfo.endsAt?.toLocaleDateString("en-US", {
                                    month: "long",
                                    day: "numeric",
                                })}
                            </span>
                            , services over the free plan limit will be paused
                            automatically.
                        </p>
                    </div>
                    <Link
                        href="/billing"
                        className="flex-shrink-0 text-xs font-semibold rounded-[4px] px-3.5 py-2 transition-colors duration-150"
                        style={{
                            background: "#b83a06",
                            color: "white",
                            border: "1.5px solid #b83a06",
                        }}
                        onMouseEnter={(e) => {
                            (
                                e.currentTarget as HTMLAnchorElement
                            ).style.background = "#b83a06";
                            (
                                e.currentTarget as HTMLAnchorElement
                            ).style.borderColor = "#b83a06";
                        }}
                        onMouseLeave={(e) => {
                            (
                                e.currentTarget as HTMLAnchorElement
                            ).style.background = "#b83a06";
                            (
                                e.currentTarget as HTMLAnchorElement
                            ).style.borderColor = "#b83a06";
                        }}
                    >
                        Update payment
                    </Link>
                </div>
            )}

            {(localServices.length > 0 || activeIncidents.length > 0) && (
                <StatusSummary
                    slug={page.slug}
                    services={localServices}
                    activeIncidentTitle={activeIncidents[0]?.title ?? null}
                    subscriberCount={subscriberCount}
                    downSince={downSince}
                    onPostIncident={affected && activeIncidents.length === 0 ? () => openIncident(incidentTitleFor(affected.name, affected.status !== "outage")) : undefined}
                />
            )}

            {!hasProblem && setupChecklist}

            {/* ── SERVICES ── */}
            <section className="mb-10">
                <div className="flex items-center justify-between gap-4 mb-4">
                    <div>
                        <h2
                            className="text-xl font-black"
                            style={{
                                fontFamily: "var(--font-head)",
                                color: "#1a1714",
                                letterSpacing: "-0.03em",
                            }}
                        >
                            Services
                        </h2>
                        <p
                            className="text-sm font-medium"
                            style={{ color: "#665d50" }}
                        >
                            {localServices.length === 0 && "None yet. Add your first one."}
                        </p>
                    </div>

                    <button
                        onClick={() => !atLimit && setShowAddModal(true)}
                        disabled={atLimit}
                        className="btn btn-secondary flex-shrink-0"
                    >
                        <Plus size={15} strokeWidth={2.5} aria-hidden="true" />
                        Add service
                    </button>
                </div>

                {localServices.length === 0 ? (
                    <UrlQuickStart
                        title="Put something on your page"
                        description="Paste an address and Statsy checks it every few minutes. Visitors see the live status, and you get an email if it goes down."
                        buttonLabel="Start monitoring"
                        onSubmit={handleQuickAdd}
                        secondaryLabel="No address? Add a service you update by hand"
                        onSecondary={() => setShowAddModal(true)}
                    />
                ) : (
                    <div className="flex flex-col gap-3">
                        {localServices.map((service) => (
                            <ServiceCard
                                key={service.id}
                                service={service}
                                incidents={initialIncidents}
                                uptime={uptime[service.id]}
                                paused={overLimitServiceIds.has(service.id)}
                                isNew={!knownIds.has(service.id)}
                                onEdit={() => setEditingService(service)}
                                onDelete={() => setDeletingService(service)}
                                onAddMonitoring={() => { setEditingService(service); setFocusMonitorUrl(true); }}
                            />
                        ))}
                    </div>
                )}

                {plan === "free" && localServices.length > 3 && (
                    <div
                        className="flex items-center justify-between px-4 py-3 rounded-[4px] mt-3"
                        style={{
                            background: "rgba(211,47,47,0.05)",
                            border: "1.5px solid rgba(211,47,47,0.25)",
                        }}
                    >
                        <p className="text-xs" style={{ color: "#665d50" }}>
                            <span style={{ color: "#b71c1c", fontWeight: 600 }}>
                                Over plan limit.
                            </span>{" "}
                            You have {localServices.length} services but free plan
                            allows {PLAN_LIMITS.free.services}. Existing services still work, delete down
                            to {PLAN_LIMITS.free.services} or{" "}
                            <Link
                                href="/billing"
                                style={{
                                    color: "#b83a06",
                                    textDecoration: "underline",
                                }}
                            >
                                upgrade to Pro
                            </Link>{" "}
                            for up to {PLAN_LIMITS.pro.services}.
                        </p>
                    </div>
                )}

                {atLimit && plan === "free" && localServices.length <= PLAN_LIMITS.free.services && (
                    <p className="text-xs mt-3" style={{ color: "#665d50" }}>
                        Free plan limit reached ({PLAN_LIMITS.free.services} services).{" "}
                        <Link
                            href="/billing"
                            style={{
                                color: "#b83a06",
                                textDecoration: "underline",
                            }}
                        >
                            Upgrade to Pro
                        </Link>{" "}
                        for up to 10 services.
                    </p>
                )}


                {plan === "free" && localServices.some((s) => s.monitor_url) && (
                    <p className="text-sm mt-3" style={{ color: "#665d50" }}>
                        Checked every 5 minutes.{" "}
                        <Link href="/billing" className="underline underline-offset-2 hover:text-[#1a1714]">
                            Pro checks every minute
                        </Link>
                    </p>
                )}
            </section>

            {/* ── ACTIVE INCIDENTS ── */}
            <section className="mb-10">
                <div className="flex items-center justify-between gap-4 mb-4">
                    <div>
                        <h2
                            className="text-xl font-black"
                            style={{
                                fontFamily: "var(--font-head)",
                                color: "#1a1714",
                                letterSpacing: "-0.03em",
                            }}
                        >
                            Incidents
                        </h2>
                        <p
                            className="text-sm font-medium"
                            style={{ color: "#665d50" }}
                        >
                            {activeIncidents.length === 0
                                && !hasServiceIssues && "None open."}
                        </p>
                    </div>
                    <button
                        onClick={() => openIncident()}
                        className="btn btn-secondary flex-shrink-0"
                    >
                        <Plus size={15} strokeWidth={2.5} aria-hidden="true" />
                        Post incident
                    </button>
                </div>

                {activeIncidents.length > 0 && (
                    <div className="flex flex-col gap-6">
                        {activeIncidents.map((incident) => (
                            <IncidentCard
                                key={incident.id}
                                isNew={!knownIds.has(incident.id)}
                                incident={incident}
                                isOwner={true}
                                onDeleted={handleIncidentDeleted}
                                onUpdated={handleIncidentUpdated}
                            />
                        ))}
                    </div>
                )}
            </section>

            {hasProblem && setupChecklist}

            {/* ── RESOLVED INCIDENTS ── */}
            {resolvedIncidents.length > 0 && (
                <section className="mb-10">
                    <h2
                        className="text-xl font-black mb-6"
                        style={{
                            fontFamily: "var(--font-head)",
                            color: "#1a1714",
                            letterSpacing: "-0.03em",
                        }}
                    >
                        Resolved incidents
                    </h2>
                    <div className="flex flex-col gap-6">
                        {resolvedIncidents.map((incident) => (
                            <IncidentCard
                                key={incident.id}
                                incident={incident}
                                isOwner={true}
                                onDeleted={handleIncidentDeleted}
                                onUpdated={handleIncidentUpdated}
                            />
                        ))}
                    </div>
                </section>
            )}

            <OutageLog outages={outages} serviceNames={serviceNames} />

            {/* ── MAINTENANCE ── */}
            <section className="mb-10">
                <div className="flex items-center justify-between gap-4 mb-4">
                    <div>
                        <h2
                            className="text-xl font-black"
                            style={{
                                fontFamily: "var(--font-head)",
                                color: "#1a1714",
                                letterSpacing: "-0.03em",
                            }}
                        >
                            Maintenance
                        </h2>
                        <p className="text-sm font-medium" style={{ color: "#665d50" }}>
                            {maintenance.length === 0 && "None planned."}
                        </p>
                    </div>
                    {!atMaintenanceLimit && (
                        <button
                            onClick={() => setShowMaintenanceModal(true)}
                            className="btn btn-secondary flex-shrink-0"
                        >
                            <Plus size={15} strokeWidth={2.5} aria-hidden="true" />
                            Schedule
                        </button>
                    )}
                </div>

                {atMaintenanceLimit && (
                    <div
                        className="flex items-center justify-between gap-4 px-4 py-3 rounded-[4px] mb-4"
                        style={{
                            background: "#fdf9f5",
                            border: "1.5px solid #e4dfd4",
                        }}
                    >
                        <div className="flex items-center gap-3">
                            <Zap size={14} style={{ color: "#b83a06", flexShrink: 0 }} />
                            <div>
                                <p className="text-xs font-semibold" style={{ color: "#1a1714" }}>
                                    1 active maintenance window on free plan
                                </p>
                                <p className="text-xs" style={{ color: "#665d50" }}>
                                    Upgrade to Pro to schedule unlimited maintenance windows.
                                </p>
                            </div>
                        </div>
                        <Link
                            href="/billing"
                            className="flex-shrink-0 text-xs font-semibold rounded-[4px] px-3 py-1.5 transition-colors"
                            style={{ background: "#1a1714", color: "#f5f2eb", border: "1.5px solid #1a1714" }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = "#b83a06";
                                e.currentTarget.style.borderColor = "#b83a06";
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = "#1a1714";
                                e.currentTarget.style.borderColor = "#1a1714";
                            }}
                        >
                            Upgrade
                        </Link>
                    </div>
                )}

                {maintenance.length > 0 && (
                    <div className="flex flex-col gap-6">
                        {maintenance.map((m) => (
                            <MaintenanceCard
                                key={m.id}
                                maintenance={m}
                                serviceNames={serviceNames}
                                onUpdated={(updated) =>
                                    setMaintenance((prev) =>
                                        prev.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)),
                                    )
                                }
                                onDeleted={(id) =>
                                    setMaintenance((prev) => prev.filter((x) => x.id !== id))
                                }
                                onEdit={(window) => setEditingMaintenance(window)}
                            />
                        ))}
                    </div>
                )}
            </section>

            {/* ── EMBED BADGE (Pro only) ── */}
            {plan === "pro" ? (
                <EmbedBadgeSection slug={page.slug} services={localServices} />
            ) : (
                <section className="mb-10">
                    <div
                        className="flex items-center justify-between px-6 py-5 rounded-[4px]"
                        style={{
                            border: "1.5px solid #e4dfd4",
                            background: "white",
                            opacity: 0.7,
                        }}
                    >
                        <div className="flex items-center gap-3">
                            <Code2 size={18} style={{ color: "#665d50" }} />
                            <div>
                                <p
                                    className="text-sm font-semibold"
                                    style={{ color: "#1a1714" }}
                                >
                                    Status badge for your site
                                </p>
                                <p
                                    className="text-xs mt-0.5"
                                    style={{ color: "#665d50" }}
                                >
                                    Add a live badge to your website.{" "}
                                    <Link
                                        href="/billing"
                                        style={{
                                            color: "#b83a06",
                                            textDecoration: "underline",
                                        }}
                                    >
                                        Upgrade to Pro
                                    </Link>{" "}
                                    to unlock.
                                </p>
                            </div>
                        </div>
                        <span
                            className="text-xs font-bold px-2.5 py-1 rounded-[2px]"
                            style={{
                                background: "#f5f2eb",
                                color: "#665d50",
                                border: "1.5px solid #e4dfd4",
                            }}
                        >
                            Pro
                        </span>
                    </div>
                </section>
            )}

            {/* Modals */}
            {showAddModal && (
                <AddServiceModal
                    pageId={page.id}
                    plan={plan}
                    onClose={() => setShowAddModal(false)}
                    onSuccess={handleServiceAdded}
                />
            )}
            {editingService && (
                <EditServiceModal
                    service={editingService}
                    plan={plan}
                    onClose={() => { setEditingService(null); setFocusMonitorUrl(false); }}
                    onSuccess={handleServiceEdited}
                    focusMonitorUrl={focusMonitorUrl}
                />
            )}
            {deletingService && (
                <DeleteServiceConfirm
                    service={deletingService}
                    onClose={() => setDeletingService(null)}
                    onSuccess={handleServiceDeleted}
                />
            )}
            {showCreateIncident && (
                <CreateIncidentModal
                    pageId={page.id}
                    initialTitle={incidentTitle}
                    onClose={() => {
                        setShowCreateIncident(false);
                        // Drop ?incident= so a refresh doesn't reopen this.
                        if (incidentService) window.history.replaceState(null, "", window.location.pathname);
                    }}
                    onSuccess={handleIncidentCreated}
                />
            )}
            {(showMaintenanceModal || editingMaintenance) && (
                <ScheduleMaintenanceModal
                    statusPageId={page.id}
                    services={localServices}
                    existing={editingMaintenance}
                    onClose={() => {
                        setShowMaintenanceModal(false);
                        setEditingMaintenance(null);
                    }}
                    onSuccess={(saved) => {
                        if (editingMaintenance) {
                            setMaintenance((prev) =>
                                prev.map((x) => (x.id === saved.id ? { ...x, ...saved } : x)),
                            );
                            setEditingMaintenance(null);
                        } else {
                            setMaintenance((prev) => [saved, ...prev]);
                            setShowMaintenanceModal(false);
                        }
                    }}
                />
            )}
        </>
    );
}
