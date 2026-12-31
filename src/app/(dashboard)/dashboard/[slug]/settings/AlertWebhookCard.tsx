"use client";

import Busy from "@/components/ui/Busy";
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
    if (!url.trim()) {
      setError("Paste a webhook URL from Discord or Slack first.");
      return;
    }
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
        <p className="text-sm mt-0.5" style={{ color: "#665d50" }}>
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
              style={{ color: "#b71c1c", border: "1.5px solid #e4dfd4" }}
            >
              {busy ? <Busy>Disconnecting…</Busy> : "Disconnect"}
            </button>
          </div>
        ) : (
          <form onSubmit={connect} noValidate>
            <label htmlFor="webhook-url" className="block text-sm font-semibold mb-2" style={{ color: "#3d3830" }}>
              Webhook URL
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="webhook-url"
                type="url"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={!!error}
                aria-describedby={error ? "webhook-error" : "webhook-help"}
                value={url}
                onChange={(e) => { setUrl(e.target.value); setError(null); }}
                placeholder="https://discord.com/api/webhooks/…"
                disabled={busy}
                className="flex-1 min-w-0 rounded-[4px] px-4 py-3 text-sm bg-white placeholder:text-[#7a7163] outline-none focus-visible:ring-2 focus-visible:ring-[#e8500a]"
                style={{ border: `1.5px solid ${error ? "#d32f2f" : "#8a8070"}`, color: "#1a1714" }}
              />
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-3 rounded-[4px] text-sm font-semibold text-[#f5f2eb] bg-[#1a1714] hover:bg-[#b83a06] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
              >
                {busy ? <Busy>Sending test…</Busy> : "Connect"}
              </button>
            </div>
            <p id="webhook-help" className="text-sm mt-3" style={{ color: "#665d50" }}>
              Where to find it:{" "}
              <a href="https://support.discord.com/hc/en-us/articles/228383668-Intro-to-Webhooks" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-[#b83a06]">Discord guide</a>
              {" or "}
              <a href="https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-[#b83a06]">Slack guide</a>
            </p>
          </form>
        )}
        <p id="webhook-error" role="alert" className="text-sm mt-2 empty:hidden" style={{ color: "#b71c1c" }}>{error}</p>
      </div>
    </section>
  );
}
