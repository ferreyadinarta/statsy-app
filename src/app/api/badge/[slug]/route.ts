import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createTimeoutFetch, isTransientDbError, PUBLIC_DB_LIMITS } from "@/lib/supabase/resilience";
import { getOverallStatus, OVERALL_LABEL, toBadgeStatus } from "@/lib/overall-status";

// Use service role so this works without a session (public endpoint)
function getServiceClient() {
    return createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        { global: { fetch: createTimeoutFetch(PUBLIC_DB_LIMITS) } },
    );
}

// Unknown is not "operational", so return an error and don't let it be cached.
function unavailable() {
    return NextResponse.json(
        { error: "Status temporarily unavailable" },
        {
            status: 503,
            headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" },
        },
    );
}

export async function GET(
    _req: NextRequest,
    { params }: { params: Promise<{ slug: string }> },
) {
    const { slug } = await params;

    const supabase = getServiceClient();

    const { data: page, error: pageError } = await supabase
        .from("status_pages")
        .select("id, name, slug")
        .eq("slug", slug)
        .single();

    if (isTransientDbError(pageError)) return unavailable();
    if (pageError || !page) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const [{ data: services, error: servicesError }, { data: openIncidents, error: incidentsError }] = await Promise.all([
        supabase.from("services").select("status").eq("status_page_id", page.id),
        supabase.from("incidents").select("id").eq("status_page_id", page.id).neq("status", "resolved").limit(1),
    ]);
    if (isTransientDbError(servicesError) || isTransientDbError(incidentsError)) return unavailable();

    const overall = getOverallStatus(services ?? [], (openIncidents ?? []).length > 0);

    const response = NextResponse.json({
        slug: page.slug,
        name: page.name,
        status: toBadgeStatus(overall),
        label: OVERALL_LABEL[overall],
    });

    // CORS — allow any origin to fetch this (badge lives on external sites)
    response.headers.set("Access-Control-Allow-Origin", "*");
    response.headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
    // Cache for 60 seconds at the edge — fast but near-live
    response.headers.set(
        "Cache-Control",
        "public, s-maxage=60, stale-while-revalidate=30",
    );

    return response;
}

// Handle OPTIONS preflight
export async function OPTIONS() {
    return new NextResponse(null, {
        status: 204,
        headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, OPTIONS",
        },
    });
}
