"use client";

import Busy from "@/components/ui/Busy";
import { useId, useState } from "react";
import { normalizeUrl } from "@/lib/slug";
import PagePreview from "./PagePreview";

type Props = {
  title: string;
  description: string;
  buttonLabel: string;
  // Resolves to an error message, or null when it worked.
  onSubmit: (url: string) => Promise<string | null>;
  secondaryLabel: string;
  onSecondary: () => void;
  showPreview?: boolean;
  initialValue?: string;
};

export default function UrlQuickStart({
  title, description, buttonLabel, onSubmit, secondaryLabel, onSecondary, showPreview = false, initialValue = "",
}: Props) {
  const inputId = useId();
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const url = normalizeUrl(value);
    if (!url) {
      setError("Enter a website address, like yourapp.com");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      setError(await onSubmit(url));
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="flex items-center justify-between gap-10 rounded-[4px] bg-white px-5 sm:px-10 py-10"
      style={{ border: "1.5px solid #1a1714", boxShadow: "6px 6px 0 #1a1714" }}
    >
      <div className="flex-1 min-w-0">
      <h2
        style={{ fontFamily: "var(--font-head)", fontWeight: 900, fontSize: "1.5rem", letterSpacing: "-0.03em", lineHeight: 1.15 }}
      >
        {title}
      </h2>
      <p className="text-sm mt-2 mb-6 max-w-lg leading-relaxed" style={{ color: "#665d50" }}>
        {description}
      </p>
      <form onSubmit={handleSubmit} noValidate className="max-w-xl">
        <label htmlFor={inputId} className="block text-sm font-semibold mb-2" style={{ color: "#3d3830" }}>
          Website or API address
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id={inputId}
            type="text"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="none"
            spellCheck={false}
            value={value}
            onChange={(e) => { setValue(e.target.value); setError(null); }}
            placeholder="yourapp.com"
            disabled={loading}
            aria-invalid={!!error}
            aria-describedby={error ? `${inputId}-error` : undefined}
            className="flex-1 min-w-0 rounded-[4px] px-4 py-3 text-base bg-white placeholder:text-[#7a7163] outline-none focus-visible:ring-2 focus-visible:ring-[#e8500a] disabled:opacity-60"
            style={{ border: `1.5px solid ${error ? "#d32f2f" : "#1a1714"}`, color: "#1a1714" }}
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-[4px] px-6 py-3 text-sm font-semibold text-white bg-[#1a1714] hover:bg-[#b83a06] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8500a]"
          >
            {loading ? <Busy>Checking your site…</Busy> : buttonLabel}
          </button>
        </div>
        <p id={`${inputId}-error`} role="alert" className="text-sm mt-2 empty:hidden" style={{ color: "#b71c1c" }}>
          {error}
        </p>
      </form>
      <button
        type="button"
        onClick={onSecondary}
        className="mt-5 text-sm underline underline-offset-2 cursor-pointer text-[#665d50] hover:text-[#1a1714]"
      >
        {secondaryLabel}
      </button>
      </div>
      {showPreview && <PagePreview value={value} />}
    </div>
  );
}
