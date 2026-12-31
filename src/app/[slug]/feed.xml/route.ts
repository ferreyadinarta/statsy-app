import { NextRequest } from "next/server";
import { getUserPlan } from "@/lib/plan";
import { loadStatusFeed, type FeedResult } from "@/lib/status-feed";
import { createPublicClient } from "@/lib/supabase/public";
import { createTimeoutFetch, PUBLIC_DB_LIMITS } from "@/lib/supabase/resilience";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = createPublicClient({ fetch: createTimeoutFetch(PUBLIC_DB_LIMITS) });
  // The plan lookup throws when the database is unavailable.
  const feed = await loadStatusFeed(supabase, slug, getUserPlan).catch((e): FeedResult => {
    console.error("status feed error:", e);
    return { status: 503 };
  });

  if (feed.status !== 200) {
    return new Response(feed.status === 404 ? "Not found" : "Temporarily unavailable", {
      status: feed.status,
      headers: { "Cache-Control": "no-store", ...(feed.status === 503 ? { "Retry-After": "60" } : {}) },
    });
  }
  return new Response(feed.body, {
    headers: {
      "Content-Type": "application/atom+xml; charset=utf-8",
      "Cache-Control": "public, max-age=120, s-maxage=120",
    },
  });
}
