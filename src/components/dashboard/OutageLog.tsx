"use client";

import { useState, useSyncExternalStore } from "react";
import { formatDowntime, type Outage } from "@/lib/outages";

const SHOWN = 5;
const noSubscribe = () => () => {};

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

// What monitoring recorded, separate from the incidents an owner writes.
export default function OutageLog({ outages, serviceNames }: { outages: Outage[]; serviceNames: Record<string, string> }) {
  const [showAll, setShowAll] = useState(false);
  // Times use the viewer's time zone, which only the browser knows.
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const known = outages.filter((o) => serviceNames[o.service_id]);
  if (known.length === 0) return null;
  const rows = showAll ? known : known.slice(0, SHOWN);

  return (
    <section className="mb-10" aria-labelledby="outage-log">
      <h2
        id="outage-log"
        className="text-xl font-black mb-4"
        style={{ fontFamily: "var(--font-head)", color: "#1a1714", letterSpacing: "-0.03em" }}
      >
        Outages we caught
      </h2>
      <ul className="rounded-[4px] bg-white" style={{ border: "1.5px solid #e4dfd4" }}>
        {rows.map((o, i) => (
          <li
            key={o.id}
            className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-3.5"
            style={i > 0 ? { borderTop: "1px solid #e4dfd4" } : undefined}
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold break-words" style={{ color: "#1a1714" }}>{serviceNames[o.service_id]}</p>
              <p className="text-xs mt-0.5" style={{ color: "#665d50" }}>
                {mounted ? dateTime(o.started_at) : "\u00a0"}
                {o.reason && `, ${o.reason}`}
              </p>
            </div>
            <p className="text-sm font-semibold" style={{ color: o.ended_at ? "#1a1714" : "#b71c1c" }}>
              {o.ended_at
                ? `Down ${formatDowntime(new Date(o.ended_at).getTime() - new Date(o.started_at).getTime())}`
                : "Still down"}
            </p>
          </li>
        ))}
      </ul>
      {known.length > SHOWN && !showAll && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="mt-3 text-sm font-semibold underline underline-offset-4 cursor-pointer text-[#665d50] hover:text-[#1a1714]"
        >
          Show all {known.length}
        </button>
      )}
    </section>
  );
}
