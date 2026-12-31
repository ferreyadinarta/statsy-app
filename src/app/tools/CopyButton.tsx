"use client";

import { useEffect, useRef, useState } from "react";

export default function CopyButton({ text, label = "Copy", className = "btn-secondary" }: { text: string | (() => string); label?: string; className?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(typeof text === "string" ? text : text());
      setState("copied");
    } catch {
      setState("failed");
    }
    timer.current = setTimeout(() => setState("idle"), 2500);
  }

  return (
    <>
      <button type="button" onClick={copy} className={`btn ${className}`}>
        {state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : label}
      </button>
      <span role="status" className="sr-only">
        {state === "copied" ? "Copied to the clipboard." : state === "failed" ? "Copying is blocked. Select the text and copy it." : ""}
      </span>
    </>
  );
}
