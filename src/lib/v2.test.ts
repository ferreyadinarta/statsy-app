import { describe, expect, it } from "vitest";
import { escapeHtml, scriptJson } from "./html";
import { activationStage, dueStep } from "./lifecycle";
import { formatDowntime, totalDowntimeMs } from "./outages";
import { getOverallStatus, toBadgeStatus } from "./overall-status";
import { resolvePlan } from "./plan-shared";
import { nameFromUrl, normalizeUrl, slugError } from "./slug";
import { buildUptime, chartDays, uptimeSpan } from "./uptime";

describe("url helpers", () => {
  it("accepts bare domains and rejects non-web input", () => {
    expect(normalizeUrl(" acme.com ")).toBe("https://acme.com");
    expect(normalizeUrl("http://acme.com/health?x=1")).toBe("http://acme.com/health?x=1");
    for (const bad of ["", "acme", "two words.com", "ftp://acme.com", "javascript:alert(1)"]) {
      expect(normalizeUrl(bad)).toBeNull();
    }
  });
  it("names a page from its address", () => {
    expect(nameFromUrl("https://www.latimer-tuition.co.uk/")).toBe("Latimer Tuition");
    expect(nameFromUrl("https://api.acme.com")).toBe("Acme");
    expect(nameFromUrl("https://my-app.vercel.app")).toBe("My App");
  });
  it("blocks reserved and malformed slugs", () => {
    expect(slugError("acme")).toBeNull();
    for (const bad of ["login", "ab", "-acme", "a'b;c"]) expect(slugError(bad)).toBeTruthy();
  });
});

describe("overall status", () => {
  it("never says operational during an open incident", () => {
    expect(getOverallStatus([], true)).toBe("incident");
    expect(getOverallStatus([{ status: "operational" }], true)).toBe("incident");
    expect(getOverallStatus([{ status: "outage" }], true)).toBe("outage");
    expect(getOverallStatus([], false)).toBe("empty");
    expect(toBadgeStatus("incident")).toBe("degraded");
  });
});

describe("uptime", () => {
  const today = new Date("2026-12-31T10:00:00Z");
  const row = { service_id: "a", day: "2026-12-31", checks: 288, failures: 0, response_ms_total: 28800 };
  it("only claims the days it measured", () => {
    const { a } = buildUptime([row], 90, today);
    expect(uptimeSpan(a)).toBe("uptime today");
    const { a: two } = buildUptime([row, { ...row, day: "2026-12-30" }], 90, today);
    expect(uptimeSpan(two)).toBe("uptime over 2 days");
    const { a: old } = buildUptime([{ ...row, day: "2026-12-20" }], 90, today);
    expect(uptimeSpan(old)).toBe("uptime over 1 day");
  });
  it("shows the full row and marks quiet days before measuring began", () => {
    const { a } = buildUptime([{ ...row, day: "2026-12-29" }, row], 10, today);
    const incident = {
      created_at: "2026-12-26T08:00:00Z", status: "resolved",
      incident_updates: [{ created_at: "2026-12-27T01:00:00Z" }],
    };
    const chart = chartDays(a.days, "2026-12-24T12:00:00Z", [incident]);
    expect(chart).toHaveLength(10);
    // Not before the service existed, not on incident days, not in gaps after measuring began.
    expect(chart.filter((d) => d.quiet).map((d) => d.day)).toEqual(["2026-12-24", "2026-12-25", "2026-12-28"]);
    expect(chart.filter((d) => d.uptime !== null)).toHaveLength(2);
    const open = chartDays(a.days, "2026-12-24T12:00:00Z", [{ ...incident, status: "monitoring" }]);
    expect(open.filter((d) => d.quiet)).toHaveLength(2);
  });
  it("keeps days without checks unknown", () => {
    const { a } = buildUptime([row], 7, today);
    expect(a.days).toHaveLength(7);
    expect(a.days[0]).toEqual({ day: "2026-12-25", uptime: null });
    expect(a.days[6].uptime).toBe(100);
    expect(a.avgResponseMs).toBe(100);
  });
  it("never rounds an imperfect record up to 100", () => {
    const { a } = buildUptime([{ ...row, checks: 100000, failures: 1 }], 7, today);
    expect(a.uptimePct).toBe(99.99);
  });
  it("ignores rows outside the window and handles total downtime", () => {
    expect(buildUptime([{ ...row, day: "2026-12-01" }], 7, today)).toEqual({});
    const { a } = buildUptime([{ ...row, failures: 288, response_ms_total: 0 }], 7, today);
    expect(a.uptimePct).toBe(0);
    expect(a.avgResponseMs).toBeNull();
  });
});

describe("lifecycle emails", () => {
  const now = Date.parse("2026-12-31T00:00:00Z");
  const daysAgo = (n: number) => new Date(now - n * 86400000).toISOString();
  it("sends each step once and never emails old accounts", () => {
    expect(dueStep(daysAgo(0.5), {}, now)).toBeNull();
    expect(dueStep(daysAgo(2), {}, now)).toBe("activation_1");
    expect(dueStep(daysAgo(2), { activation_1: "x" }, now)).toBeNull();
    expect(dueStep(daysAgo(5), { activation_1: "x" }, now)).toBe("activation_2");
    expect(dueStep(daysAgo(200), {}, now)).toBeNull();
  });
  it("finds the step a user is stuck on", () => {
    expect(activationStage([])).toBe("no_page");
    expect(activationStage([{ services: [] }])).toBe("no_service");
    expect(activationStage([{ services: [{ monitor_url: null }] }])).toBe("no_monitor");
    expect(activationStage([{ services: [{ monitor_url: "https://a.com" }] }])).toBeNull();
  });
});

describe("escaping", () => {
  it("neutralizes markup in names", () => {
    expect(escapeHtml(`<img src=x onerror="a">`)).not.toMatch(/[<>"]/);
    expect(scriptJson({ n: "</script>" })).not.toContain("</script>");
  });
});

describe("downtime", () => {
  it("reads naturally", () => {
    const text = (minutes: number) => formatDowntime(minutes * 60_000);
    expect(text(0.5)).toBe("under a minute");
    expect(text(1)).toBe("1 minute");
    expect(text(14.9)).toBe("14 minutes");
    expect(text(60)).toBe("1 hour");
    expect(text(65)).toBe("1 hour 5 minutes");
    expect(text(26 * 60)).toBe("1 day 2 hours");
  });
  it("only counts the part inside the window", () => {
    const at = (h: number) => new Date(h * 3600000).toISOString();
    const outages = [{ started_at: at(1), ended_at: at(5) }, { started_at: at(9), ended_at: null }];
    expect(totalDowntimeMs(outages, 4 * 3600000, 10 * 3600000)).toBe(2 * 3600000);
  });
});

describe("plan", () => {
  const now = new Date("2026-12-31T00:00:00Z");
  const sub = (status: string, daysLeft: number, plan = "pro") =>
    ({ plan, status, current_period_end: new Date(now.getTime() + daysLeft * 86400000).toISOString() });
  it("keeps Pro through trials, paid-up cancellations and seven days of grace", () => {
    expect(resolvePlan(null, now)).toBe("free");
    expect(resolvePlan(sub("active", 5), now)).toBe("pro");
    expect(resolvePlan(sub("trialing", 5), now)).toBe("pro");
    expect(resolvePlan(sub("cancelled", 1, "free"), now)).toBe("pro");
    expect(resolvePlan(sub("cancelled", -1), now)).toBe("free");
    expect(resolvePlan(sub("past_due", -6), now)).toBe("pro");
    expect(resolvePlan(sub("past_due", -8), now)).toBe("free");
    expect(resolvePlan(sub("paused", 5), now)).toBe("free");
  });
});
