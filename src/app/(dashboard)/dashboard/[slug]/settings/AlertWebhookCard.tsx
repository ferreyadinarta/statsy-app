"use client";

import { useState } from "react";
import { useToast } from "@/lib/use-toast";
import type { WebhookKind } from "@/lib/monitoring/webhooks";

const LABEL: Record<WebhookKind, string> = { discord: "Discord", slack: "Slack" };

export default function AlertWebhookCard({ pageId, initialKind }: { pageId: string; initialKind: WebhookKind | null }) {
  const [kind, setKind] = useState(initialKind);
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { success } = useToast();

  async function send(request: () => Promise<Response>, onDone: (data: { kind?: WebhookKind }) => void) {
    setBusy(true);
    setError(null);
    try {
      const res = await request();
      const data = await res.json().catch(() => ({}));
      if (res.ok) onDone(data);
      else setError(data.error ?? "Something went wrong. Please try again.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function connect(e: React.FormEvent) {
    e.preventDefault();
    send(
      () => fetch("/api/alert-webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status_page_id: pageId, url }),
      }),
      (data) => {
        setKind(data.kind ?? null);
        setUrl("");
        success("Connected. We sent a test message.");
      },
    );
  }

  function disconnect() {
    send(
      () => fetch(`/api/alert-webhook?status_page_id=${pageId}`, { method: "DELETE" }),
      () => { setKind(null); success("Chat alerts turned off."); },
    );
  }

  return (
    <section className="rounded-[4px] bg-white" style={{ border: "1.5px solid #e4dfd4" }}>
      <div className="px-4 sm:px-7 py-4 sm:py-5" style={{ borderBottom: "1.5px solid #e4dfd4" }}>
        <h2 style={{ fontFamily: "var(--font-head)", fontWeight: 800, fontSize: "1.1rem", letterSpacing: "-0.02em", color: "#1a1714" }}>
          Discord and Slack alerts
        </h2>
        <p className="text-sm mt-0.5" style={{ color: "#6b6358" }}>
          Get a message in your channel when a monitored service goes down or recovers.
        </p>
      </div>
      <div className="px-4 sm:px-7 py-5 sm:py-6">
        {kind ? (
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-semibold" style={{ color: "#1a7a4a" }}>Connected to {LABEL[kind]}</p>
            <button
              type="button"
              onClick={disconnect}
              disabled={busy}
              className="px-4 py-2 rounded-[4px] text-sm font-medium cursor-pointer disabled:opacity-50"
              style={{ color: "#d32f2f", border: "1.5px solid #e4dfd4" }}
            >
              {busy ? "Disconnecting…" : "Disconnect"}
            </button>
          </div>
        ) : (
          <form onSubmit={connect} noValidate>
            <label htmlFor="webhook-url" className="block text-xs font-semibold uppercase tracking-[0.08em] mb-2" style={{ color: "#3d3830" }}>
              Webhook URL
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="webhook-url"
                type="url"
                value={url}
                onChange={(e) => { setUrl(e.target.value); setError(null); }}
                placeholder="https://discord.com/api/webhooks/…"
                disabled={busy}
                className="flex-1 min-w-0 rounded-[4px] px-4 py-3 text-sm bg-white placeholder:text-[#a39b8d] outline-none focus-visible:ring-2 focus-visible:ring-[#e8500a]"
                style={{ border: `1.5px solid ${error ? "#d32f2f" : "#e4dfd4"}`, color: "#1a1714" }}
              />
              <button
                type="submit"
                disabled={busy || !url.trim()}
                className="px-5 py-3 rounded-[4px] text-sm font-semibold text-[#f5f2eb] bg-[#1a1714] hover:bg-[#c94008] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {busy ? "Sending test…" : "Connect"}
              </button>
            </div>
            <p className="text-xs mt-2" style={{ color: "#6b6358" }}>
              Discord: Channel settings, Integrations, Webhooks. Slack: create an app with Incoming Webhooks.
            </p>
          </form>
        )}
        <p role="alert" className="text-sm mt-2 empty:hidden" style={{ color: "#d32f2f" }}>{error}</p>
      </div>
    </section>
  );
}
