import { describe, expect, it } from "vitest";
import { buildMessage, CHANNELS, defaultFields, MESSAGE_TYPES, messageText, postLength, TONES, type MessageInput } from "./maintenance-message";
import { buildMaintenancePage, contrast, LAYOUTS, retryAfter, serverSnippets, textOn, type PageInput } from "./maintenance-page";
import { checkTarget, createRateLimiter, describeCheck } from "./site-check";
import { allowedDowntime, formatDowntime, formatPercent, parseNumber, uptimeFromDowntime } from "./uptime-math";
import { formatTime, formatWindow, toFields, toInstant, zoneName } from "./window";

const message: MessageInput = {
  type: "planned", channel: "banner", tone: "plain", app: "Acme", affected: "The dashboard and API.",
  date: "2026-11-24", time: "02:00", timeZone: "UTC", durationMinutes: 60, extraMinutes: 60, updateMinutes: 30, link: "",
};

describe("time windows", () => {
  it("keeps the typed clock time in the chosen zone", () => {
    expect(toInstant({ date: "2026-11-24", time: "02:00", timeZone: "Asia/Jakarta" })?.toISOString()).toBe("2026-11-23T19:00:00.000Z");
    expect(toInstant({ date: "2026-07-01", time: "09:30", timeZone: "America/New_York" })?.toISOString()).toBe("2026-07-01T13:30:00.000Z");
    expect(toInstant({ date: "2026-12-01", time: "09:30", timeZone: "America/New_York" })?.toISOString()).toBe("2026-12-01T14:30:00.000Z");
  });
  it("rejects missing and impossible dates", () => {
    for (const date of ["", "2026-02-30", "0001-01-01", "abc"]) expect(toInstant({ date, time: "02:00", timeZone: "UTC" })).toBeNull();
    expect(toInstant({ date: "2026-02-03", time: "", timeZone: "UTC" })).toBeNull();
    expect(toInstant({ date: "2026-02-03", time: "25:00", timeZone: "UTC" })).toBeNull();
    expect(toInstant({ date: "2026-02-03", time: "02:00", timeZone: "Nope/Zone" })).toBeNull();
  });
  it("formats windows within a day, across midnight and across a clock change", () => {
    const d = (iso: string) => new Date(iso);
    expect(formatWindow(d("2026-11-24T02:00Z"), d("2026-11-24T03:00Z"), "UTC", false)).toBe("24 Nov, 02:00 to 03:00 UTC");
    expect(formatWindow(d("2026-11-24T23:00Z"), d("2026-11-25T01:00Z"), "UTC", true)).toBe("Tuesday 24 November, 23:00 to Wednesday 25 November, 01:00 UTC");
    expect(formatWindow(d("2026-11-01T05:00Z"), d("2026-11-01T07:00Z"), "America/New_York", false)).toBe("1 Nov, 01:00 EDT to 02:00 EST");
    expect(formatTime(d("2026-11-25T01:00Z"), "UTC", d("2026-11-24T23:00Z"))).toBe("01:00 UTC on 25 Nov");
  });
  it("names zones people recognise", () => {
    const jan = new Date("2026-01-10T00:00Z");
    expect(zoneName(jan, "UTC")).toBe("UTC");
    expect(zoneName(jan, "America/New_York")).toBe("EST");
    expect(zoneName(jan, "Asia/Jakarta")).toBe("UTC+7");
    expect(zoneName(jan, "Asia/Kolkata")).toBe("UTC+5:30");
  });
  it("round-trips fields", () => {
    const at = new Date("2026-03-05T21:45:00Z");
    expect(toInstant({ ...toFields(at, "Australia/Sydney"), timeZone: "Australia/Sydney" })).toEqual(at);
  });
});

describe("maintenance messages", () => {
  const variants: Partial<MessageInput>[] = [
    {}, { app: "", affected: "" }, { affected: "" }, { app: "" }, { date: "", time: "" }, { link: "status.acme.com" },
    { durationMinutes: 1440, extraMinutes: 15 }, { app: "  Acme \n Labs ", affected: "  our   API " }, { timeZone: "Asia/Jakarta" },
  ];
  for (const [type] of MESSAGE_TYPES) for (const [channel] of CHANNELS) for (const [tone] of TONES) {
    it(`${type} / ${channel} / ${tone} reads cleanly`, () => {
      for (const variant of variants) {
        const built = buildMessage({ ...message, type, channel, tone, ...variant });
        const text = messageText(built, channel);
        expect(built.body.length).toBeGreaterThan(30);
        expect(Boolean(built.heading)).toBe(channel === "email" || channel === "status");
        expect(text).not.toMatch(/undefined|null|NaN|Invalid| {2}|\.\.|,,| [.,]|\n{3}|\ban? an?\b|\bThe the\b/);
        expect(built.body).toMatch(/^[A-Z]/);
        for (const sentence of built.body.split(/(?<=[.!?])\s+/)) expect(sentence).toMatch(/^[A-Z[h]/);
      }
    });
  }
  it("fills in the details", () => {
    expect(buildMessage(message).body).toBe("Planned maintenance on 24 Nov, 02:00 to 03:00 UTC. The dashboard and API will be unavailable for up to an hour.");
    const email = buildMessage({ ...message, channel: "email", link: "status.acme.com" });
    expect(email.heading).toBe("Scheduled maintenance: 24 Nov, 02:00 to 03:00 UTC");
    expect(email.body).toContain("Live updates: https://status.acme.com\n\nThe Acme team");
  });
  it("drops links that aren't web addresses", () => {
    expect(buildMessage({ ...message, link: "javascript:alert(1)" }).body).not.toContain("javascript");
  });
  it("keeps social posts within the X limit for normal names", () => {
    for (const [type] of MESSAGE_TYPES) for (const [tone] of TONES) {
      const body = buildMessage({ ...message, type, tone, channel: "x", link: "https://status.acme.com" }).body;
      expect(postLength(body)).toBeLessThanOrEqual(280);
    }
  });
  it("picks sensible default times", () => {
    const now = Date.parse("2026-12-31T14:07:00Z");
    expect(defaultFields("planned", now, 60, "UTC")).toEqual({ date: "2027-01-01", time: "02:00" });
    expect(defaultFields("outage", now, 60, "UTC")).toEqual({ date: "2026-12-31", time: "14:05" });
    expect(defaultFields("finished", now, 60, "UTC")).toEqual({ date: "2026-12-31", time: "13:05" });
  });
});

describe("maintenance page", () => {
  const page: PageInput = {
    layout: "plain", name: "Acme", heading: "Down for maintenance", message: "Back soon.", accent: "#1a7a4a",
    date: "2026-11-24", time: "03:00", timeZone: "UTC", link: "status.acme.com",
  };
  it("escapes everything the visitor typed", () => {
    const attack = `"><script>alert(1)</script><img src=x onerror='x'>&`;
    for (const [layout] of LAYOUTS) {
      const html = buildMaintenancePage({ ...page, layout, name: attack, heading: attack, message: attack, accent: `red}</style>${attack}`, link: `https://a.com/${attack}`, timeZone: attack });
      expect(html).not.toContain("alert(1)</script>");
      expect(html).not.toContain("<img");
      expect(html.match(/<\/style>/g)).toHaveLength(1);
      expect(html.match(/<script>/g)).toBeNull();
      expect(html).toContain("&lt;script&gt;");
    }
  });
  it("only links to web addresses", () => {
    expect(buildMaintenancePage({ ...page, link: "javascript:alert(1)" })).not.toContain("<a ");
    expect(buildMaintenancePage(page)).toContain('<a href="https://status.acme.com">status.acme.com</a>');
  });
  it("makes three different complete pages, with or without details", () => {
    const all = LAYOUTS.map(([layout]) => buildMaintenancePage({ ...page, layout }));
    expect(new Set(all).size).toBe(3);
    for (const html of all) {
      expect(html).toMatch(/^<!doctype html>/);
      expect(html).toContain("Tuesday 24 November, 03:00 UTC</time>");
      expect(html).not.toMatch(/undefined|null|https?:\/\/(?!status\.acme\.com)/);
    }
    for (const [layout] of LAYOUTS) {
      const bare = buildMaintenancePage({ layout, name: "", heading: "", message: "", accent: "", link: "", date: "", time: "", timeZone: "UTC" });
      expect(bare).toContain("<h1>We&#39;re down for maintenance</h1>");
      expect(bare).not.toMatch(/undefined|null|false|<time|<script|<a |class="foot"|<dl/);
    }
  });
  it("keeps text readable on any accent", () => {
    for (const c of ["#ffffff", "#000000", "#e8500a", "#777777", "#ffee00", "#1a7a4a"]) expect(contrast(c, textOn(c))).toBeGreaterThanOrEqual(4.5);
  });
  it("puts Retry-After in every server snippet", () => {
    expect(retryAfter(page)).toBe("Tue, 24 Nov 2026 03:00:00 GMT");
    expect(retryAfter({ ...page, date: "" })).toBe("3600");
    for (const s of serverSnippets("3600")) {
      expect(s.code).toMatch(/Retry-After"?[:,]? "3600"/);
      expect(s.code).toContain("503");
      expect(s.code).toContain("no-store");
    }
  });
  it("matches every path except the page itself in the Next.js snippet", () => {
    const source = serverSnippets("3600").find((s) => s.id === "next")!.code.match(/matcher: ("[^"]+")/)![1];
    const re = new RegExp(`^${JSON.parse(source)}$`);
    for (const path of ["/", "/pricing", "/api/x", "/maintenance.html/x"]) expect(re.test(path)).toBe(true);
    expect(re.test("/maintenance.html")).toBe(false);
  });
});

describe("uptime maths", () => {
  it("gives the allowed downtime", () => {
    expect(formatDowntime(allowedDowntime(99.9, "month"))).toBe("43m 12s");
    expect(formatDowntime(allowedDowntime(99.9, "day"))).toBe("1m 26s");
    expect(formatDowntime(allowedDowntime(99, "year"))).toBe("3d 15h 36m");
    expect(formatDowntime(allowedDowntime(99.99, "month"))).toBe("4m 19s");
    expect(formatDowntime(allowedDowntime(99.999, "day"))).toBe("0.86s");
    expect(formatDowntime(allowedDowntime(99.999, "week"))).toBe("6.05s");
    expect(formatDowntime(allowedDowntime(100, "year"))).toBe("0s");
    expect(formatDowntime(allowedDowntime(0, "year"))).toBe("365d");
  });
  it("goes the other way", () => {
    expect(formatPercent(uptimeFromDowntime(43.2 * 60, "month"))).toBe("99.9%");
    expect(formatPercent(uptimeFromDowntime(0, "day"))).toBe("100%");
    expect(formatPercent(uptimeFromDowntime(1, "year"))).toBe("99.9999%");
    expect(formatPercent(uptimeFromDowntime(86_400, "day"))).toBe("0%");
  });
  it("reads numbers as people type them", () => {
    expect(parseNumber("99.9%", 100)).toBe(99.9);
    expect(parseNumber(" 99,95 ", 100)).toBe(99.95);
    for (const bad of ["", ".", "abc", "101", "-1", "1e3", "9 9"]) expect(parseNumber(bad, 100)).toBeNull();
  });
});

describe("website check", () => {
  const url = "https://acme.com";
  const probe = (p: object) => describeCheck(url, { outcome: "down", statusCode: null, responseTimeMs: 100, reason: null, ...p });
  it("accepts public web addresses only", () => {
    expect(checkTarget("acme.com")).toEqual({ url });
    for (const bad of [undefined, 5, "", "localhost", "ftp://acme.com", "file:///etc/passwd", "a b.com", "https://u:p@acme.com/x", "acme.com:22", "a".repeat(3000) + ".com"]) {
      expect(checkTarget(bad)).toHaveProperty("error");
    }
  });
  it("sorts results into up, slow and down", () => {
    expect(probe({ outcome: "up", statusCode: 200 })?.verdict).toBe("up");
    expect(probe({ outcome: "up", statusCode: 200, responseTimeMs: 3200 })?.verdict).toBe("slow");
    expect(probe({ outcome: "up", statusCode: 403 })?.detail).toContain("refused access");
    expect(probe({ statusCode: 500, reason: "HTTP 500" })?.detail).toContain("HTTP 500");
    expect(probe({ statusCode: 404, reason: "HTTP 404" })?.title).toContain("wasn't found");
    expect(probe({ reason: "domain not found" })?.detail).toContain("could not be found");
    expect(probe({ reason: "connection failed" })?.detail).toContain("connection failed");
    expect(probe({ outcome: "blocked" })).toBeNull();
  });
  it("limits by key and resets", () => {
    const allow = createRateLimiter(2, 1000, 3);
    expect([allow("a", 0), allow("a", 1), allow("a", 2), allow("b", 2)]).toEqual([true, true, false, true]);
    expect(allow("a", 1001)).toBe(true);
    for (const k of ["c", "d", "e", "f"]) expect(allow(k, 5)).toBe(true);
  });
});
