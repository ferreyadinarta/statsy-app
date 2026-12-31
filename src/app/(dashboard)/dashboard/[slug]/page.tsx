import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import LogoutButton from "@/components/dashboard/LogoutButton";
import StatusPageClient from "./StatusPageClient";
import { getUserPlanAndGrace } from "@/lib/plan";
import { getUserFromHeaders } from "@/lib/auth";
import { getUptime } from "@/lib/uptime-server";
import { getRecentOutages } from "@/lib/outages-server";
import { getWebhookKind } from "@/lib/webhook-server";

type PageProps = {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ incident?: string | string[] ; state?: string | string[] }>;
};

export default async function StatusPageManagePage({ params, searchParams }: PageProps) {
    const { slug } = await params;
    // Outage emails link here with ?incident=<service name>.
    const { incident: incidentParam, state: incidentState } = await searchParams;
    const incidentService = typeof incidentParam === "string" ? incidentParam.slice(0, 100) : null;
    const user = await getUserFromHeaders();
    if (!user) redirect("/login");

    const supabase = await createClient();

    const [{ data: page, error: pageError }, { plan, graceInfo }] = await Promise.all([
        supabase
            .from("status_pages")
            .select("*")
            .eq("slug", slug)
            .eq("user_id", user.id)
            .single(),
        getUserPlanAndGrace(user.id),
    ]);

    if (pageError || !page) notFound();

    const daysToShow = plan === "pro" ? 90 : 7;
    const dateThreshold = new Date();
    dateThreshold.setDate(dateThreshold.getDate() - daysToShow);

    const [
        { data: services },
        { data: incidents },
        { count: subscriberCount },
    ] = await Promise.all([
        supabase
            .from("services")
            .select("*")
            .eq("status_page_id", page.id)
            .order("created_at", { ascending: true }),
        supabase
            .from("incidents")
            .select(`*, incident_updates(id, message, status, created_at)`)
            .eq("status_page_id", page.id)
            // Open incidents always show, so they can be resolved.
            .or(`created_at.gte.${dateThreshold.toISOString()},status.neq.resolved`)
            .order("created_at", { ascending: false }),
        supabase
            .from("subscribers")
            .select("*", { count: "exact", head: true })
            .eq("status_page_id", page.id),
    ]);

    const [uptime, webhookKind, outages] = await Promise.all([
        getUptime((services ?? []).map((s) => s.id), daysToShow, true),
        getWebhookKind(page.id),
        getRecentOutages(page.id, daysToShow),
    ]);

    return (
        <div className="min-h-screen bg-[#f5f2eb]">
            <header
                className="sticky top-0 z-50 flex items-center justify-between px-4 sm:px-8 py-4"
                style={{
                    borderBottom: "1.5px solid #1a1714",
                    background: "rgba(245,242,235,0.95)",
                    backdropFilter: "blur(10px)",
                }}
            >
                <Link
                    href="/dashboard"
                    className="flex items-center gap-2 no-underline"
                >
                    <span
                        className="w-[9px] h-[9px] rounded-full bg-[#e8500a] flex-shrink-0"
                        style={{ animation: "blink 2.4s ease-in-out infinite" }}
                    />
                    <span
                        style={{
                            fontFamily: "var(--font-head)",
                            fontWeight: 900,
                            fontSize: "1.2rem",
                            letterSpacing: "-0.04em",
                            color: "#1a1714",
                        }}
                    >
                        Statsy
                    </span>
                    <span
                        className="text-xs font-bold px-1.5 py-0.5 rounded-[3px]"
                        style={{
                            background: "rgba(232,80,10,0.1)",
                            border: "1px solid rgba(232,80,10,0.25)",
                            color: "#b83a06",
                        }}
                    >
                        Beta
                    </span>
                </Link>

                <div
                    className="flex items-center gap-1"
                    style={{
                        borderLeft: "1px solid #e4dfd4",
                        paddingLeft: "20px",
                    }}
                >
                    <div className="flex items-center gap-3 mr-3">
                        <div
                            className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                            style={{ background: "#1a1714", color: "#f5f2eb" }}
                        >
                            {user.email?.[0]?.toUpperCase() ?? "?"}
                        </div>
                        <span
                            className="text-sm hidden sm:block"
                            style={{ color: "#3d3830" }}
                        >
                            {user.email}
                        </span>
                    </div>
                    <LogoutButton />
                </div>
            </header>

            <main className="max-w-5xl mx-auto px-4 sm:px-8 pt-8 pb-14">
                <div
                    className="mb-6"
                >
                    {/* Breadcrumb */}
                    <div className="flex items-center gap-2 mb-4">
                        <Link
                            href="/dashboard"
                            className="inline-flex items-center gap-1 no-underline text-[#665d50] hover:text-[#b83a06] transition-colors"
                        >
                            <ChevronLeft size={12} strokeWidth={2.5} />
                            <span className="text-xs font-semibold">
                                Dashboard
                            </span>
                        </Link>
                        <span style={{ color: "#665d50", fontSize: "12px" }}>
                            /
                        </span>
                        <span
                            className="text-xs font-semibold"
                            style={{ color: "#b83a06" }}
                        >
                            Status page
                        </span>
                    </div>

                    <div className="flex items-end justify-between gap-4">
                    <h1
                        style={{
                            fontFamily: "var(--font-head)",
                            fontWeight: 900,
                            fontSize: "clamp(1.5rem, 5vw, 2.2rem)",
                            letterSpacing: "-0.04em",
                            lineHeight: "1",
                            color: "#1a1714",
                        }}
                    >
                        {page.name}
                    </h1>
                    <Link
                        href={`/dashboard/${page.slug}/settings`}
                        className="flex-shrink-0 text-sm font-semibold underline underline-offset-4 text-[#665d50] hover:text-[#1a1714]"
                    >
                        Settings
                    </Link>
                    </div>
                </div>

                <StatusPageClient
                    page={page}
                    services={services ?? []}
                    incidents={incidents ?? []}
                    subscriberCount={subscriberCount ?? 0}
                    plan={plan}
                    graceInfo={graceInfo}
                    uptime={uptime}
                    outages={outages}
                    hasWebhook={webhookKind !== null}
                    incidentService={incidentService}
                    incidentSlow={incidentState === "slow"}
                />
            </main>

            <style>{`@keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }`}</style>
        </div>
    );
}
