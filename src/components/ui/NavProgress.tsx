"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const START = "statsy:nav-start";
const GIVE_UP_MS = 10_000;

// Call right before router.push; link clicks are picked up on their own.
export function startNavProgress() {
  window.dispatchEvent(new Event(START));
}

function leavesPage(e: MouseEvent): boolean {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  const link = (e.target as Element | null)?.closest?.("a[href]");
  if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== "_self") || link.hasAttribute("download")) return false;
  return link.origin === window.location.origin && link.pathname !== window.location.pathname;
}

export default function NavProgress() {
  const pathname = usePathname();
  const [from, setFrom] = useState<string | null>(null);

  useEffect(() => {
    const start = () => setFrom(window.location.pathname);
    const onClick = (e: MouseEvent) => { if (leavesPage(e)) start(); };
    window.addEventListener(START, start);
    window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener(START, start);
      window.removeEventListener("click", onClick, true);
    };
  }, []);

  useEffect(() => {
    if (from === null) return;
    const id = setTimeout(() => setFrom(null), GIVE_UP_MS);
    return () => clearTimeout(id);
  }, [from]);

  if (from === null) return null;
  const done = from !== pathname;
  return (
    <div
      key={done ? "done" : "loading"}
      role="progressbar"
      aria-label="Loading page"
      className={`nav-progress ${done ? "nav-progress-done" : ""}`}
      onAnimationEnd={() => { if (done) setFrom(null); }}
    />
  );
}
