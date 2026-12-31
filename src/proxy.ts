import { createServerClient } from "@supabase/ssr";
import { createClient, type User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createTimeoutFetch, isTransientDbError } from "@/lib/supabase/resilience";

function getServiceClient() {
    return createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        { global: { fetch: createTimeoutFetch({ requestMs: 8_000, totalMs: 8_000 }) } },
    );
}

// Paths only vulnerability scanners ask for (/.env, /wp-login.php). Slugs can't
// contain dots, so this never matches a status page. /.well-known is allowed.
const SCANNER_PATH =
    /^\/\.(?!well-known(?:\/|$))|\.(?:php\d?|phtml|aspx?|jsp|cgi|env|sql|bak)(?:\/|$)/i;

function isStatsyHost(host: string): boolean {
    return (
        host === "statsy-app.vercel.app" ||
        host.endsWith(".statsy.page") ||
        host === "statsy.page" ||
        host.startsWith("localhost") ||
        host.startsWith("127.0.0.1")
    );
}

const CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
};

const PUBLIC_API_ROUTES = ["/api/subscribe", "/api/public-status/"];

// First path segments that belong to the app, never to a status page.
const APP_PATHS = new Set(["api", "dashboard", "billing", "callback", "badge", "blog", "tools", "landing", "pay", "_next"]);

// Static landing pages bundled in public/landing/, served at clean root URLs.
const LANDING_PAGES: Record<string, string> = {
    "/terms": "/landing/terms.html",
    "/demo": "/landing/demo.html",
    "/demo.html": "/landing/demo.html",
};

export async function proxy(request: NextRequest) {
    const host = request.headers.get("host") ?? "";
    const { pathname } = request.nextUrl;

    // Only this proxy may say who the user is, on every host and every path.
    const requestHeaders = new Headers(request.headers);
    requestHeaders.delete("x-user-id");
    requestHeaders.delete("x-user-email");
    const forward = { request: { headers: requestHeaders } };

    // Answer scanners here, before any database lookup or page render.
    if (SCANNER_PATH.test(pathname)) {
        return new NextResponse("Not found", { status: 404 });
    }

    // ── CORS for public API routes ────────────────────────────────────────────
    const isPublicApi = PUBLIC_API_ROUTES.some((r) => pathname.startsWith(r));
    if (isPublicApi) {
        if (request.method === "OPTIONS") {
            return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
        }
        const res = NextResponse.next(forward);
        Object.entries(CORS_HEADERS).forEach(([k, v]) => res.headers.set(k, v));
        return res;
    }

    // ── Wildcard subdomain routing ────────────────────────────────────────────
    if (host.endsWith(".statsy.page") && host !== "www.statsy.page") {
        const slug = host.replace(".statsy.page", "");
        // "api.statsy.page/x" would otherwise reach the route at /api/x.
        if (APP_PATHS.has(slug)) return new NextResponse("Not found", { status: 404 });
        const url = request.nextUrl.clone();
        url.pathname = `/${slug}${pathname === "/" ? "" : pathname}`;
        return NextResponse.rewrite(url, forward);
    }

    // ── Custom domain routing ─────────────────────────────────────────────────
    if (!isStatsyHost(host)) {
        const supabase = getServiceClient();
        const { data: page, error } = await supabase
            .from("status_pages")
            .select("slug")
            .eq("custom_domain", host)
            .single();

        if (isTransientDbError(error)) {
            return new NextResponse("Temporarily unavailable", {
                status: 503,
                headers: { "Retry-After": "60", "Cache-Control": "no-store" },
            });
        }

        if (page?.slug) {
            const url = request.nextUrl.clone();
            url.pathname = `/${page.slug}${pathname === "/feed.xml" ? pathname : ""}`;
            return NextResponse.rewrite(url, forward);
        }

        return new NextResponse("Not found", { status: 404 });
    }

    // Paddle's payment links point at the root; the checkout opens on /pay.
    if (pathname === "/" && request.nextUrl.searchParams.has("_ptxn")) {
        const url = request.nextUrl.clone();
        url.pathname = "/pay";
        return NextResponse.redirect(url);
    }

    // ── Landing subpages ──────────────────────────────────────────────────────
    const landingPage = LANDING_PAGES[pathname];
    if (landingPage) {
        return NextResponse.rewrite(new URL(landingPage, request.url));
    }

    // ── Normal Statsy routing — auth check + header injection ─────────────────
    // Anonymous visitors and bots have no session to validate, so skip building
    // a Supabase client for them. Chunked cookies (.0, .1, ...) also match.
    const hasAuthCookie = request.cookies
        .getAll()
        .some(({ name }) => name.startsWith("sb-") && name.includes("-auth-token"));

    const setCookies: Array<{ name: string; value: string; options: Record<string, unknown> }> = [];

    let user: User | null = null;
    if (hasAuthCookie) {
        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll() {
                        return request.cookies.getAll();
                    },
                    setAll(cookiesToSet) {
                        setCookies.push(...(cookiesToSet as typeof setCookies));
                    },
                },
            },
        );

        // Single auth network call per request
        const { data } = await supabase.auth.getUser();
        user = data.user;
    }

    if (user) {
        requestHeaders.set("x-user-id", user.id);
        requestHeaders.set("x-user-email", user.email ?? "");
    }

    // Auth redirects
    if (!user && (pathname.startsWith("/dashboard") || pathname.startsWith("/billing"))) {
        const url = request.nextUrl.clone();
        // Come back here after logging in, e.g. from an outage email.
        const next = pathname + request.nextUrl.search;
        url.pathname = "/login";
        url.search = pathname === "/dashboard" ? "" : `?next=${encodeURIComponent(next)}`;
        return NextResponse.redirect(url);
    }

    if (user && (pathname === "/login" || pathname === "/signup")) {
        const url = request.nextUrl.clone();
        url.pathname = "/dashboard";
        return NextResponse.redirect(url);
    }

    // Serve the landing page at statsy.page itself (rewrite, not redirect) so
    // search engines index the root domain the landing's canonical points to.
    if (!user && pathname === "/") {
        return NextResponse.rewrite(new URL("/landing/index.html", request.url));
    }

    if (user && pathname === "/") {
        const url = request.nextUrl.clone();
        url.pathname = "/dashboard";
        return NextResponse.redirect(url);
    }

    const response = NextResponse.next(forward);

    setCookies.forEach(({ name, value, options }) =>
        response.cookies.set(name, value, options as Parameters<typeof response.cookies.set>[2]),
    );

    return response;
}

export const config = {
    // Only exclude routes that never read x-user-id / x-user-email: the proxy
    // strips client-supplied values of those headers to prevent spoofing.
    matcher: [
        "/((?!api/run-checks$|api/health$|api/badge/|badge/|blog(?:/|$)|robots\\.txt$|sitemap\\.xml$|llms\\.txt$|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
        // Skipped on main hosts only; subdomains and custom domains need routing.
        {
            source: "/badge/:path*",
            missing: [{ type: "host", value: "(statsy\\.page|statsy-app\\.vercel\\.app)" }],
        },
        {
            source: "/api/badge/:path*",
            missing: [{ type: "host", value: "(statsy\\.page|statsy-app\\.vercel\\.app)" }],
        },
        {
            source: "/blog/:path*",
            missing: [{ type: "host", value: "(statsy\\.page|statsy-app\\.vercel\\.app)" }],
        },
        {
            source: "/(robots\\.txt|sitemap\\.xml|llms\\.txt)",
            missing: [{ type: "host", value: "(statsy\\.page|statsy-app\\.vercel\\.app)" }],
        },
    ],
};
