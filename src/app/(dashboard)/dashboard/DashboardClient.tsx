"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ExternalLink, Plus, Lock, Trash2 } from "lucide-react";
import UrlQuickStart from "@/components/onboarding/UrlQuickStart";
import CreatePageModal from "../../../components/dashboard/CreatePageModal";
import DeletePageModal from "../../../components/dashboard/DeletePageModal";
import { useToast } from "@/lib/use-toast";
import type { GraceInfo } from "@/lib/plan-shared";
import { PLAN_LIMITS } from "@/lib/plan-shared";

type PageStatus = "operational" | "degraded" | "outage" | "empty";

type StatusPage = {
    id: string;
    name: string;
    slug: string;
    created_at: string;
    overallStatus: PageStatus;
};

type Props = {
    pages: StatusPage[];
    plan: string;
    overLimitPageIds: Set<string>;
    graceInfo: GraceInfo;
};

const STATUS_CONFIG: Record<PageStatus, { label: string; color: string; bg: string; border: string }> = {
    operational: { label: "Operational", color: "#16a34a", bg: "rgba(22,163,74,0.08)", border: "rgba(22,163,74,0.2)" },
    degraded: { label: "Degraded", color: "#d97706", bg: "rgba(217,119,6,0.08)", border: "rgba(217,119,6,0.2)" },
    outage: { label: "Outage", color: "#dc2626", bg: "rgba(220,38,38,0.08)", border: "rgba(220,38,38,0.2)" },
    empty: { label: "Needs setup", color: "#6b6358", bg: "#f5f2eb", border: "#e4dfd4" },
};

export default function DashboardClient({ pages: initialPages, plan, overLimitPageIds, graceInfo }: Props) {
    const [localPages, setLocalPages] = useState<StatusPage[]>(initialPages);
    const [showModal, setShowModal] = useState(false);
    const [deletingPage, setDeletingPage] = useState<StatusPage | null>(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const router = useRouter();
    const { error: showError, success } = useToast();

    const atLimit = localPages.length >= (PLAN_LIMITS[plan as keyof typeof PLAN_LIMITS]?.pages ?? 1);

    function handlePageCreated(page: { id: string; name: string; slug: string; created_at: string }) {
        setLocalPages((prev) => [...prev, { ...page, overallStatus: "empty" }]);
        setShowModal(false);
    }

    async function handleQuickStart(url: string): Promise<string | null> {
        const res = await fetch("/api/onboarding", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) return data.error ?? "Something went wrong. Please try again.";
        if (data.check?.ok) success(`Your page is live. ${data.check.message}`);
        else if (data.check) showError(data.check.message);
        router.push(`/dashboard/${data.slug}`);
        return null;
    }

    async function handleDeletePage(): Promise<void> {
        if (!deletingPage) return;
        setDeleteLoading(true);
        try {
            const res = await fetch(`/api/status-page/${deletingPage.id}`, { method: "DELETE" });
            if (!res.ok) {
                const body = await res.json().catch(() => ({}));
                showError(body.error ?? "Failed to delete page.");
                setDeletingPage(null);
                return;
            }
            setLocalPages((prev) => prev.filter((p) => p.id !== deletingPage.id));
            setDeletingPage(null);
            success("Status page deleted.");
            router.refresh();
        } catch {
            showError("Network error. Please try again.");
            setDeletingPage(null);
        } finally {
            setDeleteLoading(false);
        }
    }

    return (
        <>
            {graceInfo.inGrace && (
                <div
                    className="flex items-start justify-between gap-4 px-5 py-4 rounded-[4px] mb-5"
                    style={{
                        background: "rgba(232,80,10,0.06)",
                        border: "1.5px solid rgba(232,80,10,0.35)",
                    }}
                >
                    <div className="flex flex-col gap-1">
                        <p className="text-sm font-semibold" style={{ color: "#1a1714" }}>
                            ⚠ Payment failed - {graceInfo.daysLeft} day{graceInfo.daysLeft === 1 ? "" : "s"} left in your grace period
                        </p>
                        <p className="text-xs" style={{ color: "#8a8070" }}>
                            Your Pro features are still active. If payment isn&apos;t resolved by{" "}
                            <span style={{ color: "#1a1714", fontWeight: 600 }}>
                                {graceInfo.endsAt?.toLocaleDateString("en-US", { month: "long", day: "numeric" })}
                            </span>
                            , pages and services over the free plan limit will be paused automatically.
                        </p>
                    </div>
                    <Link
                        href="/billing"
                        className="flex-shrink-0 text-xs font-semibold rounded-[4px] px-3.5 py-2 transition-colors duration-150"
                        style={{ background: "#e8500a", color: "white", border: "1.5px solid #e8500a" }}
                        onMouseEnter={(e) => {
                            (e.currentTarget as HTMLAnchorElement).style.background = "#c94008";
                            (e.currentTarget as HTMLAnchorElement).style.borderColor = "#c94008";
                        }}
                        onMouseLeave={(e) => {
                            (e.currentTarget as HTMLAnchorElement).style.background = "#e8500a";
                            (e.currentTarget as HTMLAnchorElement).style.borderColor = "#e8500a";
                        }}
                    >
                        Update payment &rarr;
                    </Link>
                </div>
            )}

            {localPages.length === 0 ? (
                <UrlQuickStart
                    title="What should we watch?"
                    description="Paste your website's address. Statsy creates your status page, checks the site every few minutes, and emails you if it goes down."
                    buttonLabel="Create my status page"
                    onSubmit={handleQuickStart}
                    secondaryLabel="No website? Set up a page by hand"
                    onSecondary={() => setShowModal(true)}
                    showPreview
                />
            ) : (
                <div className="flex flex-col gap-3">
                    {/* Header row */}
                    <div className="flex items-center justify-between mb-1 px-1">
                        <p className="text-xs uppercase tracking-wider font-semibold" style={{ color: "#8a8070" }}>
                            {localPages.length} / {PLAN_LIMITS[plan as keyof typeof PLAN_LIMITS]?.pages ?? 1}{" "}
                            {localPages.length === 1 ? "page" : "pages"} used
                        </p>
                        <button
                            onClick={() => !atLimit && setShowModal(true)}
                            disabled={atLimit}
                            className="flex items-center gap-2 rounded-[4px] px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8500a]"
                            style={{
                                background: atLimit ? "#e4dfd4" : "#1a1714",
                                color: atLimit ? "#8a8070" : "#f5f2eb",
                                border: `1.5px solid ${atLimit ? "#e4dfd4" : "#1a1714"}`,
                            }}
                            onMouseEnter={(e) => {
                                if (!atLimit) {
                                    e.currentTarget.style.background = "#e8500a";
                                    e.currentTarget.style.borderColor = "#e8500a";
                                }
                            }}
                            onMouseLeave={(e) => {
                                if (!atLimit) {
                                    e.currentTarget.style.background = "#1a1714";
                                    e.currentTarget.style.borderColor = "#1a1714";
                                }
                            }}
                            title={atLimit ? "Upgrade to Pro to create more pages" : ""}
                        >
                            {atLimit ? <Lock size={11} /> : <Plus size={13} />}
                            New page
                        </button>
                    </div>

                    {/* Page cards */}
                    {localPages.map((page) => {
                        const paused = overLimitPageIds.has(page.id);
                        return (
                            <div
                                key={page.id}
                                onClick={() => !paused && router.push(`/dashboard/${page.slug}`)}
                                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 sm:px-6 py-4 sm:py-5 rounded-[4px]"
                                style={{
                                    background: paused ? "#faf9f5" : "white",
                                    border: "1.5px solid #e4dfd4",
                                    transition: "border-color 0.15s, background 0.15s",
                                    cursor: paused ? "default" : "pointer",
                                    opacity: paused ? 0.6 : 1,
                                }}
                                onMouseEnter={(e) => {
                                    if (!paused) {
                                        e.currentTarget.style.borderColor = "#1a1714";
                                        e.currentTarget.style.background = "#faf9f5";
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    if (!paused) {
                                        e.currentTarget.style.borderColor = "#e4dfd4";
                                        e.currentTarget.style.background = "white";
                                    }
                                }}
                            >
                                <div className="flex items-center gap-4 min-w-0">
                                    <div
                                        className="w-9 h-9 rounded-[4px] flex items-center justify-center flex-shrink-0 text-sm font-bold"
                                        style={{
                                            background: "#1a1714",
                                            color: "#f5f2eb",
                                            fontFamily: "var(--font-head)",
                                            letterSpacing: "-0.02em",
                                        }}
                                    >
                                        {page.name[0].toUpperCase()}
                                    </div>
                                    <div className="min-w-0">
                                        {(() => {
                                            const s = STATUS_CONFIG[page.overallStatus];
                                            return (
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <p
                                                        className="truncate"
                                                        style={{
                                                            fontFamily: "var(--font-head)",
                                                            fontWeight: 800,
                                                            fontSize: "1rem",
                                                            letterSpacing: "-0.02em",
                                                            color: "#1a1714",
                                                        }}
                                                    >
                                                        {page.name}
                                                    </p>
                                                    {paused ? (
                                                        <span
                                                            className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-[3px] flex-shrink-0"
                                                            style={{
                                                                background: "rgba(211,47,47,0.08)",
                                                                color: "#d32f2f",
                                                                border: "1px solid rgba(211,47,47,0.3)",
                                                            }}
                                                        >
                                                            Paused
                                                        </span>
                                                    ) : (
                                                        <span
                                                            className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-[3px] flex-shrink-0"
                                                            style={{
                                                                background: s.bg,
                                                                color: s.color,
                                                                border: `1px solid ${s.border}`,
                                                            }}
                                                        >
                                                            <span
                                                                className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                                                                style={{ background: s.color }}
                                                            />
                                                            {s.label}
                                                        </span>
                                                    )}
                                                </div>
                                            );
                                        })()}
                                        <p className="text-xs mt-0.5 truncate" style={{ color: "#8a8070" }}>
                                            {page.slug}.statsy.page
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 sm:flex-shrink-0 pl-[52px] sm:pl-0">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); setDeletingPage(page); }}
                                        className="flex items-center justify-center w-8 h-8 rounded-[4px] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d32f2f]"
                                        style={{ color: "#8a8070", border: "1.5px solid #e4dfd4", background: "transparent" }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.color = "#d32f2f";
                                            e.currentTarget.style.borderColor = "#d32f2f";
                                            e.currentTarget.style.background = "#fdeae8";
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.color = "#8a8070";
                                            e.currentTarget.style.borderColor = "#e4dfd4";
                                            e.currentTarget.style.background = "transparent";
                                        }}
                                        title="Delete page"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                    <Link
                                        href={`https://${page.slug}.statsy.page`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-1.5 text-xs font-medium transition-colors duration-150 px-3 py-2 rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8500a]"
                                        style={{ color: "#8a8070", border: "1.5px solid #e4dfd4", background: "transparent" }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.color = "#1a1714";
                                            e.currentTarget.style.borderColor = "#1a1714";
                                            e.currentTarget.style.background = "#f5f2eb";
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.color = "#8a8070";
                                            e.currentTarget.style.borderColor = "#e4dfd4";
                                            e.currentTarget.style.background = "transparent";
                                        }}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <ExternalLink size={13} />
                                        <span className="hidden sm:inline">Public page</span>
                                    </Link>
                                    <Link
                                        href={paused ? "/dashboard" : `/dashboard/${page.slug}`}
                                        onClick={(e) => { if (paused) e.preventDefault(); e.stopPropagation(); }}
                                        className="flex items-center gap-1.5 rounded-[4px] px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8500a]"
                                        style={{
                                            border: `1.5px solid ${paused ? "#e4dfd4" : "#1a1714"}`,
                                            color: paused ? "#8a8070" : "#1a1714",
                                            background: "white",
                                            cursor: paused ? "not-allowed" : undefined,
                                        }}
                                        onMouseEnter={(e) => {
                                            if (paused) return;
                                            e.currentTarget.style.background = "#1a1714";
                                            e.currentTarget.style.color = "#f5f2eb";
                                        }}
                                        onMouseLeave={(e) => {
                                            if (paused) return;
                                            e.currentTarget.style.background = "white";
                                            e.currentTarget.style.color = "#1a1714";
                                        }}
                                    >
                                        Manage
                                    </Link>
                                </div>
                            </div>
                        );
                    })}

                </div>
            )}

            {showModal && (
                <CreatePageModal
                    onClose={() => setShowModal(false)}
                    onSuccess={handlePageCreated}
                />
            )}

            {deletingPage && (
                <DeletePageModal
                    page={deletingPage}
                    onClose={() => setDeletingPage(null)}
                    onConfirm={handleDeletePage}
                    isLoading={deleteLoading}
                />
            )}
        </>
    );
}
