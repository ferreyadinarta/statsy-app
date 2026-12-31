"use client";

import { useRef, type ReactNode } from "react";
import CopyButton from "@/app/tools/CopyButton";

// Quotes in posts are messages people paste elsewhere, so each one gets a copy button.
export default function CopyMessage({ children }: { children?: ReactNode }) {
  const body = useRef<HTMLQuoteElement>(null);
  return (
    <div className="copy-message">
      <blockquote ref={body}>{children}</blockquote>
      <CopyButton text={() => body.current?.innerText.trim() ?? ""} label="Copy message" />
    </div>
  );
}
