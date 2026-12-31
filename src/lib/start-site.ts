"use client";

import { useSyncExternalStore } from "react";

const KEY = "statsy-start-site";

// Remembers the address typed on the landing page until the first page exists.
export function rememberStartSite(site: string) {
  try { localStorage.setItem(KEY, site); } catch { /* ignore */ }
}

export function forgetStartSite() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

const noSubscribe = () => () => {};

export function useStartSite(): string {
  return useSyncExternalStore(
    noSubscribe,
    () => { try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; } },
    () => "",
  );
}
