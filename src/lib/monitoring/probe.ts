const PING_TIMEOUT_MS = 5000;
const MAX_REDIRECTS = 5;

// Returns every address for the family; may throw or return [] when there are none.
export type LookupHost = (hostname: string, family: 4 | 6) => Promise<string[]>;

export type ProbeResult = {
  outcome: "up" | "down" | "blocked";
  statusCode: number | null;
  responseTimeMs: number | null;
  reason: string | null;
};

const PRIVATE_IPV4 = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^169\.254\./,
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
  /^0\./,
  /^198\.1[89]\./,
  /^192\.0\.0\./,
  // Multicast, reserved and broadcast.
  /^(22[4-9]|2[3-5]\d)\./,
];

export function isPrivateIp(ip: string): boolean {
  if (!ip.includes(":")) return PRIVATE_IPV4.some((re) => re.test(ip));

  let v6: string;
  try {
    // URL parsing gives one canonical form, so ::ffff:127.0.0.1 becomes ::ffff:7f00:1.
    v6 = new URL(`http://[${ip}]/`).hostname.slice(1, -1);
  } catch {
    return true;
  }
  if (v6 === "::1" || v6 === "::") return true;
  // IPv4 inside IPv6: mapped, compatible and NAT64.
  const embedded = v6.match(/^(?:::ffff:|::|64:ff9b::)([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (embedded) {
    const [high, low] = embedded.slice(1).map((part) => parseInt(part, 16));
    return isPrivateIp([high >> 8, high & 255, low >> 8, low & 255].join("."));
  }
  return /^f[cdf][0-9a-f]{2}:/.test(v6) || /^fe[89ab][0-9a-f]:/.test(v6);
}

function ipLiteral(hostname: string): string | null {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) return hostname;
  if (hostname.startsWith("[") && hostname.endsWith("]")) return hostname.slice(1, -1);
  return null;
}

type UrlCheck = "safe" | "blocked" | "unresolvable";

export async function resolvePublicHost(
  hostname: string,
  lookupHost: LookupHost,
): Promise<{ check: UrlCheck; addresses: string[] }> {
  const literal = ipLiteral(hostname);
  // The request may use any record, so one private address blocks the host.
  const lookups = literal
    ? []
    : await Promise.allSettled([lookupHost(hostname, 4), lookupHost(hostname, 6)]);
  const addresses = literal ? [literal] : lookups.flatMap((l) => (l.status === "fulfilled" ? l.value : []));
  if (addresses.length === 0) return { check: "unresolvable", addresses };
  return addresses.some(isPrivateIp) ? { check: "blocked", addresses: [] } : { check: "safe", addresses };
}

async function checkUrl(urlStr: string, lookupHost: LookupHost): Promise<UrlCheck> {
  let url: URL;
  try {
    url = new URL(urlStr);
  } catch {
    return "unresolvable";
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return "blocked";
  return (await resolvePublicHost(url.hostname, lookupHost)).check;
}

export async function probeUrl(
  monitorUrl: string,
  lookupHost: LookupHost,
  ping: typeof fetch = fetch,
): Promise<ProbeResult> {
  const start = Date.now();
  const down = (reason: string, statusCode: number | null = null): ProbeResult => ({
    outcome: "down",
    statusCode,
    responseTimeMs: Date.now() - start,
    reason,
  });

  // One timeout covers every DNS lookup and redirect.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), PING_TIMEOUT_MS);
  const timedOut = new Promise<never>((_, reject) => {
    controller.signal.addEventListener("abort", () => reject(controller.signal.reason), { once: true });
  });
  timedOut.catch(() => {});

  let url = monitorUrl;
  // Sites that set a cookie and redirect back would otherwise look like a loop.
  const cookies = new Map<string, string>();
  try {
    for (let redirects = 0; ; redirects++) {
      const urlCheck = await Promise.race([checkUrl(url, lookupHost), timedOut]);
      if (urlCheck === "blocked") {
        return redirects > 0
          ? down("redirects to a private or unsupported address")
          : { outcome: "blocked", statusCode: null, responseTimeMs: null, reason: "private address" };
      }
      if (urlCheck === "unresolvable") return down("domain not found");

      const res = await ping(url, {
        method: "GET",
        signal: controller.signal,
        redirect: "manual",
        ...(cookies.size > 0 ? { headers: { Cookie: [...cookies.values()].join("; ") } } : {}),
      });
      void res.body?.cancel().catch(() => {});

      const location = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
      if (location) {
        if (redirects === MAX_REDIRECTS) return down("too many redirects", res.status);
        if (!URL.canParse(location, url)) return down("invalid redirect", res.status);
        const next = new URL(location, url);
        if (next.origin !== new URL(url).origin) cookies.clear();
        else for (const cookie of res.headers.getSetCookie()) cookies.set(cookie.split("=")[0], cookie.split(";")[0]);
        url = next.href;
        continue;
      }

      const isUp = res.status < 400 || res.status === 401 || res.status === 403;
      return isUp
        ? { outcome: "up", statusCode: res.status, responseTimeMs: Date.now() - start, reason: null }
        : down(`HTTP ${res.status}`, res.status);
    }
  } catch (err) {
    if (controller.signal.aborted) return down("no response within 5 seconds");
    console.error("probe fetch error:", err);
    return down("connection failed");
  } finally {
    clearTimeout(timeoutId);
  }
}
