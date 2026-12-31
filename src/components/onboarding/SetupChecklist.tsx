"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { useToast } from "@/lib/use-toast";

const CHANGE_EVENT = "statsy-setup-change";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

// Storage can be blocked, in which case the checklist simply stays visible.
export function useStoredFlag(key: string): [boolean, () => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => { try { return localStorage.getItem(key) === "1"; } catch { return false; } },
    () => false,
  );
  return [value, () => {
    try { localStorage.setItem(key, "1"); } catch { /* ignore */ }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }];
}

export const sharedFlag = (slug: string) => `statsy-shared-${slug}`;

type Props = {
  slug: string;
  hasMonitoring: boolean;
  hasWebhook: boolean;
  onAddMonitoring: () => void;
};

export default function SetupChecklist({ slug, hasMonitoring, hasWebhook, onAddMonitoring }: Props) {
  const [shared, markShared] = useStoredFlag(sharedFlag(slug));
  const [dismissed, dismiss] = useStoredFlag(`statsy-setup-dismissed-${slug}`);
  const { success, error } = useToast();

  if (dismissed || (hasMonitoring && shared && hasWebhook)) return null;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`https://${slug}.statsy.page`);
      markShared();
      success("Link copied. Add it to your site's footer or docs.");
    } catch {
      error("Couldn't copy the link.");
    }
  }

  const actionClass =
    "text-sm font-semibold underline underline-offset-2 cursor-pointer text-[#b83a06] hover:text-[#1a1714] flex-shrink-0";
  const steps = [
    {
      done: hasMonitoring,
      title: "Monitor a URL",
      detail: "Statsy checks it every few minutes and emails you if it goes down.",
      action: <button type="button" onClick={onAddMonitoring} className={actionClass}>Add URL</button>,
    },
    {
      done: shared,
      title: "Share your page",
      detail: `Put ${slug}.statsy.page in your footer or docs so users can find it.`,
      action: <button type="button" onClick={copyLink} className={actionClass}>Copy link</button>,
    },
    {
      done: hasWebhook,
      title: "Get alerts in Discord or Slack",
      detail: "Optional. Email alerts are already on.",
      action: <Link href={`/dashboard/${slug}/settings`} className={actionClass}>Connect</Link>,
    },
  ];

  return (
    <section
      className="mb-10 rounded-[4px] bg-white"
      style={{ border: "1.5px solid #1a1714" }}
      aria-label="Finish setting up"
    >
      <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: "1.5px solid #e4dfd4" }}>
        <h2 className="text-base font-black" style={{ fontFamily: "var(--font-head)", letterSpacing: "-0.02em" }}>
          Finish setting up{" "}
          <span className="font-medium text-sm ml-1" style={{ color: "#665d50", fontFamily: "var(--font-body)", letterSpacing: 0 }}>
            {steps.filter((s) => s.done).length} of {steps.length}
          </span>
        </h2>
        <button type="button" onClick={dismiss} aria-label="Hide setup steps" className="p-1 cursor-pointer text-[#665d50] hover:text-[#1a1714]">
          <X size={16} />
        </button>
      </div>
      <ul>
        {steps.map((step) => (
          <li key={step.title} className="flex items-center gap-3 px-5 py-3">
            <span
              className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ background: step.done ? "#1a7a4a" : "white", border: `1.5px solid ${step.done ? "#1a7a4a" : "#a39b8d"}`, color: "white" }}
            >
              {step.done && <Check size={12} strokeWidth={3} aria-label="Done" />}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold" style={{ color: step.done ? "#665d50" : "#1a1714" }}>{step.title}</p>
              {!step.done && <p className="text-sm break-words text-pretty" style={{ color: "#665d50" }}>{step.detail}</p>}
            </div>
            {!step.done && step.action}
          </li>
        ))}
      </ul>
    </section>
  );
}
