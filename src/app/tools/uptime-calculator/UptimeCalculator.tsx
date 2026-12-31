"use client";

import { useState } from "react";
import { allowedDowntime, formatDowntime, formatPercent, parseNumber, PERIODS, periodSeconds, uptimeFromDowntime, type Period } from "@/lib/tools/uptime-math";
import { SelectField, TextField } from "../fields";

const PRESETS = ["99", "99.9", "99.95", "99.99"];
const UNITS = [["1", "Seconds"], ["60", "Minutes"], ["3600", "Hours"]] as const;
const PERIOD_OPTIONS = [["day", "Day"], ["week", "Week"], ["month", "30-day month"], ["year", "Year"]] as const;

export default function UptimeCalculator() {
  const [percent, setPercent] = useState("99.9");
  const [amount, setAmount] = useState("45");
  const [unit, setUnit] = useState("60");
  const [period, setPeriod] = useState<Period>("month");

  const uptime = parseNumber(percent, 100);
  const down = parseNumber(amount, periodSeconds(period) / Number(unit));

  return (
    <section aria-label="Uptime calculator" className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-start">
      <div className="rounded-[4px] border-[1.5px] border-[#1a1714] bg-white shadow-[5px_5px_0_#1a1714]">
        <div className="p-5 sm:p-7">
          <h2 className="text-2xl font-black tracking-[-0.03em] leading-tight mb-4">Uptime to downtime</h2>
          <TextField
            label="Uptime %" value={percent} onChange={setPercent} inputMode="decimal" autoComplete="off" maxLength={12}
            aria-invalid={uptime === null || undefined}
            hint={uptime === null ? "Enter a number from 0 to 100." : undefined}
          />
          <div className="flex flex-wrap gap-2 mt-3">
            {PRESETS.map((p) => (
              <button key={p} type="button" aria-pressed={percent === p} onClick={() => setPercent(p)} className="btn btn-secondary !px-3 aria-pressed:!bg-[#1a1714] aria-pressed:!text-[#f5f2eb]">
                {p}%
              </button>
            ))}
          </div>
        </div>
        <dl className="border-t-[1.5px] border-[#1a1714]">
          {PERIODS.map(([id, label]) => (
            <div key={id} className="flex items-baseline justify-between gap-4 px-5 sm:px-7 py-3 border-b-[1.5px] border-[#e4dfd4] last:border-b-0">
              <dt className="text-[#3d3830]">{label === "Day" ? "Per day" : `Per ${label.toLowerCase()}`}</dt>
              <dd className="text-[1.625rem] leading-tight font-black font-head tracking-[-0.02em] tabular-nums [word-spacing:0.08em]">
                {uptime === null ? "Not set" : formatDowntime(allowedDowntime(uptime, id))}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="lg:pt-7">
        <h2 className="text-2xl font-black tracking-[-0.03em] leading-tight mb-4">Downtime to uptime</h2>
        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          <TextField label="Time down" value={amount} onChange={setAmount} inputMode="decimal" autoComplete="off" maxLength={12} aria-invalid={down === null || undefined} />
          <SelectField label="Unit" value={unit} onChange={setUnit} options={UNITS} />
        </div>
        <div className="mt-4">
          <SelectField label="Out of one" value={period} onChange={(v) => setPeriod(v as Period)} options={PERIOD_OPTIONS} />
        </div>
        <p className="mt-6 text-[#3d3830]">Your uptime</p>
        <p role="status" className="text-5xl sm:text-6xl font-black font-head tracking-[-0.04em] leading-none tabular-nums mt-1">
          {down === null
            ? <span className="block text-lg leading-snug tracking-normal font-semibold [font-family:var(--font-body)] text-[#b3261e]">Enter a time that fits inside the period.</span>
            : formatPercent(uptimeFromDowntime(down * Number(unit), period))}
        </p>
      </div>
    </section>
  );
}
