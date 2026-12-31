"use client";

import { useId, useSyncExternalStore } from "react";
import { DURATIONS, durationWords, TIME_ZONES } from "@/lib/tools/window";

export const inputClass =
  "block w-full min-w-0 h-11 px-3 rounded-[4px] border-[1.5px] border-[#8a8070] bg-white text-base sm:text-[15px] text-[#1a1714] placeholder:text-[#665d50] focus-visible:border-[#1a1714] aria-invalid:border-[#b3261e]";
export const labelClass = "block mb-1.5 text-[15px] font-semibold";

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string, hintId?: string) => React.ReactNode }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={labelClass}>{label}</label>
      {children(id, hint ? `${id}-hint` : undefined)}
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-[#665d50]">{hint}</p>}
    </div>
  );
}

type TextProps = { label: string; value: string; onChange: (value: string) => void; hint?: string } & Omit<React.ComponentProps<"input">, "onChange" | "value">;

export function TextField({ label, value, onChange, hint, ...rest }: TextProps) {
  return (
    <Field label={label} hint={hint}>
      {(id, hintId) => <input id={id} aria-describedby={hintId} value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} {...rest} />}
    </Field>
  );
}

type Options = readonly (readonly [value: string, label: string])[];

export function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: Options }) {
  return (
    <Field label={label}>
      {(id) => (
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${inputClass} cursor-pointer`}>
          {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
        </select>
      )}
    </Field>
  );
}

export function ChoiceField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: Options }) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className={labelClass}>{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([v, text]) => (
          <label key={v} className="relative cursor-pointer">
            <input type="radio" name={name} value={v} checked={v === value} onChange={() => onChange(v)} className="peer absolute inset-0 opacity-0 cursor-pointer" />
            <span className="inline-flex items-center h-11 px-3 rounded-[4px] border-[1.5px] border-[#8a8070] bg-white text-[15px] font-medium hover:bg-[#ede9e0] peer-checked:bg-[#1a1714] peer-checked:border-[#1a1714] peer-checked:text-[#f5f2eb] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#1a1714]">
              {text}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function DurationField({ label, value, onChange, max = 1440 }: { label: string; value: number; onChange: (value: number) => void; max?: number }) {
  const options = DURATIONS.filter((m) => m <= max).map((m) => [String(m), durationWords(m).replace(/^an? /, "1 ")] as const);
  return <SelectField label={label} value={String(value)} onChange={(v) => onChange(Number(v))} options={options} />;
}

const never = () => () => {};
let openedAt = 0;

// 0 while rendering on the server, so the first client render matches it.
export const useOpenedAt = () => useSyncExternalStore(never, () => (openedAt ||= Date.now()), () => 0);

const useLocalZone = () =>
  useSyncExternalStore(never, () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC", () => "UTC");

export function ZoneField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const local = useLocalZone();
  const known: Options = TIME_ZONES;
  const options = known.some(([v]) => v === local)
    ? known
    : [known[0], [local, `${local.split("/").pop()!.replace(/_/g, " ")} (yours)`] as const, ...known.slice(1)];
  return <SelectField label="Time zone" value={value} onChange={onChange} options={options} />;
}
