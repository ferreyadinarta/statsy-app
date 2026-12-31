import { PLAN_LIMITS } from "./plan-shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { certificateHost, checkCertificate, daysLeft, runCertificateChecks, warningStage, type Certificate } from "./certificates";
import { runJob } from "./cron";
import { EmailRejectedError } from "./email";
import { fetchAll, sendOnce, tallyEach } from "./send-once";
import { runTrialReminders, trialStep } from "./trial-reminders";
import { isoWeek, runWeeklyDigest } from "./weekly-digest";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse("2026-12-28T09:00:00Z");
const options = (now = NOW, dryRun = false) => ({ now, deadline: Date.now() + 60_000, dryRun });

type Meta = Record<string, unknown>;

// Tables answer every query with their rows. Auth merges top-level keys and drops nulls, like Supabase.
function fakeDb(tables: Record<string, unknown[]>, users: Record<string, Meta>) {
  const updateUserById = vi.fn(async (id: string, { app_metadata }: { app_metadata: Meta }) => {
    const merged = { ...users[id], ...app_metadata };
    users[id] = Object.fromEntries(Object.entries(merged).filter(([, v]) => v !== null));
    return { data: {}, error: null as unknown };
  });
  const getUserById = vi.fn(async (id: string) =>
    ({ data: { user: { id, email: `${id}@example.com`, app_metadata: { ...users[id] } } }, error: null }));
  const from = (table: string) => {
    const query: unknown = new Proxy({}, {
      get: (_, method) => method === "then"
        ? (resolve: (r: unknown) => void) => resolve({ data: tables[table] ?? [], error: null })
        : () => query,
    });
    return query;
  };
  const db = { from, auth: { admin: { getUserById, updateUserById } } } as unknown as SupabaseClient;
  return { db, users, updateUserById };
}

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", "secret");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("sendOnce", () => {
  const prepare = (send: () => Promise<unknown>) => () => ({ mark: "new", send });

  it("marks before sending and keeps every other key", async () => {
    const { db, users } = fakeDb({}, { u1: { lifecycle: { activation_1: "x" }, email_opt_out: true, provider: "email" } });
    let markedFirst = false;
    const outcome = await sendOnce(db.auth.admin, "u1", "job", prepare(async () => { markedFirst = users.u1.job === "new"; }));
    expect(outcome).toBe("sent");
    expect(markedFirst).toBe(true);
    expect(users.u1).toEqual({ lifecycle: { activation_1: "x" }, email_opt_out: true, provider: "email", job: "new" });
  });

  it("doesn't undo an opt-out saved while it was running", async () => {
    const { db, users } = fakeDb({}, { u1: {} });
    await sendOnce(db.auth.admin, "u1", "job", async () => {
      users.u1 = { email_opt_out: true };
      return { mark: "new", send: async () => {} };
    });
    expect(users.u1).toEqual({ email_opt_out: true, job: "new" });
  });

  it("restores the old mark only when the email was certainly refused", async () => {
    const { db, users } = fakeDb({}, { u1: { job: "old" }, u2: {}, u3: { job: "old" } });
    const refuse = prepare(async () => { throw new EmailRejectedError("no"); });
    expect(await sendOnce(db.auth.admin, "u1", "job", refuse)).toBe("failed");
    expect(await sendOnce(db.auth.admin, "u2", "job", refuse)).toBe("failed");
    expect(await sendOnce(db.auth.admin, "u3", "job", prepare(async () => { throw new Error("timeout"); }))).toBe("failed");
    expect(users).toEqual({ u1: { job: "old" }, u2: {}, u3: { job: "new" } });
  });

  it("doesn't send when the mark can't be saved", async () => {
    const { db, updateUserById } = fakeDb({}, { u1: {} });
    updateUserById.mockResolvedValueOnce({ data: {}, error: { message: "down" } });
    const send = vi.fn();
    expect(await sendOnce(db.auth.admin, "u1", "job", prepare(send))).toBe("failed");
    expect(send).not.toHaveBeenCalled();
  });

  it("counts failures and whoever the deadline left out", async () => {
    const fn = async (n: number) => { if (n === 2) throw new Error("x"); return "sent"; };
    expect(await tallyEach([1, 2, 3], 2, Date.now() + 1000, fn)).toEqual({ sent: 2, failed: 1 });
    expect(await tallyEach([1, 2, 3], 2, Date.now() - 1, fn)).toEqual({ out_of_time: 3 });
  });

  it("reads past the 1000 row limit and throws on errors", async () => {
    const all = Array.from({ length: 1500 }, (_, i) => i);
    expect(await fetchAll(async (a, b) => ({ data: all.slice(a, b + 1), error: null }))).toHaveLength(1500);
    await expect(fetchAll(async () => ({ data: null, error: { code: "x" } }))).rejects.toThrow();
  });
});

describe("weekly digest", () => {
  const page = (user: string, extra = {}) => ({
    id: `page-${user}`, name: "Acme", slug: "acme", user_id: user, incidents: [],
    services: [{ id: `service-${user}`, name: "API", status: "operational" }], ...extra,
  });
  const measured = { days: [], uptimePct: 100, avgResponseMs: 90, measuredDays: 7 };
  const deps = (send = vi.fn(async (_: { to: string; idempotencyKey?: string }) => {})) => ({
    send,
    loadUptime: async (ids: string[]) => Object.fromEntries(ids.filter((id) => !id.includes("manual")).map((id) => [id, measured])),
    loadOutages: async () => [],
  });

  it("uses ISO weeks across a new year", () => {
    expect(isoWeek(Date.parse("2026-12-28T00:00:00Z"))).toBe("2026-W53");
    expect(isoWeek(Date.parse("2027-01-03T23:59:59Z"))).toBe("2026-W53");
    expect(isoWeek(Date.parse("2027-01-04T00:00:00Z"))).toBe("2027-W01");
    expect(isoWeek(Date.parse("2024-12-30T09:00:00Z"))).toBe("2025-W01");
  });

  it("sends once per week, however often it runs", async () => {
    const { db, users } = fakeDb({ status_pages: [page("u1")] }, { u1: { lifecycle: { a: 1 } } });
    const d = deps();
    expect(await runWeeklyDigest(db, options(), d)).toEqual({ sent: 1 });
    expect(await runWeeklyDigest(db, options(NOW + 6 * DAY), d)).toEqual({ already_sent: 1 });
    expect(await runWeeklyDigest(db, options(NOW + 7 * DAY), d)).toEqual({ sent: 1 });
    expect(d.send.mock.calls.map(([e]) => e.idempotencyKey)).toEqual(["weekly-digest/u1/2026-W53", "weekly-digest/u1/2027-W01"]);
    expect(users.u1).toEqual({ lifecycle: { a: 1 }, weekly_digest: "2027-W01" });
  });

  it("skips empty, unmeasured and opted-out owners", async () => {
    const { db, users } = fakeDb({
      status_pages: [page("empty", { services: [] }), page("manual"), page("out"), page("news", { id: "p", services: [{ id: "manual-2", name: "Shop", status: "operational" }], incidents: [{ id: "i" }] })],
    }, { empty: {}, manual: {}, out: { email_opt_out: true }, news: {} });
    const d = deps();
    expect(await runWeeklyDigest(db, options(), d)).toEqual({ nothing_to_report: 1, opted_out: 1, sent: 1 });
    expect(d.send.mock.calls.map(([e]) => e.to)).toEqual(["news@example.com"]);
    expect(users.manual).toEqual({});
  });

  it("retries only the refused one after a partial failure", async () => {
    const { db } = fakeDb({ status_pages: [page("u1"), page("u2")] }, { u1: {}, u2: {} });
    const send = vi.fn(async ({ to }: { to: string }) => {
      if (to.startsWith("u1") && send.mock.calls.length <= 2) throw new EmailRejectedError("quota");
    });
    expect(await runWeeklyDigest(db, options(), deps(send))).toEqual({ failed: 1, sent: 1 });
    expect(await runWeeklyDigest(db, options(), deps(send))).toEqual({ already_sent: 1, sent: 1 });
  });

  it("dry run counts without sending or saving", async () => {
    const { db, updateUserById } = fakeDb({ status_pages: [page("u1")] }, { u1: {} });
    const d = deps();
    expect(await runWeeklyDigest(db, options(NOW, true), d)).toEqual({ due: 1 });
    expect(d.send).not.toHaveBeenCalled();
    expect(updateUserById).not.toHaveBeenCalled();
  });
});

describe("trial reminders", () => {
  const ends = (days: number) => new Date(NOW + days * DAY).toISOString();

  it("knows which step is due", () => {
    expect(trialStep(ends(3.6), NOW)).toBeNull();
    expect(trialStep(ends(3.5), NOW)).toEqual({ step: 3, daysLeft: 3 });
    expect(trialStep(ends(2), NOW)).toEqual({ step: 3, daysLeft: 2 });
    expect(trialStep(ends(1.5), NOW)?.step).toBe(1);
    expect(trialStep(ends(0.3), NOW)).toEqual({ step: 1, daysLeft: 0 });
    expect(trialStep(ends(0), NOW)).toBeNull();
  });

  it("sends each step once, and again for a new end date", async () => {
    const trial = { user_id: "u1", current_period_end: ends(3) };
    const { db, users } = fakeDb({ subscriptions: [trial] }, { u1: { weekly_digest: "2026-W53" } });
    const send = vi.fn(async (_: { daysLeft: number }) => {});
    expect(await runTrialReminders(db, options(), send)).toEqual({ sent: 1 });
    expect(await runTrialReminders(db, options(), send)).toEqual({ already_sent: 1 });
    expect(await runTrialReminders(db, options(NOW + DAY), send)).toEqual({ already_sent: 1 });
    expect(await runTrialReminders(db, options(NOW + 2 * DAY), send)).toEqual({ sent: 1 });
    expect(await runTrialReminders(db, options(NOW + 2 * DAY), send)).toEqual({ already_sent: 1 });
    trial.current_period_end = ends(10);
    expect(await runTrialReminders(db, options(NOW + 7 * DAY), send)).toEqual({ sent: 1 });
    expect(send.mock.calls.map(([e]) => e.daysLeft)).toEqual([3, 1, 3]);
    expect(users.u1).toEqual({ weekly_digest: "2026-W53", trial_reminder: { ends: "2027-01-07", steps: [3] } });
  });

  it("catches up a day later when the email was refused", async () => {
    const { db } = fakeDb({ subscriptions: [{ user_id: "u1", current_period_end: ends(3) }] }, { u1: {} });
    const send = vi.fn(async (_: { daysLeft: number }) => {}).mockRejectedValueOnce(new EmailRejectedError("quota"));
    expect(await runTrialReminders(db, options(), send)).toEqual({ failed: 1 });
    expect(await runTrialReminders(db, options(NOW + DAY), send)).toEqual({ sent: 1 });
    expect(send.mock.calls[1][0].daysLeft).toBe(2);
  });
});

describe("certificates", () => {
  const cert = (left: number, life = 90): Certificate => ({ validFrom: NOW + (left - life) * DAY, validTo: NOW + left * DAY });

  it("only reads https addresses", () => {
    expect(certificateHost("https://Acme.com/health?t=1")).toBe("acme.com");
    expect(certificateHost("https://acme.com:8443/")).toBe("acme.com:8443");
    expect(certificateHost("http://acme.com")).toBeNull();
    expect(certificateHost("nonsense")).toBeNull();
    expect(certificateHost(null)).toBeNull();
  });

  it("warns at 14, 7, 3 and 1 days and once expired", () => {
    const stage = (left: number) => warningStage(cert(left), NOW);
    expect([15, 14.1, 14, 7.1, 7, 3, 1.1, 1, 0.1, 0, -40].map(stage)).toEqual([null, null, 14, 14, 7, 3, 3, 1, 1, 0, 0]);
    expect(daysLeft(cert(13.2).validTo, NOW)).toBe(14);
    expect(daysLeft(cert(-3).validTo, NOW)).toBe(0);
  });

  it("doesn't nag about certificates that only live a few days", () => {
    expect(warningStage(cert(5, 6.7), NOW)).toBeNull();
    expect(warningStage(cert(0.9, 6.7), NOW)).toBe(1);
    expect(warningStage(cert(14, 45), NOW)).toBe(14);
  });

  it("refuses private addresses and connects to the address it checked", async () => {
    const read = vi.fn(async (_address: string, _target: { hostname: string; port: number }) => cert(5));
    const v4 = (...ips: string[]) => async (_: string, family: 4 | 6) => (family === 4 ? ips : []);
    expect(await checkCertificate("evil.test", v4("93.184.216.34", "10.0.0.5"), read)).toBeNull();
    expect(await checkCertificate("127.0.0.1", v4("1.1.1.1"), read)).toBeNull();
    expect(await checkCertificate("[::ffff:169.254.169.254]", v4("1.1.1.1"), read)).toBeNull();
    expect(await checkCertificate("gone.test", v4(), read)).toBeNull();
    expect(read).not.toHaveBeenCalled();
    expect(await checkCertificate("ok.test:8443", v4("93.184.216.34"), read)).toEqual(cert(5));
    expect(read).toHaveBeenCalledWith("93.184.216.34", { hostname: "ok.test", port: 8443 });
  });

  it("tries a second address, then gives up quietly", async () => {
    const read = vi.fn(async (_address: string) => cert(5)).mockRejectedValueOnce(new Error("refused"));
    expect(await checkCertificate("ok.test", async (_, f) => (f === 4 ? ["1.1.1.1"] : ["2606:4700::1"]), read)).toEqual(cert(5));
    expect(await checkCertificate("ok.test", async () => ["1.1.1.1"], async () => { throw new Error("x"); })).toBeNull();
  });

  const service = (id: string, url: string, extra = {}) => ({
    id, name: id, user_id: "u1", status_page_id: "p1", monitor_url: url, status_pages: { name: "Acme", slug: "acme" }, ...extra,
  });
  function deps(certificates: Record<string, Certificate>) {
    return {
      check: vi.fn(async (host: string) => certificates[host] ?? null),
      sendEmail: vi.fn(async (_: { to: string; warnings: { host: string; services: string[] }[] }): Promise<unknown> => undefined),
      sendChat: vi.fn(async (_url: string, _message: string) => true),
    };
  }

  it("sends one grouped email and chat message, once per threshold", async () => {
    const { db, users } = fakeDb({
      services: [service("Web", "https://a.test"), service("API", "https://a.test/api"), service("Shop", "https://b.test")],
      alert_webhooks: [{ status_page_id: "p1", url: "https://hooks.slack.com/services/x" }],
    }, { u1: { email_opt_out: true, lifecycle: { a: 1 } } });
    const d = deps({ "a.test": cert(13), "b.test": cert(2) });
    expect(await runCertificateChecks(db, options(), d)).toMatchObject({ sent: 1, hosts: 2 });
    expect(d.check).toHaveBeenCalledTimes(2);
    expect(d.sendEmail.mock.calls[0][0].warnings.map((w) => [w.host, w.services])).toEqual([["b.test", ["Shop"]], ["a.test", ["Web", "API"]]]);
    expect(d.sendChat).toHaveBeenCalledOnce();
    expect(d.sendChat.mock.calls[0][1]).toContain("b.test expires in 2 days");

    expect(await runCertificateChecks(db, options(NOW + 1000), d)).toMatchObject({ already_sent: 1 });
    expect(await runCertificateChecks(db, options(NOW + 0.9 * DAY), d)).toMatchObject({ already_sent: 1 });
    // b.test reaches 1 day, then expires. a.test stays between 14 and 7.
    expect(await runCertificateChecks(db, options(NOW + 1.1 * DAY), d)).toMatchObject({ sent: 1 });
    expect(await runCertificateChecks(db, options(NOW + 2.1 * DAY), d)).toMatchObject({ sent: 1 });
    expect(await runCertificateChecks(db, options(NOW + 3.1 * DAY), d)).toMatchObject({ already_sent: 1 });
    expect(d.sendEmail).toHaveBeenCalledTimes(3);
    expect(d.sendEmail.mock.calls[2][0].warnings.map((w) => w.host)).toEqual(["b.test"]);
    expect(users.u1).toMatchObject({ email_opt_out: true, lifecycle: { a: 1 } });
  });

  it("warns again for a renewed certificate, not for a mixed-up server", async () => {
    const { db } = fakeDb({ services: [service("Web", "https://a.test")] }, { u1: {} });
    const expiring = cert(13);
    expect(await runCertificateChecks(db, options(), deps({ "a.test": expiring }))).toMatchObject({ sent: 1 });
    expect(await runCertificateChecks(db, options(NOW + DAY), deps({ "a.test": cert(80) }))).not.toHaveProperty("sent");
    expect(await runCertificateChecks(db, options(NOW + 2 * DAY), deps({ "a.test": expiring }))).not.toHaveProperty("sent");
    expect(await runCertificateChecks(db, options(NOW + 70 * DAY), deps({ "a.test": cert(80) }))).toMatchObject({ sent: 1 });
  });

  it("tries again tomorrow when nothing was delivered, but not after the chat got it", async () => {
    const tables = { services: [service("Web", "https://a.test")], alert_webhooks: [] as unknown[] };
    const { db } = fakeDb(tables, { u1: {} });
    const d = deps({ "a.test": cert(13) });
    d.sendEmail.mockRejectedValueOnce(new EmailRejectedError("quota"));
    expect(await runCertificateChecks(db, options(), d)).toMatchObject({ failed: 1 });
    expect(await runCertificateChecks(db, options(NOW + DAY), d)).toMatchObject({ sent: 1 });

    tables.alert_webhooks.push({ status_page_id: "p1", url: "https://hooks.slack.com/services/x" });
    const other = fakeDb(tables, { u1: {} });
    d.sendEmail.mockRejectedValueOnce(new EmailRejectedError("quota"));
    await runCertificateChecks(other.db, options(), d);
    expect(await runCertificateChecks(other.db, options(NOW + DAY), d)).toMatchObject({ already_sent: 1 });
  });

  it("ignores services over the free limit and unreadable hosts", async () => {
    const paged = Array.from({ length: PLAN_LIMITS.free.services - 2 }, () => "http://plain.test");
    const urls = ["https://a.test", ...paged, "https://down.test", "https://over.test"];
    const { db } = fakeDb({ services: urls.map((u, i) => service(`s${i}`, u)) }, { u1: {} });
    const d = deps({ "over.test": cert(2) });
    expect(await runCertificateChecks(db, options(), d)).toEqual({ hosts: 2, unreadable: 2, failed_checks: 0, unchecked: 0 });
    expect(d.sendEmail).not.toHaveBeenCalled();
  });
});

describe("runJob", () => {
  const request = (query = "", secret = "secret") => ({
    headers: new Headers({ authorization: `Bearer ${secret}` }),
    nextUrl: new URL(`http://x.test/${query}`),
  }) as unknown as Parameters<typeof runJob>[0];

  it("needs the secret, passes on dry runs and hides errors", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://db.test");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "key");
    const job = vi.fn(async (_db: SupabaseClient, o: { dryRun: boolean }) => ({ [o.dryRun ? "due" : "sent"]: 2 }));
    expect((await runJob(request("", "wrong"), "job", job)).status).toBe(401);
    expect(job).not.toHaveBeenCalled();
    expect(await (await runJob(request("?dry=1"), "job", job)).json()).toEqual({ dryRun: true, due: 2 });
    const failed = await runJob(request(), "job", async () => { throw new Error("private detail"); });
    expect([failed.status, await failed.json()]).toEqual([500, { error: "Job failed" }]);
  });
});
