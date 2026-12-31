import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createTimeoutFetch, isTransientDbError, PUBLIC_DB_LIMITS } from "@/lib/supabase/resilience";
import { getOverallStatus, OVERALL_LABEL, toBadgeStatus } from "@/lib/overall-status";
import { escapeHtml, scriptJson } from "@/lib/html";
import { getUserPlan } from "@/lib/plan";

function getServiceClient() {
    return createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        { global: { fetch: createTimeoutFetch(PUBLIC_DB_LIMITS) } },
    );
}

// Unknown is not "operational", so return an error and don't let it be cached.
function unavailable() {
    return new NextResponse("Status temporarily unavailable", {
        status: 503,
        headers: { "Cache-Control": "no-store" },
    });
}

export async function GET(
    _req: NextRequest,
    { params }: { params: Promise<{ slug: string }> },
) {
    const { slug } = await params;
    const supabase = getServiceClient();

    const { data: page, error: pageError } = await supabase
        .from("status_pages")
        .select("id, name, slug, user_id")
        .eq("slug", slug)
        .single();

    if (isTransientDbError(pageError)) return unavailable();
    if (pageError || !page) {
        return new NextResponse("Not found", { status: 404 });
    }

    const [{ data: services, error: servicesError }, { data: openIncidents, error: incidentsError }] = await Promise.all([
        supabase.from("services").select("status").eq("status_page_id", page.id),
        supabase.from("incidents").select("id").eq("status_page_id", page.id).neq("status", "resolved").limit(1),
    ]);
    if (isTransientDbError(servicesError) || isTransientDbError(incidentsError)) return unavailable();

    // If the plan can't be read, leave the Statsy link off.
    const plan = await getUserPlan(page.user_id).catch(() => "pro" as const);
    const overall = getOverallStatus(services ?? [], (openIncidents ?? []).length > 0);
    const status = toBadgeStatus(overall);
    const label = OVERALL_LABEL[overall];
    const pageUrl = `https://${slug}.statsy.page`;

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex" />
  <title>${escapeHtml(page.name)} - Status</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      width: 100%;
      height: 100%;
      background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      display: flex;
      align-items: center;
      justify-content: flex-start;
    }
    .by { margin-left: 10px; font-size: 12px; color: #665d50; white-space: nowrap; }
    #link {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 7px 14px;
      border-radius: 999px;
      border: 1.5px solid var(--border);
      background: var(--bg);
      text-decoration: none;
      font-size: 13px;
      font-weight: 600;
      color: var(--text);
      white-space: nowrap;
      transition: opacity 0.15s;
    }
    #link:hover { opacity: 0.85; }
    .arrow {
      font-size: 11px;
      color: #c4bfb4;
      opacity: 0.45;
      transform: translate(1px, -1px);
      transition: opacity 0.15s;
      flex-shrink: 0;
    }
    #link:hover .arrow { opacity: 1; }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--dot);
      flex-shrink: 0;
      animation: pulse 2.4s ease-in-out infinite;
    }
    .name {
      color: #1a1714;
      font-weight: 700;
      font-size: 12px;
      letter-spacing: -0.01em;
    }
    .sep { color: #c4bfb4; }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.4; }
    }
  </style>
</head>
<body>
  <a id="link" href="${escapeHtml(pageUrl)}" target="_blank" rel="noopener noreferrer">
    <span class="dot" id="dot"></span>
    <span class="name">${escapeHtml(page.name)}</span>
    <span class="sep">·</span>
    <span id="label">${label}</span>
    <span class="arrow">↗</span>
  </a>${plan === "free" ? `
  <a class="by" href="https://statsy.page/?utm_source=badge&amp;utm_medium=powered_by" target="_blank" rel="noopener">Powered by Statsy</a>` : ""}
  <script>
    var CONFIGS = {
      operational: { bg: '#e8f5ee', border: '#1a7a4a', dot: '#1a7a4a', text: '#1a7a4a' },
      degraded:    { bg: 'rgba(232,80,10,0.1)', border: '#e8500a', dot: '#e8500a', text: '#e8500a' },
      outage:      { bg: '#fdeae8', border: '#d32f2f', dot: '#d32f2f', text: '#d32f2f' }
    };
    function applyConfig(c, label) {
      var link = document.getElementById('link');
      var root = document.documentElement;
      root.style.setProperty('--bg', c.bg);
      root.style.setProperty('--border', c.border);
      root.style.setProperty('--dot', c.dot);
      root.style.setProperty('--text', c.text);
      document.getElementById('label').textContent = label;
    }
    applyConfig(CONFIGS['${status}'], ${scriptJson(label)});
    var lastPoll = Date.now();
    function poll() {
      // Don't poll from background tabs
      if (document.hidden) return;
      lastPoll = Date.now();
      fetch('/api/badge/' + encodeURIComponent(${scriptJson(page.slug)}))
        .then(function(r) { return r.json(); })
        .then(function(d) { if (CONFIGS[d.status]) applyConfig(CONFIGS[d.status], d.label); })
        .catch(function() {});
    }
    setInterval(poll, 60000);
    // Catch up when the tab is visible again, at most once a minute
    document.addEventListener('visibilitychange', function() {
      if (Date.now() - lastPoll >= 60000) poll();
    });
  </script>
</body>
</html>`;

    return new NextResponse(html, {
        status: 200,
        headers: {
            "Content-Type": "text/html; charset=utf-8",
            // Short cache — fresh enough for a status badge
            "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30",
        },
    });
}
