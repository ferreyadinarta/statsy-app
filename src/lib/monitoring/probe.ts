const PING_TIMEOUT_MS = 5000;

export type LookupHost = (hostname: string, family: 4 | 6) => Promise<string>;

export type ProbeResult = {
  outcome: "up" | "down" | "blocked";
  statusCode: number | null;
  responseTimeMs: number | null;
  reason: string | null;
};

function isPrivateIp(ip: string): boolean {
  // Unwrap IPv6-mapped IPv4 (::ffff:192.168.1.1)
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) ip = mapped[1];

  if (ip === "::1" || ip === "::" || ip === "0:0:0:0:0:0:0:1") return true;
  return [
    /^127\./,
    /^10\./,
    /^172\.(1[6-9]|2\d|3[01])\./,
    /^192\.168\./,
    /^169\.254\./,
    /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
    /^0\./,
    /^f[cd][0-9a-f]{2}:/i,
    /^fe[89ab][0-9a-f]:/i,
  ].some((re) => re.test(ip));
}

function ipLiteral(hostname: string): string | null {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) return hostname;
  if (hostname.startsWith("[") && hostname.endsWith("]")) return hostname.slice(1, -1);
  return null;
}

type UrlCheck = "safe" | "blocked" | "unresolvable";

async function checkUrl(urlStr: string, lookupHost: LookupHost): Promise<UrlCheck> {
  let url: URL;
  try {
    url = new URL(urlStr);
  } catch {
    return "unresolvable";
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return "blocked";
  const literal = ipLiteral(url.hostname);
  if (literal) return isPrivateIp(literal) ? "blocked" : "safe";
  try {
    let address: string;
    try {
      address = await lookupHost(url.hostname, 4);
    } catch {
      address = await lookupHost(url.hostname, 6);
    }
    return isPrivateIp(address) ? "blocked" : "safe";
  } catch {
    return "unresolvable";
  }
}

export async function probeUrl(
  monitorUrl: string,
  lookupHost: LookupHost,
  ping: typeof fetch = fetch,
): Promise<ProbeResult> {
  const start = Date.now();
  const urlCheck = await checkUrl(monitorUrl, lookupHost);
  if (urlCheck === "blocked") {
    return { outcome: "blocked", statusCode: null, responseTimeMs: null, reason: "private address" };
  }
  if (urlCheck === "unresolvable") {
    return { outcome: "down", statusCode: null, responseTimeMs: Date.now() - start, reason: "domain not found" };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), PING_TIMEOUT_MS);
  try {
    const res = await ping(monitorUrl, { method: "GET", signal: controller.signal, redirect: "manual" });
    const responseTimeMs = Date.now() - start;
    void res.body?.cancel().catch(() => {});
    const isUp = res.ok || (res.status >= 300 && res.status < 400) || res.status === 401 || res.status === 403;
    return {
      outcome: isUp ? "up" : "down",
      statusCode: res.status,
      responseTimeMs,
      reason: isUp ? null : `HTTP ${res.status}`,
    };
  } catch (err) {
    const timedOut = err instanceof Error && err.name === "AbortError";
    if (!timedOut) console.error("probe fetch error:", err);
    return {
      outcome: "down",
      statusCode: null,
      responseTimeMs: Date.now() - start,
      reason: timedOut ? "no response within 5 seconds" : "connection failed",
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
