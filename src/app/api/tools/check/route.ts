import { NextRequest, NextResponse } from "next/server";
import { promises as dns } from "dns";
import { probeUrl } from "@/lib/monitoring/probe";
import { checkTarget, createRateLimiter, describeCheck } from "@/lib/tools/site-check";

export const maxDuration = 15;

const allowVisitor = createRateLimiter(10, 60_000);
// Stops many visitors from pointing the checker at one site.
const allowHost = createRateLimiter(20, 60_000);

const reply = (body: object, status = 200, headers: Record<string, string> = {}) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

async function lookupHost(hostname: string, family: 4 | 6): Promise<string[]> {
  return (await dns.lookup(hostname, { family, all: true })).map((r) => r.address);
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const busy = () => reply({ error: "Too many checks. Wait a minute and try again." }, 429, { "Retry-After": "60" });
  if (!allowVisitor(ip)) return busy();

  const body = await req.json().catch(() => null);
  const target = checkTarget(body?.url);
  if ("error" in target) return reply({ error: target.error }, 400);
  if (!allowHost(new URL(target.url).hostname)) return busy();

  const report = describeCheck(target.url, await probeUrl(target.url, lookupHost));
  if (!report) return reply({ error: "That address isn't on the public internet, so it can't be checked from here." }, 400);
  return reply(report);
}
