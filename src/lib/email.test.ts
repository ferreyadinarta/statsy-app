import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { send, batchSend } = vi.hoisted(() => ({ send: vi.fn(), batchSend: vi.fn() }));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
    batch = { send: batchSend };
  },
}));

import {
  EmailRejectedError,
  sendCertificateEmail,
  sendIncidentNotification,
  sendOwnerStatusAlert,
  sendSignupConfirmationEmail,
  sendSubscriberStatusChangeAlert,
  sendTrialEndingEmail,
  sendTrialStartedEmail,
  sendWeeklyDigestEmail,
} from "./email";

const ok = { data: { id: "1" }, error: null, headers: {} };
const fail = (statusCode: number | null, name: string) => ({ data: null, error: { statusCode, name, message: "Can't send to owner@example.com" }, headers: {} });
let errors: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.useFakeTimers();
  send.mockReset().mockResolvedValue(ok);
  batchSend.mockReset().mockResolvedValue({ data: { data: [], errors: [] }, error: null, headers: {} });
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  errors.mockRestore();
});

async function run<T>(promise: Promise<T>): Promise<T> {
  promise.catch(() => {});
  await vi.runAllTimersAsync();
  return promise;
}

const outage = { to: "owner@example.com", serviceName: "API", newStatus: "outage" as const, pageSlug: "acme", pageName: "Acme" };
const html = () => String(send.mock.calls.at(-1)![0].html);

describe("delivery", () => {
  it("retries a 429 with the same idempotency key", async () => {
    send.mockResolvedValueOnce(fail(429, "rate_limit_exceeded"));
    await run(sendOwnerStatusAlert(outage));
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0][1].idempotencyKey).toBe(send.mock.calls[1][1].idempotencyKey);
    expect(errors).not.toHaveBeenCalled();
  });

  it("treats a returned error as a failure and never logs the address", async () => {
    send.mockResolvedValue(fail(422, "validation_error"));
    await expect(run(sendOwnerStatusAlert(outage))).rejects.toThrow("validation_error");
    expect(send).toHaveBeenCalledOnce();
    expect(JSON.stringify(errors.mock.calls)).not.toContain("owner@example.com");
  });

  it("stops retrying when Resend stays down, and never retries a used-up quota", async () => {
    send.mockResolvedValue(fail(503, "application_error"));
    await expect(run(sendOwnerStatusAlert(outage))).rejects.toThrow();
    expect(send).toHaveBeenCalledTimes(4);
    send.mockReset().mockResolvedValue(fail(429, "daily_quota_exceeded"));
    await expect(run(sendOwnerStatusAlert(outage))).rejects.toThrow();
    expect(send).toHaveBeenCalledOnce();
  });

  it("returns the error to signup instead of throwing after the account exists", async () => {
    send.mockResolvedValue(fail(422, "validation_error"));
    const result = await run(sendSignupConfirmationEmail({ to: "a@b.co", confirmLink: "https://x" }));
    expect(result.error?.name).toBe("validation_error");
  });
});

describe("subscriber mail", () => {
  const to = Array.from({ length: 250 }, (_, i) => `u${i}@example.com`);
  const incident = {
    to,
    pageSlug: "acme",
    pageName: "Acme",
    incidentTitle: "Slow",
    incidentStatus: "investigating",
    incidentMessage: "",
    unsubscribeTokens: Object.fromEntries(to.map((email, i) => [email, `tok${i}-`])),
    isPro: false,
  };

  it("sends spaced batches with each person's own unsubscribe link", async () => {
    const times: number[] = [];
    batchSend.mockImplementation(async () => {
      times.push(Date.now());
      return { data: { data: [], errors: [] }, error: null, headers: {} };
    });
    expect(await run(sendIncidentNotification(incident))).toEqual({ sent: 250, failed: 0 });
    expect(batchSend.mock.calls.map(([emails]) => emails.length)).toEqual([100, 100, 50]);
    expect(times[1] - times[0]).toBeGreaterThanOrEqual(500);
    const last = batchSend.mock.calls[2][0][49];
    expect(last.to).toBe("u249@example.com");
    expect(last.html).toContain("token=tok249-");
    expect(last.html).not.toContain("token=tok248-");
  });

  it("counts failed batches and single bad addresses", async () => {
    batchSend
      .mockResolvedValueOnce(fail(422, "validation_error"))
      .mockResolvedValueOnce({ data: { data: [], errors: [{ index: 3, message: "bad" }] }, error: null, headers: {} });
    expect(await run(sendIncidentNotification(incident))).toEqual({ sent: 149, failed: 101 });
  });

  it("says how long the outage lasted, with a readable tagged footer", async () => {
    await run(sendSubscriberStatusChangeAlert({ ...outage, newStatus: "operational", subscribers: [{ email: "a@b.co", token: "t" }], isPro: false, downtimeMs: 65 * 60_000 }));
    const [email] = batchSend.mock.calls[0][0];
    expect(email.subject).toContain("back up after 1 hour 5 minutes");
    expect(email.html).toContain("https://statsy.page?utm_source=email&amp;utm_medium=powered_by");
    expect(email.html).not.toContain("dashboard");
    expect(email.html).not.toMatch(/#8a8070|(?<!background:)#e8500a|color:#c4bfb4/);
  });
});

describe("owner alerts", () => {
  const filledButtons = () => html().match(/<a [^>]*display:inline-block;background/g) ?? [];

  it("has one filled button, and links slow services as slow", async () => {
    await run(sendOwnerStatusAlert(outage));
    expect(filledButtons()).toHaveLength(1);
    expect(html()).toContain('href="https://statsy.page/dashboard/acme?incident=API"');
    await run(sendOwnerStatusAlert({ ...outage, newStatus: "degraded" }));
    expect(html()).toContain("?incident=API&amp;state=slow");
  });

  it("says when an outage is during maintenance", async () => {
    await run(sendOwnerStatusAlert({ ...outage, inMaintenance: true }));
    expect(html()).toContain("during scheduled maintenance");
  });

  it("asks to resolve an open incident after recovery", async () => {
    await run(sendOwnerStatusAlert({ ...outage, newStatus: "operational", downtimeMs: 14 * 60_000, hasOpenIncident: true }));
    expect(send.mock.calls[0][0].subject).toBe("✓ Recovered: API is back up after 14 minutes");
    expect(html()).toContain("Resolve the incident");
    expect(html()).toContain('href="https://statsy.page/dashboard/acme"');
    await run(sendOwnerStatusAlert({ ...outage, newStatus: "operational" }));
    expect(html()).toContain("Open dashboard");
    expect(html()).toContain("is back up.");
  });
});

describe("trial emails", () => {
  it("only names a price it knows", async () => {
    await run(sendTrialStartedEmail({ to: "a@b.co" }));
    expect(html()).not.toMatch(/\$\d/);
    await run(sendTrialEndingEmail({ to: "a@b.co", daysLeft: 3 }));
    expect(html()).not.toMatch(/\$\d/);
    await run(sendTrialEndingEmail({ to: "a@b.co", daysLeft: 3, interval: "year" }));
    expect(html()).toContain("$144/yr");
    await run(sendTrialStartedEmail({ to: "a@b.co", interval: "month" }));
    expect(html()).toContain("$15/mo");
  });
});

describe("weekly digest", () => {
  const service = { name: "API", status: "operational" as const, uptimePct: 100, measuredDays: 7, avgResponseMs: 100 };
  const page = { name: "Acme", slug: "acme", services: [service], incidentCount: 0, outageCount: 0, downtimeMs: 0 };
  const digest = async (...pages: (typeof page)[]) => {
    await run(sendWeeklyDigestEmail({ to: "a@b.co", pages, unsubscribeUrl: "https://u" }));
    return { subject: String(send.mock.calls.at(-1)![0].subject), html: html() };
  };

  it("reports outages and never calls that week incident-free", async () => {
    const mail = await digest({ ...page, outageCount: 2, downtimeMs: 65 * 60_000 });
    expect(mail.subject).toBe("Weekly report: 2 outages this week, 1 hour 5 minutes of downtime");
    expect(mail.html).toContain("2 outages, 1 hour 5 minutes of downtime");
    expect(mail.html).not.toContain("No incidents");
    // Failed checks, but the outage table is missing.
    expect((await digest({ ...page, services: [{ ...service, uptimePct: 97 }] })).html).not.toContain("No incidents");
    expect((await digest(page)).html).toContain("No incidents");
  });

  it("makes no weekly claim from a few measured days", async () => {
    const mail = await digest({ ...page, services: [{ ...service, measuredDays: 2 }] });
    expect(mail.subject).toBe("Weekly report: All systems operational right now");
  });

  it("links to the page when there is only one", async () => {
    expect((await digest(page)).html).toContain('href="https://statsy.page/dashboard/acme"');
    expect((await digest(page, { ...page, slug: "beta" })).html).toContain('href="https://statsy.page/dashboard"');
  });
});

describe("scheduled email", () => {
  const trial = { to: "owner@example.com", daysLeft: 3, idempotencyKey: "trial-reminder/u1/2026-12-31/3" };

  it("uses the given key and accepts that another run already sent it", async () => {
    send.mockResolvedValue(fail(409, "invalid_idempotent_request"));
    await run(sendTrialEndingEmail(trial));
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0][1].idempotencyKey).toBe(trial.idempotencyKey);
    expect(errors).not.toHaveBeenCalled();
  });

  it("tells a refusal from an unknown outcome", async () => {
    send.mockResolvedValue(fail(429, "daily_quota_exceeded"));
    await expect(run(sendTrialEndingEmail(trial))).rejects.toBeInstanceOf(EmailRejectedError);
    for (const unknown of [fail(null, "application_error"), fail(500, "internal_server_error"), fail(409, "concurrent_idempotent_requests")]) {
      send.mockResolvedValue(unknown);
      await expect(run(sendTrialEndingEmail(trial))).rejects.not.toBeInstanceOf(EmailRejectedError);
    }
  });

  it("only says tomorrow when that is true", async () => {
    await run(sendTrialEndingEmail({ ...trial, daysLeft: 0 }));
    expect(send.mock.calls[0][0].subject).toBe("Your Statsy Pro trial ends in less than a day");
    await run(sendTrialEndingEmail({ ...trial, daysLeft: 1 }));
    expect(html()).toContain("Your trial ends tomorrow");
  });

  it("lists every certificate and escapes names", async () => {
    const warning = { host: "acme.com", services: ["<b>API</b>"], daysLeft: 1, expiresAt: new Date("2027-01-02T00:00:00Z") };
    await run(sendCertificateEmail({ to: "owner@example.com", warnings: [warning] }));
    expect(send.mock.calls[0][0].subject).toBe("The SSL certificate for acme.com expires in 1 day");
    expect(html()).toContain("&lt;b&gt;API&lt;/b&gt;");
    expect(html()).toContain("Jan 2, 2027");
    await run(sendCertificateEmail({ to: "owner@example.com", warnings: [{ ...warning, daysLeft: 0 }] }));
    expect(send.mock.calls[1][0].subject).toContain("has expired");
    await run(sendCertificateEmail({ to: "owner@example.com", warnings: [warning, { ...warning, host: "b.com" }] }));
    expect(send.mock.calls[2][0].subject).toBe("2 SSL certificates need renewing");
  });
});
