"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { sharedFlag, useStoredFlag } from "@/components/onboarding/SetupChecklist";
import { getOverallStatus, statusHeadline } from "@/lib/overall-status";
import { formatMs, timeAgo } from "@/lib/time";

type Service = {
  name: string;
  status: string;
  monitor_url: string | null;
  last_checked_at: string | null;
  response_time_ms: number | null;
};

const DOT = { operational: "#1a7a4a", degraded: "#e8500a", incident: "#e8500a", outage: "#d32f2f", empty: "#a39b8d" };

// The first thing an owner wants to know: is it up, and what do visitors see?
export default function StatusSummary({
  slug, services, activeIncidentTitle, subscriberCount,
}: {
  slug: string;
  services: Service[];
  activeIncidentTitle: string | null;
  subscriberCount: number;
}) {
  const [copied, setCopied] = useState(false);
  const [, markShared] = useStoredFlag(sharedFlag(slug));
  const status = getOverallStatus(services, activeIncidentTitle !== null);
  const checked = services
    .filter((s) => s.monitor_url && s.last_checked_at)
    .sort((a, b) => (a.last_checked_at! < b.last_checked_at! ? 1 : -1));
  const latest = checked[0];

  const facts = [
    latest && `Checked ${timeAgo(latest.last_checked_at!)}`,
    status === "operational" && checked.length === 1 && latest.response_time_ms !== null &&
      `responded in ${formatMs(latest.response_time_ms)}`,
    subscriberCount > 0 && `${subscriberCount} subscriber${subscriberCount === 1 ? "" : "s"}`,
  ].filter(Boolean);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`https://${slug}.statsy.page`);
      setCopied(true);
      markShared();
      setTimeout(() => setCopied(false), 2000);
    } catch { /* the address is on screen to copy by hand */ }
  }

  return (
    <section
      className="mb-8 rounded-[4px] bg-white"
      style={{ border: "1.5px solid #1a1714", boxShadow: "6px 6px 0 #1a1714" }}
      aria-label="Current status"
    >
      <div className="flex items-start gap-4 px-5 sm:px-7 pt-6 pb-5">
        <span className="w-4 h-4 rounded-full flex-shrink-0 mt-2" style={{ background: DOT[status] }} />
        <div className="min-w-0">
          <p
            className="break-words"
            style={{ fontFamily: "var(--font-head)", fontWeight: 900, fontSize: "clamp(1.4rem, 4vw, 1.9rem)", letterSpacing: "-0.03em", lineHeight: 1.15 }}
          >
            {statusHeadline(services, activeIncidentTitle)}
          </p>
          {facts.length > 0 && (
            <p className="text-sm mt-1.5" style={{ color: "#6b6358" }}>{facts.join(", ")}</p>
          )}
        </div>
      </div>
      <div
        className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 sm:px-7 py-3 text-sm"
        style={{ borderTop: "1.5px solid #e4dfd4", background: "#faf8f4" }}
      >
        <span className="font-semibold min-w-0 break-all" style={{ color: "#1a1714" }}>{slug}.statsy.page</span>
        <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 py-1 font-semibold cursor-pointer text-[#6b6358] hover:text-[#1a1714]">
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
        </button>
        <a
          href={`https://${slug}.statsy.page`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 py-1 font-semibold text-[#6b6358] hover:text-[#1a1714]"
        >
          <ExternalLink size={14} /> See what visitors see
        </a>
      </div>
    </section>
  );
}
