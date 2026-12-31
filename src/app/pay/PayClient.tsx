"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { loadPaddle } from "@/lib/paddle-client";

const COPY = {
  loading: ["Opening checkout", "This takes a few seconds."],
  open: ["Finish your payment", "The checkout is open on this page."],
  closed: ["Checkout closed", "You weren't charged. Reload this page to open it again."],
  done: ["You're all set", "Pro can take a minute to switch on."],
  failed: ["Checkout couldn't open", "You weren't charged. Turn off any ad blocker for this page and reload. If it still fails, the link may have expired."],
} as const;

export default function PayClient() {
  const [state, setState] = useState<keyof typeof COPY>("loading");

  // Paddle opens the checkout by itself from the _ptxn value in the address.
  useEffect(() => {
    const stuck = setTimeout(() => setState((s) => (s === "loading" ? "failed" : s)), 15_000);
    const unload = loadPaddle(
      ({ name }) => {
        if (name === "checkout.loaded") setState("open");
        if (name === "checkout.completed") setState("done");
        if (name === "checkout.closed") setState((s) => (s === "done" || s === "failed" ? s : "closed"));
        if (name === "checkout.error") setState("failed");
      },
      () => {},
      () => setState("failed"),
    );
    return () => {
      clearTimeout(stuck);
      unload();
    };
  }, []);

  const [title, text] = COPY[state];
  return (
    <main className="min-h-screen flex items-center justify-center px-5" style={{ background: "#f5f2eb" }}>
      <div className="max-w-md" role="status">
        <h1 className="text-3xl font-black mb-3" style={{ fontFamily: "var(--font-head)", color: "#1a1714", letterSpacing: "-0.03em" }}>
          {title}
        </h1>
        <p className="text-base mb-6" style={{ color: "#665d50" }}>{text}</p>
        <p className="text-sm" style={{ color: "#1a1714" }}>
          <Link href="/billing" className="font-semibold underline underline-offset-2">Go to billing</Link>
          {" or email "}
          <a href="mailto:hello@statsy.page" className="font-semibold underline underline-offset-2">hello@statsy.page</a>
        </p>
      </div>
    </main>
  );
}
