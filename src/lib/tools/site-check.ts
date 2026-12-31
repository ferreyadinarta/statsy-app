import type { ProbeResult } from "@/lib/monitoring/probe";
import { normalizeUrl } from "@/lib/slug";
import { formatMs } from "@/lib/time";

export const SLOW_MS = 3000;

export type CheckReport = {
  verdict: "up" | "slow" | "down";
  host: string;
  url: string;
  statusCode: number | null;
  responseTimeMs: number | null;
  title: string;
  detail: string;
};

export function checkTarget(input: unknown): { url: string } | { error: string } {
  if (typeof input !== "string" || !input.trim()) return { error: "Enter a website address, like example.com." };
  if (input.length > 2000) return { error: "That address is too long." };
  const normal = normalizeUrl(input);
  if (!normal) return { error: "That doesn't look like a website address. Try something like example.com." };
  const url = new URL(normal);
  if (url.username || url.password) return { error: "Remove the username and password from the address." };
  if (url.port) return { error: "Only the standard web ports can be checked here. Remove the port number." };
  return { url: normal };
}

export function describeCheck(url: string, probe: ProbeResult): CheckReport | null {
  if (probe.outcome === "blocked") return null;
  const { statusCode, responseTimeMs, reason } = probe;
  const host = new URL(url).hostname;
  const base = { host, url, statusCode, responseTimeMs };

  if (probe.outcome === "up") {
    const time = formatMs(responseTimeMs ?? 0);
    if (statusCode === 401 || statusCode === 403) {
      return { ...base, verdict: "up", title: `${host} is up`, detail: `The server answered in ${time} but refused access (HTTP ${statusCode}). That can be a login page or a filter that blocks automated visits.` };
    }
    if ((responseTimeMs ?? 0) > SLOW_MS) {
      return { ...base, verdict: "slow", title: `${host} is up, but slow`, detail: `It took ${time} to answer. Anything over 3 seconds counts as slow here.` };
    }
    return { ...base, verdict: "up", title: `${host} is up`, detail: `It answered normally in ${time}. If it won't open for you, the problem may be your connection, DNS or browser.` };
  }

  if (statusCode === 404 || statusCode === 410) {
    return { ...base, verdict: "down", title: `This page wasn't found on ${host}`, detail: `The server is running, but it returned HTTP ${statusCode} for this address. Check the path, or try the home page.` };
  }
  if (statusCode === 429) {
    return { ...base, verdict: "down", title: `${host} turned our check away`, detail: "The server is running, but it returned HTTP 429, which means too many requests. It may work fine in your browser." };
  }
  const details: [boolean, string][] = [
    [statusCode === 503, "The server returned HTTP 503. That usually means planned maintenance or too much traffic, and it is meant to be temporary."],
    [(statusCode ?? 0) >= 500, `The server answered with an error (HTTP ${statusCode}). The problem is on the site's side, not yours.`],
    [reason === "too many redirects", "The site kept redirecting without ever loading a page."],
    [statusCode !== null, `The server answered with an error (HTTP ${statusCode}).`],
    [reason === "domain not found", "The domain name could not be found. Check the spelling, and whether the domain has expired or its DNS changed."],
    [reason === "no response within 5 seconds", "There was no answer within 5 seconds."],
    [reason === "redirects to a private or unsupported address", "The site redirects to an address that can't be reached from the public internet."],
  ];
  const detail = details.find(([match]) => match)?.[1] ?? "The connection failed. The server may be off, refusing connections, or have a certificate problem.";
  return { ...base, verdict: "down", title: `${host} looks down`, detail };
}

// Best effort: each server instance keeps its own counts.
export function createRateLimiter(limit: number, windowMs: number, maxKeys = 5000) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (key: string, now = Date.now()): boolean => {
    const entry = hits.get(key);
    if (entry && entry.resetAt > now) return ++entry.count <= limit;
    if (hits.size >= maxKeys) {
      for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      if (hits.size >= maxKeys) hits.delete(hits.keys().next().value!);
    }
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  };
}
