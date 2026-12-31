"use client";

import { useDeferredValue, useState } from "react";
import { defaultFields } from "@/lib/tools/maintenance-message";
import { buildMaintenancePage, LAYOUTS, retryAfter, serverSnippets, type Layout } from "@/lib/tools/maintenance-page";
import { cleanLink } from "@/lib/tools/window";
import CopyButton from "../CopyButton";
import { ChoiceField, Field, inputClass, TextField, useOpenedAt, ZoneField } from "../fields";
import { H2_CLASS, SECTION_CLASS } from "../styles";

function download(html: string) {
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "maintenance.html";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function PageGenerator({ children }: { children: React.ReactNode }) {
  const openedAt = useOpenedAt();
  const [layout, setLayout] = useState<Layout>("bold");
  const [name, setName] = useState("Acme");
  const [heading, setHeading] = useState("We're down for maintenance");
  const [message, setMessage] = useState("The site is temporarily unavailable while we do some planned work. You don't need to do anything.");
  const [accent, setAccent] = useState("#e8500a");
  const [link, setLink] = useState("");
  const [timeZone, setTimeZone] = useState("UTC");
  const [typed, setTyped] = useState<{ date?: string; time?: string }>({});

  const defaults = openedAt ? { ...defaultFields("planned", openedAt, 0, timeZone), time: "03:00" } : { date: "", time: "" };
  const when = { ...defaults, ...typed, timeZone };
  const html = buildMaintenancePage({ layout, name, heading, message, accent, link, ...when });
  const preview = useDeferredValue(html);
  const badLink = link.trim() !== "" && !cleanLink(link);

  return (
    <>
      <section aria-label="Page generator" className="grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:grid-rows-[auto_1fr]">
        <div className="flex flex-col gap-4">
          <ChoiceField label="Layout" value={layout} onChange={(v) => setLayout(v as Layout)} options={LAYOUTS} />
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
            <TextField label="Site or app name" value={name} onChange={setName} maxLength={60} autoComplete="organization" />
            <Field label="Color">
              {(id) => <input id={id} type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className={`${inputClass} !w-20 !p-1 cursor-pointer`} />}
            </Field>
          </div>
        </div>

        <div className="flex flex-col gap-4 max-lg:order-last">
          <TextField label="Heading" value={heading} onChange={setHeading} maxLength={90} />
          <Field label="Message">
            {(id) => (
              <textarea id={id} rows={3} maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} className={`${inputClass} !h-auto py-2.5 leading-normal resize-y`} />
            )}
          </Field>
          <div className="grid grid-cols-2 gap-x-3 gap-y-4">
            <TextField label="Back on" type="date" value={when.date} onChange={(date) => setTyped({ ...typed, date })} />
            <TextField label="At" type="time" value={when.time} onChange={(time) => setTyped({ ...typed, time })} />
          </div>
          <p className="-mt-2.5 text-sm text-[#665d50]">Clear the date to leave the time off the page.</p>
          <ZoneField value={timeZone} onChange={setTimeZone} />
          <TextField
            label="Status page link (optional)" type="url" inputMode="url" value={link} onChange={setLink} placeholder="status.yourapp.com" maxLength={200}
            aria-invalid={badLink || undefined}
            hint={badLink ? "Enter a web address, like status.yourapp.com." : undefined}
          />
        </div>

        <div className="lg:col-start-2 lg:row-start-1 lg:row-span-2 min-w-0">
          <div className="lg:sticky lg:top-24 rounded-[4px] border-[1.5px] border-[#1a1714] bg-white shadow-[5px_5px_0_#1a1714]">
            <iframe title="Preview of your maintenance page" sandbox="" srcDoc={preview} className="block w-full h-[24rem] sm:h-[29rem] rounded-t-[3px]" />
            <div className="flex flex-wrap items-center gap-3 px-4 sm:px-5 py-4 border-t-[1.5px] border-[#1a1714]">
              <button type="button" onClick={() => download(html)} className="btn btn-orange">Download .html</button>
              <CopyButton text={html} label="Copy HTML" />
              <p className="basis-full text-sm text-[#665d50]">When you set a time, visitors also see it in their own time zone.</p>
            </div>
          </div>
        </div>
      </section>

      {children}

      <section className={SECTION_CLASS} id="serve-503">
        <h2 className={H2_CLASS}>Serve it with HTTP 503</h2>
        <p className="max-w-[42rem] mb-9 text-[17px] leading-[1.65] text-[#3d3830]">
          A 503 tells search engines and monitors that the downtime is temporary. Retry-After tells them when to come back, and it follows the time you set above.
        </p>
        <div className="flex flex-col">
          {serverSnippets(retryAfter(when)).map((s) => (
            <div key={s.id} className="grid gap-x-12 gap-y-4 lg:grid-cols-[17rem_minmax(0,1fr)] py-7 border-t-[1.5px] border-[#1a1714]">
              <div>
                <h3 className="text-[1.375rem] font-extrabold tracking-[-0.025em] leading-[1.15] mb-2">{s.name}</h3>
                <p className="text-[15px] text-[#665d50] mb-4">{s.note}</p>
                <CopyButton text={s.code} label="Copy code" />
              </div>
              <pre tabIndex={0} aria-label={`${s.name} code`} className="min-w-0 overflow-x-auto rounded-[4px] bg-[#1a1714] text-[#f5f2eb] p-4 sm:p-5 text-sm leading-[1.6] font-mono"><code>{s.code}</code></pre>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
