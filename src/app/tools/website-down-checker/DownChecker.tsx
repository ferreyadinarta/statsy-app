"use client";

import Link from "next/link";
import { useState } from "react";
import Busy from "@/components/ui/Busy";
import type { CheckReport } from "@/lib/tools/site-check";
import { formatMs } from "@/lib/time";
import { linkClass } from "../styles";

const DOT = { up: "bg-[#1a7a4a]", slow: "bg-[#e8500a]", down: "bg-[#d32f2f]" };

export default function DownChecker() {
  const [site, setSite] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState<CheckReport | null>(null);

  async function check(e: React.SyntheticEvent) {
    e.preventDefault();
    if (checking) return;
    setChecking(true);
    setError("");
    try {
      const res = await fetch("/api/tools/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: site }),
      });
      const body = await res.json();
      if (res.ok) setReport(body);
      else {
        setReport(null);
        setError(body.error ?? "The check didn't run. Try again.");
      }
    } catch {
      setReport(null);
      setError("The check didn't run. Look at your own connection, then try again.");
    }
    setChecking(false);
  }

  return (
    <section aria-label="Website checker" className="max-w-[46rem]">
      <form onSubmit={check} noValidate>
        <label htmlFor="site" className="block mb-2 font-semibold">Website address</label>
        <div className="flex max-sm:flex-col bg-white border-[1.5px] border-[#1a1714] rounded-[4px] shadow-[5px_5px_0_#1a1714] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#b83a06]">
          <input
            id="site" name="site" type="text" inputMode="url" autoComplete="url" autoCapitalize="none" autoCorrect="off" spellCheck={false}
            value={site} onChange={(e) => setSite(e.target.value)} placeholder="example.com" maxLength={2000}
            aria-invalid={error ? true : undefined} aria-describedby="check-note"
            className="sm:flex-1 max-sm:w-full min-w-0 h-14 px-4 bg-transparent outline-none text-[17px] font-medium placeholder:text-[#665d50]"
          />
          <button type="submit" aria-disabled={checking} className="min-h-14 px-6 bg-[#e8500a] text-[#1a1714] font-semibold cursor-pointer hover:bg-[#1a1714] hover:text-[#f5f2eb] transition-colors max-sm:border-t-[1.5px] sm:border-l-[1.5px] border-[#1a1714] rounded-[2px] sm:min-w-36">
            {checking ? <Busy>Checking</Busy> : "Check site"}
          </button>
        </div>
        <p id="check-note" className="mt-4 text-[15px] text-[#665d50]">
          This is a single check from one location. It can&apos;t tell you about other countries or networks.
        </p>
      </form>

      <div aria-live="polite">
        {error && <p className="mt-6 font-semibold text-[#b3261e]">{error}</p>}
        {report && (
          <div className={`mt-8 pt-7 border-t-[1.5px] border-[#1a1714] ${checking ? "opacity-50" : ""}`}>
            <h2 className="flex items-baseline gap-3 text-[1.75rem] sm:text-4xl font-black tracking-[-0.035em] leading-[1.05] [overflow-wrap:anywhere]">
              <span aria-hidden="true" className={`w-4 h-4 rounded-full flex-shrink-0 ${DOT[report.verdict]}`} />
              <span className="min-w-0">{report.title}</span>
            </h2>
            <p className="mt-3 max-w-[40rem] text-[17px] text-[#3d3830]">{report.detail}</p>
            <dl className="flex flex-wrap gap-x-10 gap-y-3 mt-5">
              {[
                ["Status code", report.statusCode ?? "None"],
                ["Response time", report.responseTimeMs === null ? "None" : formatMs(report.responseTimeMs)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[15px] text-[#665d50]">{k}</dt>
                  <dd className="text-2xl font-black font-head tracking-[-0.02em]">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-x-6 gap-y-3">
              <Link href={`/signup?site=${encodeURIComponent(report.host)}`} className="btn btn-primary no-underline !min-h-12 !px-5 !text-base">
                Watch it every 5 minutes, free
              </Link>
              <p className="text-[15px] text-[#665d50]">
                {report.verdict === "down"
                  ? <>Is it your site? <Link href="/tools/maintenance-message-generator" className={linkClass}>Write a site down message</Link></>
                  : "Statsy emails you when it goes down. No card."}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
