import { Resend, type CreateBatchEmailOptions, type CreateEmailOptions, type ErrorResponse, type Response as ResendResponse } from "resend";
import { escapeHtml } from "@/lib/html";
import { formatDowntime } from "@/lib/outages";
import { formatMs } from "@/lib/time";

let resend: Resend | null = null;

function getResend() {
    if (resend) return resend;
    // Prevent constructing the client in the browser bundle
    if (typeof window !== "undefined") {
        throw new Error("Resend client must only be used on the server");
    }
    const key = process.env.RESEND_API_KEY;
    if (!key) {
        throw new Error(
            "Missing API key. Set RESEND_API_KEY in the server environment.",
        );
    }
    resend = new Resend(key);
    return resend;
}

const MAX_ATTEMPTS = 4;
const BATCH_SIZE = 100;
// Resend's answer when a key was already used for a slightly different email.
const ALREADY_SENT = "invalid_idempotent_request";
// Resend allows 2 requests a second by default.
const REQUEST_SPACING_MS = 550;
const POWERED_BY_URL = "https://statsy.page?utm_source=email&amp;utm_medium=powered_by";

let nextRequestAt = 0;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function waitForSlot() {
    const at = Math.max(Date.now(), nextRequestAt);
    nextRequestAt = at + REQUEST_SPACING_MS;
    if (at > Date.now()) await sleep(at - Date.now());
}

function canRetry(error: ErrorResponse): boolean {
    // Used-up daily and monthly quotas are also 429, but waiting won't help.
    if (error.name.endsWith("quota_exceeded")) return false;
    const { statusCode } = error;
    return statusCode === null || statusCode === 429 || statusCode >= 500 || error.name === "concurrent_idempotent_requests";
}

// The shared idempotency key keeps a retry from delivering the same email twice.
async function requestWithRetry<T>(
    label: string,
    request: (idempotencyKey: string) => Promise<ResendResponse<T>>,
    key: string = crypto.randomUUID(),
): Promise<ResendResponse<T>> {
    for (let attempt = 1; ; attempt++) {
        await waitForSlot();
        const result = await request(key);
        if (!result.error || result.error.name === ALREADY_SENT) return result;
        if (attempt < MAX_ATTEMPTS && canRetry(result.error)) {
            const retryAfterMs = Number(result.headers?.["retry-after"]) * 1000 || 0;
            await sleep(Math.min(Math.max(retryAfterMs, 500 * 2 ** (attempt - 1)), 5_000));
            continue;
        }
        const message = String(result.error.message).replace(/\S+@\S+/g, "[address]");
        console.error(`Email failed (${label}): ${result.error.statusCode ?? "no response"} ${result.error.name}: ${message}`);
        return { ...result, error: { ...result.error, message } };
    }
}

function trySendEmail(label: string, email: CreateEmailOptions, key?: string) {
    return requestWithRetry(label, (idempotencyKey) => getResend().emails.send(email, { idempotencyKey }), key);
}

// Resend refused the email, so it was certainly not delivered.
export class EmailRejectedError extends Error {}

// With a fixed key, Resend delivers the email at most once in 24 hours.
async function sendEmail(label: string, email: CreateEmailOptions, key?: string) {
    const result = await trySendEmail(label, email, key);
    if (!result.error || result.error.name === ALREADY_SENT) return result;
    const { statusCode, name } = result.error;
    const message = `Email failed (${label}): ${name}`;
    const refused = statusCode !== null && statusCode < 500 && name !== "concurrent_idempotent_requests";
    throw refused ? new EmailRejectedError(message) : new Error(message);
}

export type SendCount = { sent: number; failed: number };

async function sendToSubscribers(label: string, emails: CreateBatchEmailOptions[]): Promise<SendCount> {
    let failed = 0;
    for (let i = 0; i < emails.length; i += BATCH_SIZE) {
        const batch = emails.slice(i, i + BATCH_SIZE);
        // Permissive: one bad address doesn't stop the other 99.
        const result = await requestWithRetry(label, (idempotencyKey) =>
            getResend().batch.send(batch, { idempotencyKey, batchValidation: "permissive" }),
        );
        failed += result.error ? batch.length : (result.data.errors?.length ?? 0);
    }
    if (failed > 0) console.error(`Email failed (${label}): ${failed} of ${emails.length} recipients`);
    return { sent: emails.length - failed, failed };
}

function subscriberUnsubscribeUrl(token: string): string {
    return `${process.env.NEXT_PUBLIC_APP_URL}/api/unsubscribe?token=${token}`;
}

// Quoted so names with commas, dashes or an @ still make a valid From header.
function statusSender(pageName: string): string {
    const name = pageName.replace(/["\\<>\r\n]/g, "").trim();
    return `"${name} Status" <notifications@statsy.page>`;
}

export async function sendSignupConfirmationEmail({
    to,
    confirmLink,
}: {
    to: string;
    confirmLink: string;
}) {
    return trySendEmail("signup confirmation", {
        from: "Statsy <noreply@statsy.page>",
        to,
        subject: "Confirm your Statsy account",
        html: buildSignupConfirmationEmailHtml(confirmLink),
    });
}

function buildSignupConfirmationEmailHtml(confirmLink: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background:#f5f2eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f2eb;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="520" cellpadding="0" cellspacing="0"
          style="background:white;border:1.5px solid #1a1714;border-radius:4px;overflow:hidden;max-width:520px;">
          <tr>
            <td style="background:#1a1714;padding:20px 32px;">
              <a href="https://statsy.page" style="text-decoration:none;">
                <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#e8500a;vertical-align:middle;margin-right:7px;"></span><span style="color:#f5f2eb;font-size:1rem;font-weight:900;letter-spacing:-0.04em;vertical-align:middle;">Statsy</span>
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 32px 28px;">
              <h1 style="margin:0 0 8px;font-size:1.5rem;color:#1a1714;font-weight:900;letter-spacing:-0.04em;line-height:1.2;">
                Confirm your account
              </h1>
              <p style="margin:0 0 28px;font-size:0.9rem;color:#3d3530;line-height:1.7;">
                Welcome to Statsy! Click the button below to activate your account. This link expires in 24 hours.
              </p>
              <a href="${confirmLink}"
                style="display:inline-block;background:#1a1714;color:#f5f2eb;padding:12px 24px;
                border-radius:4px;font-size:0.875rem;text-decoration:none;font-weight:600;letter-spacing:-0.01em;">
                Confirm account →
              </a>
              <p style="margin:24px 0 0;font-size:0.8rem;color:#665d50;line-height:1.6;">
                If you didn't create an account, you can safely ignore this email.
              </p>
            </td>
          </tr>
          <tr>
            <td style="border-top:1px solid #e8e2d9;padding:14px 32px;">
              <p style="margin:0;font-size:0.75rem;color:#665d50;line-height:1.6;">
                <a href="https://statsy.page" style="color:#b83a06;text-decoration:none;font-weight:600;">Statsy</a>
                &nbsp;·&nbsp; Status pages for everyone
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendPasswordResetEmail({
    to,
    resetLink,
}: {
    to: string;
    resetLink: string;
}) {
    return trySendEmail("password reset", {
        from: "Statsy <noreply@statsy.page>",
        to,
        subject: "Reset your Statsy password",
        html: buildPasswordResetEmailHtml(resetLink),
    });
}

function buildPasswordResetEmailHtml(resetLink: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background:#f5f2eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f2eb;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="520" cellpadding="0" cellspacing="0"
          style="background:white;border:1.5px solid #1a1714;border-radius:4px;overflow:hidden;max-width:520px;">

          <!-- Header -->
          <tr>
            <td style="background:#1a1714;padding:20px 32px;">
              <a href="https://statsy.page" style="text-decoration:none;">
                <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#e8500a;vertical-align:middle;margin-right:7px;"></span><span style="color:#f5f2eb;font-size:1rem;font-weight:900;letter-spacing:-0.04em;vertical-align:middle;">Statsy</span>
              </a>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px 32px 28px;">
              <h1 style="margin:0 0 8px;font-size:1.5rem;color:#1a1714;font-weight:900;letter-spacing:-0.04em;line-height:1.2;">
                Reset your password
              </h1>
              <p style="margin:0 0 28px;font-size:0.9rem;color:#3d3530;line-height:1.7;">
                We received a request to reset the password for your Statsy account.
                Click the button below to choose a new password. This link expires in 1 hour.
              </p>
              <a href="${resetLink}"
                style="display:inline-block;background:#1a1714;color:#f5f2eb;padding:12px 24px;
                border-radius:4px;font-size:0.875rem;text-decoration:none;font-weight:600;letter-spacing:-0.01em;">
                Reset Password →
              </a>
              <p style="margin:24px 0 0;font-size:0.8rem;color:#665d50;line-height:1.6;">
                If you didn't request this, you can safely ignore this email.
                Your password won't change.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="border-top:1px solid #e8e2d9;padding:14px 32px;">
              <p style="margin:0;font-size:0.75rem;color:#665d50;line-height:1.6;">
                <a href="https://statsy.page" style="color:#b83a06;text-decoration:none;font-weight:600;">Statsy</a>
                &nbsp;·&nbsp; Status pages for everyone
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

interface SendIncidentNotificationParams {
    to: string[]; // email
    pageSlug: string;
    pageName: string;
    incidentTitle: string;
    incidentStatus: string;
    incidentMessage: string;
    unsubscribeTokens: Record<string, string>; // email -> token
    isPro: boolean;
}

export async function sendIncidentNotification({
    to,
    pageSlug,
    pageName,
    incidentTitle,
    incidentStatus,
    incidentMessage,
    unsubscribeTokens,
    isPro,
}: SendIncidentNotificationParams): Promise<SendCount> {
    return sendToSubscribers("incident update", to.map((email) => ({
        from: statusSender(pageName),
        to: email,
        subject: `[${incidentStatus.toUpperCase()}] ${incidentTitle}`,
        html: buildEmailHtml({
            pageName: escapeHtml(pageName),
            pageUrl: `https://${pageSlug}.statsy.page`,
            incidentTitle: escapeHtml(incidentTitle),
            incidentStatus: escapeHtml(incidentStatus),
            incidentMessage: escapeHtml(incidentMessage),
            unsubscribeUrl: subscriberUnsubscribeUrl(unsubscribeTokens[email]),
            isPro,
        }),
    })));
}

interface BuildEmailHtmlParams {
    pageName: string;
    pageUrl: string;
    incidentTitle: string;
    incidentStatus: string;
    incidentMessage: string;
    unsubscribeUrl: string;
    isPro: boolean;
}

function buildEmailHtml(p: BuildEmailHtmlParams): string {
    const statusColors: Record<
        string,
        { bg: string; color: string; border: string }
    > = {
        investigating: { bg: "#fff3e0", color: "#b83a06", border: "#fb8c00" },
        identified: { bg: "#fff3e0", color: "#b83a06", border: "#fb8c00" },
        monitoring: { bg: "#e8f5ee", color: "#1a7a4a", border: "#1a7a4a" },
        resolved: { bg: "#e8f5ee", color: "#1a7a4a", border: "#1a7a4a" },
    };

    const sc = statusColors[p.incidentStatus] ?? statusColors.investigating;
    const statusText =
        p.incidentStatus.charAt(0).toUpperCase() + p.incidentStatus.slice(1);

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background:#f5f2eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f2eb;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0"
          style="background:white;border:1.5px solid #1a1714;border-radius:4px;overflow:hidden;max-width:560px;">

          <!-- Header -->
          <tr>
            <td style="background:#1a1714;padding:18px 32px;">
              <a href="${p.pageUrl}" style="color:#f5f2eb;font-size:0.9rem;text-decoration:none;font-weight:700;letter-spacing:-0.02em;">
                ${p.pageName}
              </a>
              <span style="color:#c4bfb4;font-size:0.8rem;margin-left:8px;">Status Update</span>            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:28px 32px 24px;">

              <!-- Status badge -->
              <div style="margin-bottom:14px;">
                <span style="display:inline-block;padding:4px 12px;border-radius:4px;font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;background:${sc.bg};color:${sc.color};border:1.5px solid ${sc.border};">
                  ${statusText}
                </span>
              </div>

              <!-- Title -->
              <h1 style="margin:0 0 0px;font-size:1.3rem;color:#1a1714;line-height:1.3;font-weight:800;letter-spacing:-0.02em;">
                ${p.incidentTitle}
              </h1>

              <!-- Message -->
              <p style="margin:0 0 28px;font-size:0.9rem;color:#3d3530;line-height:1.7;white-space:pre-line;">
                ${p.incidentMessage}
              </p>

              <!-- CTA -->
              <a href="${p.pageUrl}"
                style="display:inline-block;width:auto;background:#1a1714;color:#f5f2eb;padding:11px 22px;
                border-radius:4px;font-size:0.85rem;text-decoration:none;font-weight:600;letter-spacing:-0.01em;">
                View Status Page →
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="border-top:1px solid #e8e2d9;padding:14px 32px;">
              <p style="margin:0;font-size:0.75rem;color:#665d50;line-height:1.6;">
                You're receiving this because you subscribed to updates from
                <a href="${p.pageUrl}" style="color:#b83a06;text-decoration:none;font-weight:600;">${p.pageName}</a>.
                &nbsp;·&nbsp;
                <a href="${p.unsubscribeUrl}" style="color:#665d50;text-decoration:underline;">Unsubscribe</a>
              </p>
              ${
                  p.isPro
                      ? ""
                      : `<p style="margin:8px 0 0;font-size:0.72rem;color:#665d50;">
                Powered by
                <a href="${POWERED_BY_URL}" style="color:#b83a06;text-decoration:none;font-weight:600;">Statsy</a>
                - status pages for everyone
              </p>`
              }
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ── Monitoring alerts ────────────────────────────────────────────────────────

const STATUS_STYLES: Record<
    string,
    { bg: string; color: string; border: string; label: string }
> = {
    outage: {
        bg: "#fdeae8",
        color: "#d32f2f",
        border: "#d32f2f",
        label: "Outage",
    },
    degraded: {
        bg: "rgba(232,80,10,0.08)",
        color: "#b83a06",
        border: "#b83a06",
        label: "Degraded",
    },
    operational: {
        bg: "#e8f5ee",
        color: "#1a7a4a",
        border: "#1a7a4a",
        label: "Operational",
    },
};

function afterDowntime(ms: number | null | undefined): string {
    return ms == null ? "" : ` after ${formatDowntime(ms)}`;
}

function buildMonitoringAlertHtml({
    pageName: rawPageName,
    pageUrl,
    serviceName: rawServiceName,
    newStatus,
    unsubscribeUrl,
    isPro,
    isOwner,
    reason,
    dashboardUrl,
    downtimeMs,
    inMaintenance,
    hasOpenIncident,
}: {
    pageName: string;
    pageUrl: string;
    serviceName: string;
    newStatus: "operational" | "degraded" | "outage";
    unsubscribeUrl?: string;
    isPro: boolean;
    isOwner: boolean;
    reason?: string | null;
    dashboardUrl?: string;
    downtimeMs?: number | null;
    inMaintenance?: boolean;
    hasOpenIncident?: boolean;
}): string {
    const pageName = escapeHtml(rawPageName);
    const serviceName = escapeHtml(rawServiceName);
    const sc = STATUS_STYLES[newStatus];
    const isDown = newStatus === "outage" || newStatus === "degraded";
    const word = newStatus === "outage" ? "down" : "slow";
    const headline = isDown
        ? `${serviceName} is ${word}`
        : `${serviceName} has recovered`;
    const subject = `<strong>${serviceName}</strong> on <strong>${pageName}</strong>`;
    const ownerNote = inMaintenance
        ? "This is during scheduled maintenance, so your subscribers weren't emailed."
        : isDown
          ? "Your status page already shows it. Post an incident to tell your users what's going on."
          : "";
    const incidentNote = !isDown && hasOpenIncident
        ? "Your status page still has an open incident. Resolve it so visitors know it's over."
        : "";
    const body = [
        isDown
            ? `${subject} is ${word}${isOwner && reason ? `: ${escapeHtml(reason)}` : ""}.`
            : `${subject} is back up${afterDowntime(downtimeMs)}.`,
        ...(isOwner ? [ownerNote, incidentNote] : [isDown ? "We'll email you when it recovers." : ""]),
    ].filter(Boolean).join(" ");
    const primary = isOwner && dashboardUrl
        ? { url: dashboardUrl, label: isDown ? "Post an incident" : hasOpenIncident ? "Resolve the incident" : "Open dashboard" }
        : { url: pageUrl, label: "View status page" };

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background:#f5f2eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f2eb;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="520" cellpadding="0" cellspacing="0"
          style="background:white;border:1.5px solid #1a1714;border-radius:4px;overflow:hidden;max-width:520px;">
          <tr>
            <td style="background:#1a1714;padding:20px 32px;">
              <a href="${pageUrl}" style="text-decoration:none;">
                <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#e8500a;vertical-align:middle;margin-right:7px;"></span><span style="color:#f5f2eb;font-size:1rem;font-weight:900;letter-spacing:-0.04em;vertical-align:middle;">Statsy</span>
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px 24px;">
              <div style="margin-bottom:14px;">
                <span style="display:inline-block;padding:4px 12px;border-radius:4px;font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;background:${sc.bg};color:${sc.color};border:1.5px solid ${sc.border};">
                  ${sc.label}
                </span>
              </div>
              <h1 style="margin:0 0 12px;font-size:1.3rem;color:#1a1714;font-weight:900;letter-spacing:-0.03em;line-height:1.2;">
                ${headline}
              </h1>
              <p style="margin:0 0 28px;font-size:0.9rem;color:#3d3530;line-height:1.7;">
                ${body}
              </p>
              <a href="${escapeHtml(primary.url)}"
                style="display:inline-block;background:#1a1714;color:#f5f2eb;padding:11px 22px;border-radius:4px;font-size:0.85rem;text-decoration:none;font-weight:600;letter-spacing:-0.01em;">
                ${primary.label} →
              </a>
              ${isOwner ? `<p style="margin:16px 0 0;font-size:0.85rem;"><a href="${pageUrl}" style="color:#1a1714;text-decoration:underline;">View status page</a></p>` : ""}
            </td>
          </tr>
          <tr>
            <td style="border-top:1px solid #e8e2d9;padding:14px 32px;">
              <p style="margin:0;font-size:0.75rem;color:#665d50;line-height:1.6;">
                ${
                    isOwner
                        ? `Automated monitoring alert from <a href="https://statsy.page" style="color:#b83a06;text-decoration:none;font-weight:600;">Statsy</a>.`
                        : `You're receiving this because you subscribed to updates from <a href="${pageUrl}" style="color:#b83a06;text-decoration:none;font-weight:600;">${pageName}</a>.${unsubscribeUrl ? ` &nbsp;·&nbsp; <a href="${unsubscribeUrl}" style="color:#665d50;text-decoration:underline;">Unsubscribe</a>` : ""}`
                }
              </p>
              ${!isPro ? `<p style="margin:8px 0 0;font-size:0.72rem;color:#665d50;">Powered by <a href="${POWERED_BY_URL}" style="color:#b83a06;text-decoration:none;font-weight:600;">Statsy</a></p>` : ""}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendOwnerStatusAlert({
    to,
    serviceName,
    newStatus,
    pageSlug,
    pageName,
    reason,
    downtimeMs,
    inMaintenance,
    hasOpenIncident,
}: {
    to: string;
    serviceName: string;
    newStatus: "operational" | "degraded" | "outage";
    pageSlug: string;
    pageName: string;
    reason?: string | null;
    downtimeMs?: number | null;
    inMaintenance?: boolean;
    hasOpenIncident?: boolean;
}) {
    const pageUrl = `https://${pageSlug}.statsy.page`;
    const sc = STATUS_STYLES[newStatus];
    const subject =
        newStatus === "operational"
            ? `✓ Recovered: ${serviceName} is back up${afterDowntime(downtimeMs)}`
            : `⚠ ${sc.label}: ${serviceName} on ${pageName}${inMaintenance ? " (during maintenance)" : ""}`;
    const dashboardUrl = `https://statsy.page/dashboard/${pageSlug}`;

    return sendEmail("owner alert", {
        from: "Statsy Monitoring <noreply@statsy.page>",
        to,
        subject,
        html: buildMonitoringAlertHtml({
            pageName,
            pageUrl,
            serviceName,
            newStatus,
            isPro: true,
            isOwner: true,
            reason,
            downtimeMs,
            inMaintenance,
            hasOpenIncident,
            dashboardUrl: newStatus === "operational"
                ? dashboardUrl
                : `${dashboardUrl}?incident=${encodeURIComponent(serviceName)}${newStatus === "degraded" ? "&state=slow" : ""}`,
        }),
    });
}

export async function sendSubscriberStatusChangeAlert({
    subscribers,
    serviceName,
    newStatus,
    pageSlug,
    pageName,
    isPro,
    downtimeMs,
}: {
    subscribers: { email: string; token: string }[];
    serviceName: string;
    newStatus: "operational" | "degraded" | "outage";
    pageSlug: string;
    pageName: string;
    isPro: boolean;
    downtimeMs?: number | null;
}): Promise<SendCount> {
    const pageUrl = `https://${pageSlug}.statsy.page`;
    const sc = STATUS_STYLES[newStatus];
    const subject =
        newStatus === "operational"
            ? `✓ Recovered: ${serviceName} is back up${afterDowntime(downtimeMs)} · ${pageName}`
            : `⚠ ${sc.label}: ${serviceName} · ${pageName}`;

    return sendToSubscribers("subscriber alert", subscribers.map(({ email, token }) => ({
        from: statusSender(pageName),
        to: email,
        subject,
        html: buildMonitoringAlertHtml({
            pageName,
            pageUrl,
            serviceName,
            newStatus,
            unsubscribeUrl: subscriberUnsubscribeUrl(token),
            isPro,
            isOwner: false,
            downtimeMs,
        }),
    })));
}

// ── Maintenance notifications ────────────────────────────────────────────────

interface SendMaintenanceParams {
    to: string[];
    pageSlug: string;
    pageName: string;
    title: string;
    message: string;
    whenLabel: string; // human window range, e.g. "Sat, Jun 6, 2:00–4:00 AM UTC"
    unsubscribeTokens: Record<string, string>;
}

function buildMaintenanceHtml(p: {
    pageName: string;
    pageUrl: string;
    title: string;
    message: string;
    whenLabel: string;
    heading: string;
    unsubscribeUrl: string;
}): string {
    const accent = "#1a1714";
    return `
  <div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#1a1714;">
    <div style="border:1.5px solid #1a1714;border-radius:4px;box-shadow:3px 3px 0 #1a1714;overflow:hidden;">
      <div style="background:rgba(26,23,20,0.04);border-bottom:2px solid ${accent};padding:16px 20px;">
        <span style="display:inline-block;background:${accent};color:#fff;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;padding:5px 10px;border-radius:4px;">${p.heading}</span>
        <h2 style="margin:12px 0 4px;font-size:20px;">${p.title}</h2>
        <p style="margin:0;color:#665d50;font-weight:600;font-size:13px;">${p.whenLabel}</p>
      </div>
      <div style="padding:20px;">
        <p style="margin:0 0 16px;line-height:1.6;white-space:pre-wrap;">${p.message}</p>
        <a href="${p.pageUrl}" style="display:inline-block;background:#1a1714;color:#f5f2eb;text-decoration:none;font-weight:700;font-size:13px;padding:10px 16px;border-radius:4px;">View status page</a>
      </div>
    </div>
    <p style="margin:16px 0 0;font-size:11px;color:#665d50;text-align:center;">
      ${p.pageName} status updates · <a href="${p.unsubscribeUrl}" style="color:#665d50;">Unsubscribe</a>
    </p>
  </div>`;
}

export async function sendMaintenanceScheduled(params: SendMaintenanceParams) {
    return sendMaintenanceEmail(
        params,
        "Scheduled maintenance",
        `Scheduled: ${params.title}`,
    );
}

export async function sendMaintenanceCompleted(params: SendMaintenanceParams) {
    return sendMaintenanceEmail(
        params,
        "Maintenance complete",
        `Completed: ${params.title}`,
    );
}

export async function sendMaintenanceCancelled(params: SendMaintenanceParams) {
    return sendMaintenanceEmail(
        params,
        "Maintenance cancelled",
        `Cancelled: ${params.title}`,
    );
}

async function sendMaintenanceEmail(
    {
        to,
        pageSlug,
        pageName,
        title,
        message,
        whenLabel,
        unsubscribeTokens,
    }: SendMaintenanceParams,
    heading: string,
    subject: string,
): Promise<SendCount> {
    return sendToSubscribers("maintenance", to.map((email) => ({
        from: statusSender(pageName),
        to: email,
        subject,
        html: buildMaintenanceHtml({
            pageName: escapeHtml(pageName),
            pageUrl: `https://${pageSlug}.statsy.page`,
            title: escapeHtml(title),
            message: escapeHtml(message),
            whenLabel,
            heading,
            unsubscribeUrl: subscriberUnsubscribeUrl(unsubscribeTokens[email]),
        }),
    })));
}

// ── Billing lifecycle emails ───────────────────────────────────────────────

export type BillingInterval = "month" | "year";

const PRICE: Record<BillingInterval, string> = { month: "$15/mo", year: "$144/yr" };

export async function sendTrialStartedEmail({ to, interval }: { to: string; interval?: BillingInterval }) {
    return sendEmail("trial started", {
        from: "Statsy <noreply@statsy.page>",
        to,
        subject: "Your 14-day Statsy Pro trial has started",
        html: `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background:#f5f2eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f2eb;padding:40px 20px;">
  <tr><td align="center">
    <table width="520" cellpadding="0" cellspacing="0" style="background:white;border:1.5px solid #1a1714;border-radius:4px;overflow:hidden;max-width:520px;">
      <tr><td style="background:#1a1714;padding:20px 32px;">
        <a href="https://statsy.page" style="text-decoration:none;">
          <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#e8500a;vertical-align:middle;margin-right:7px;"></span>
          <span style="color:#f5f2eb;font-size:1rem;font-weight:900;letter-spacing:-0.04em;vertical-align:middle;">Statsy</span>
        </a>
      </td></tr>
      <tr><td style="padding:32px 32px 28px;">
        <h1 style="margin:0 0 8px;font-size:1.5rem;color:#1a1714;font-weight:900;letter-spacing:-0.04em;line-height:1.2;">Your Pro trial has started</h1>
        <p style="margin:0 0 20px;font-size:0.9rem;color:#3d3530;line-height:1.7;">You have 14 days of full Pro access. Here's what's unlocked:</p>
        <ul style="margin:0 0 24px;padding:0 0 0 20px;font-size:0.9rem;color:#3d3530;line-height:2;">
          <li>Up to 3 status pages</li>
          <li>50 services per page</li>
          <li>1-minute monitoring checks</li>
          <li>Custom domain support</li>
          <li>500 email subscribers per page</li>
          <li>90-day incident history</li>
        </ul>
        <a href="https://statsy.page/dashboard" style="display:inline-block;background:#1a1714;color:#f5f2eb;padding:12px 24px;border-radius:4px;font-size:0.875rem;text-decoration:none;font-weight:600;">Go to dashboard →</a>
        <p style="margin:24px 0 0;font-size:0.8rem;color:#665d50;line-height:1.6;">After 14 days you'll be charged ${interval ? PRICE[interval] : "for the plan you chose at checkout"}. Cancel anytime from your billing page before the trial ends.</p>
      </td></tr>
      <tr><td style="border-top:1px solid #e8e2d9;padding:14px 32px;">
        <p style="margin:0;font-size:0.75rem;color:#665d50;">
          <a href="https://statsy.page" style="color:#b83a06;text-decoration:none;font-weight:600;">Statsy</a> · Status pages for everyone
        </p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`,
    });
}

export async function sendTrialEndingEmail({ to, daysLeft, interval, idempotencyKey }: { to: string; daysLeft: number; interval?: BillingInterval; idempotencyKey?: string }) {
    const urgentColor = daysLeft <= 1 ? "#d32f2f" : "#b83a06";
    const ends = daysLeft < 1 ? "ends in less than a day" : daysLeft === 1 ? "ends tomorrow" : `ends in ${daysLeft} days`;
    const subject = `Your Statsy Pro trial ${ends}`;
    return sendEmail("trial ending", {
        from: "Statsy <noreply@statsy.page>",
        to,
        subject,
        html: `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background:#f5f2eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f2eb;padding:40px 20px;">
  <tr><td align="center">
    <table width="520" cellpadding="0" cellspacing="0" style="background:white;border:1.5px solid #1a1714;border-radius:4px;overflow:hidden;max-width:520px;">
      <tr><td style="background:#1a1714;padding:20px 32px;">
        <a href="https://statsy.page" style="text-decoration:none;">
          <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#e8500a;vertical-align:middle;margin-right:7px;"></span>
          <span style="color:#f5f2eb;font-size:1rem;font-weight:900;letter-spacing:-0.04em;vertical-align:middle;">Statsy</span>
        </a>
      </td></tr>
      <tr><td style="padding:32px 32px 28px;">
        <p style="margin:0 0 6px;font-size:0.75rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${urgentColor};">Trial ending soon</p>
        <h1 style="margin:0 0 16px;font-size:1.5rem;color:#1a1714;font-weight:900;letter-spacing:-0.04em;line-height:1.2;">
          ${daysLeft <= 1 ? `Your trial ${ends}` : `${daysLeft} days left in your trial`}
        </h1>
        <p style="margin:0 0 24px;font-size:0.9rem;color:#3d3530;line-height:1.7;">
          When your trial ends, you'll be charged ${interval ? `<strong>${PRICE[interval]}</strong>` : "for the plan you chose at checkout"}. There's nothing to do if you want to continue. Cancel before then and you won't be charged.
        </p>
        <table cellpadding="0" cellspacing="0" style="margin-bottom:8px;">
          <tr>
            <td style="padding-right:12px;">
              <a href="https://statsy.page/billing" style="display:inline-block;background:#1a1714;color:#f5f2eb;padding:12px 24px;border-radius:4px;font-size:0.875rem;text-decoration:none;font-weight:600;">Manage billing →</a>
            </td>
          </tr>
        </table>
        <p style="margin:20px 0 0;font-size:0.8rem;color:#665d50;line-height:1.6;">Questions? Reply to this email anytime.</p>
      </td></tr>
      <tr><td style="border-top:1px solid #e8e2d9;padding:14px 32px;">
        <p style="margin:0;font-size:0.75rem;color:#665d50;">
          <a href="https://statsy.page" style="color:#b83a06;text-decoration:none;font-weight:600;">Statsy</a> · Status pages for everyone
        </p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`,
    }, idempotencyKey);
}

export type DigestPage = {
    name: string;
    slug: string;
    services: {
        name: string;
        status: "operational" | "degraded" | "outage";
        uptimePct: number | null;
        measuredDays: number;
        avgResponseMs: number | null;
    }[];
    incidentCount: number;
    outageCount: number;
    downtimeMs: number;
};

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

function digestPageNote(page: DigestPage): string {
    const notes = [
        ...(page.outageCount > 0 ? [`${count(page.outageCount, "outage")}, ${formatDowntime(page.downtimeMs)} of downtime`] : []),
        ...(page.incidentCount > 0 ? [count(page.incidentCount, "incident")] : []),
    ];
    if (notes.length > 0) return notes.join(" · ");
    // Failed checks without a recorded outage: say nothing rather than "No incidents".
    const clean = page.services.every((s) => s.status === "operational" && (s.uptimePct === null || s.uptimePct === 100));
    return clean ? "No incidents" : "";
}

function unsubscribeHeaders(url: string) {
    return {
        "List-Unsubscribe": `<${url}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    };
}

export type ActivationStage = "no_page" | "no_service" | "no_monitor";

const ACTIVATION_COPY: Record<ActivationStage, { subject: string; body: string; cta: string }> = {
    no_page: {
        subject: "Your status page is one URL away",
        body: "Your Statsy account is ready, but there's no status page yet. Paste your website's address and Statsy creates the page and starts checking your site every 5 minutes.",
        cta: "Create my page",
    },
    no_service: {
        subject: "Your status page is empty",
        body: "Your page is live, but there's nothing on it yet. Add your website's address and visitors will see its real status. You'll get an email if it goes down.",
        cta: "Add my website",
    },
    no_monitor: {
        subject: "Your status page isn't checking anything yet",
        body: "Your services only change when you update them by hand. Add a URL to one and Statsy checks it every 5 minutes, updates your page, and emails you if it goes down.",
        cta: "Turn on monitoring",
    },
};

export async function sendActivationEmail({
    to,
    stage,
    pageSlug,
    unsubscribeUrl,
}: {
    to: string;
    stage: ActivationStage;
    pageSlug: string | null;
    unsubscribeUrl: string;
}) {
    const copy = ACTIVATION_COPY[stage];
    const url = `https://statsy.page/dashboard${pageSlug ? `/${pageSlug}` : ""}`;
    return sendEmail("activation", {
        from: "Statsy <noreply@statsy.page>",
        to,
        subject: copy.subject,
        headers: unsubscribeHeaders(unsubscribeUrl),
        html: `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background:#f5f2eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f2eb;padding:40px 20px;">
  <tr><td align="center">
    <table width="520" cellpadding="0" cellspacing="0" style="background:white;border:1.5px solid #1a1714;border-radius:4px;overflow:hidden;max-width:520px;">
      <tr><td style="background:#1a1714;padding:20px 32px;">
        <a href="https://statsy.page" style="text-decoration:none;">
          <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#e8500a;vertical-align:middle;margin-right:7px;"></span>
          <span style="color:#f5f2eb;font-size:1rem;font-weight:900;letter-spacing:-0.04em;vertical-align:middle;">Statsy</span>
        </a>
      </td></tr>
      <tr><td style="padding:32px 32px 28px;">
        <h1 style="margin:0 0 12px;font-size:1.4rem;color:#1a1714;font-weight:900;letter-spacing:-0.04em;line-height:1.2;">${copy.subject}</h1>
        <p style="margin:0 0 24px;font-size:0.9rem;color:#3d3530;line-height:1.7;">${copy.body}</p>
        <a href="${url}" style="display:inline-block;background:#1a1714;color:#f5f2eb;padding:12px 24px;border-radius:4px;font-size:0.875rem;text-decoration:none;font-weight:600;">${copy.cta} →</a>
      </td></tr>
      <tr><td style="border-top:1px solid #e8e2d9;padding:14px 32px;">
        <p style="margin:0;font-size:0.75rem;color:#665d50;">
          <a href="https://statsy.page" style="color:#b83a06;text-decoration:none;font-weight:600;">Statsy</a> · <a href="${unsubscribeUrl}" style="color:#665d50;text-decoration:underline;">Stop these emails</a>
        </p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`,
    });
}

export async function sendWeeklyDigestEmail({ to, pages, unsubscribeUrl, idempotencyKey }: { to: string; pages: DigestPage[]; unsubscribeUrl: string; idempotencyKey?: string }) {
    const services = pages.flatMap((p) => p.services);
    const notOperational = services.filter((s) => s.status !== "operational");
    const totalIncidents = pages.reduce((n, p) => n + p.incidentCount, 0);
    const totalOutages = pages.reduce((n, p) => n + p.outageCount, 0);
    const totalDowntimeMs = pages.reduce((n, p) => n + p.downtimeMs, 0);
    const measured = services.filter((s) => s.uptimePct !== null);
    // Only speak for the week once nearly all of it was measured.
    const lowestUptime = measured.length > 0 && measured.every((s) => s.measuredDays >= 6)
        ? Math.min(...measured.map((s) => s.uptimePct!))
        : null;

    const headline = notOperational.length === 1
        ? `${notOperational[0].name} needs attention`
        : notOperational.length > 1
          ? `${notOperational.length} services need attention`
          : totalOutages > 0
            ? `${count(totalOutages, "outage")} this week, ${formatDowntime(totalDowntimeMs)} of downtime`
            : totalIncidents > 0
              ? `${count(totalIncidents, "incident")} this week`
              : lowestUptime !== null
                ? `${lowestUptime}% uptime this week`
                : "All systems operational right now";
    const dashboardUrl = `https://statsy.page/dashboard${pages.length === 1 ? `/${pages[0].slug}` : ""}`;
    const subject = `Weekly report: ${headline}`;

    const statusDot = (status: string) => {
        const color = status === "operational" ? "#1a7a4a" : status === "degraded" ? "#e8500a" : "#d32f2f";
        return `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${color};vertical-align:middle;margin-right:5px;"></span>`;
    };

    const pagesHtml = pages.map((page) => {
        const pageUrl = `https://${page.slug}.statsy.page`;
        const servicesHtml = page.services.map((s) =>
            `<tr><td style="padding:6px 0;font-size:0.85rem;color:#3d3530;">${statusDot(s.status)}${escapeHtml(s.name)}${s.uptimePct !== null ? `<span style="color:#665d50;"> · ${s.uptimePct}% uptime${s.measuredDays < 6 ? ` over ${s.measuredDays} day${s.measuredDays === 1 ? "" : "s"}` : ""}${s.avgResponseMs !== null ? `, ${formatMs(s.avgResponseMs)} average` : ""}</span>` : ""}</td>
             <td style="padding:6px 0;font-size:0.85rem;text-align:right;color:${s.status === "operational" ? "#1a7a4a" : s.status === "degraded" ? "#b83a06" : "#d32f2f"};font-weight:600;text-transform:capitalize;">${s.status}</td></tr>`,
        ).join("");

        return `
        <div style="margin-bottom:24px;border:1.5px solid #e4dfd4;border-radius:4px;overflow:hidden;">
          <div style="background:#f5f2eb;padding:12px 20px;border-bottom:1px solid #e4dfd4;display:flex;justify-content:space-between;align-items:center;">
            <a href="${pageUrl}" style="font-size:0.95rem;font-weight:900;color:#1a1714;text-decoration:none;letter-spacing:-0.03em;">${escapeHtml(page.name)}</a>
            <span style="font-size:0.75rem;color:#665d50;">${digestPageNote(page)}</span>
          </div>
          <div style="padding:8px 20px 12px;background:white;">
            <table width="100%" cellpadding="0" cellspacing="0">${servicesHtml}</table>
          </div>
        </div>`;
    }).join("");

    return sendEmail("weekly digest", {
        from: "Statsy <noreply@statsy.page>",
        to,
        subject,
        headers: unsubscribeHeaders(unsubscribeUrl),
        html: `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background:#f5f2eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f2eb;padding:40px 20px;">
  <tr><td align="center">
    <table width="520" cellpadding="0" cellspacing="0" style="background:white;border:1.5px solid #1a1714;border-radius:4px;overflow:hidden;max-width:520px;">
      <tr><td style="background:#1a1714;padding:20px 32px;">
        <a href="https://statsy.page" style="text-decoration:none;">
          <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#e8500a;vertical-align:middle;margin-right:7px;"></span>
          <span style="color:#f5f2eb;font-size:1rem;font-weight:900;letter-spacing:-0.04em;vertical-align:middle;">Statsy</span>
        </a>
      </td></tr>
      <tr><td style="padding:28px 32px 8px;">
        <p style="margin:0 0 4px;font-size:0.75rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#665d50;">Weekly report</p>
        <h1 style="margin:0 0 8px;font-size:1.4rem;color:#1a1714;font-weight:900;letter-spacing:-0.04em;line-height:1.2;">
          ${escapeHtml(headline)}
        </h1>
        <p style="margin:0 0 24px;font-size:0.85rem;color:#665d50;">Here's what Statsy recorded over the past 7 days.</p>
        ${pagesHtml}
        <a href="${dashboardUrl}" style="display:inline-block;background:#1a1714;color:#f5f2eb;padding:11px 22px;border-radius:4px;font-size:0.875rem;text-decoration:none;font-weight:600;margin-bottom:8px;">View dashboard →</a>
      </td></tr>
      <tr><td style="border-top:1px solid #e8e2d9;padding:14px 32px;">
        <p style="margin:0;font-size:0.75rem;color:#665d50;">
          <a href="https://statsy.page" style="color:#b83a06;text-decoration:none;font-weight:600;">Statsy</a> · <a href="${unsubscribeUrl}" style="color:#665d50;text-decoration:underline;">Stop these emails</a>
        </p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`,
    }, idempotencyKey);
}

export type CertificateWarning = {
    host: string;
    services: string[];
    daysLeft: number;
    expiresAt: Date;
};

export function certificateHeadline(warnings: CertificateWarning[]): string {
    if (warnings.length > 1) return `${warnings.length} SSL certificates need renewing`;
    const { host, daysLeft } = warnings[0];
    return daysLeft <= 0
        ? `The SSL certificate for ${host} has expired`
        : `The SSL certificate for ${host} expires in ${count(daysLeft, "day")}`;
}

export const formatExpiry = (date: Date) =>
    date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

// An alert about the owner's service, so the weekly report opt-out doesn't apply.
export async function sendCertificateEmail({ to, warnings, idempotencyKey }: { to: string; warnings: CertificateWarning[]; idempotencyKey?: string }) {
    const headline = certificateHeadline(warnings);
    const rowsHtml = warnings.map((w) =>
        `<tr><td style="padding:10px 0;border-top:1px solid #e4dfd4;font-size:0.875rem;color:#1a1714;font-weight:600;word-break:break-word;">${escapeHtml(w.host)}<br/><span style="font-size:0.8rem;font-weight:400;color:#665d50;">${escapeHtml(w.services.join(", "))}</span></td>
             <td style="padding:10px 0 10px 12px;border-top:1px solid #e4dfd4;font-size:0.875rem;text-align:right;font-weight:600;white-space:nowrap;color:${w.daysLeft <= 1 ? "#d32f2f" : "#b83a06"};">${w.daysLeft <= 0 ? "Expired" : `${count(w.daysLeft, "day")} left`}<br/><span style="font-size:0.8rem;font-weight:400;color:#665d50;">${formatExpiry(w.expiresAt)}</span></td></tr>`,
    ).join("");

    return sendEmail("certificate warning", {
        from: "Statsy <noreply@statsy.page>",
        to,
        subject: headline,
        html: `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background:#f5f2eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f2eb;padding:40px 20px;">
  <tr><td align="center">
    <table width="520" cellpadding="0" cellspacing="0" style="background:white;border:1.5px solid #1a1714;border-radius:4px;overflow:hidden;max-width:520px;">
      <tr><td style="background:#1a1714;padding:20px 32px;">
        <a href="https://statsy.page" style="text-decoration:none;">
          <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#e8500a;vertical-align:middle;margin-right:7px;"></span>
          <span style="color:#f5f2eb;font-size:1rem;font-weight:900;letter-spacing:-0.04em;vertical-align:middle;">Statsy</span>
        </a>
      </td></tr>
      <tr><td style="padding:32px 32px 28px;">
        <h1 style="margin:0 0 12px;font-size:1.4rem;color:#1a1714;font-weight:900;letter-spacing:-0.04em;line-height:1.2;word-break:break-word;">${escapeHtml(headline)}</h1>
        <p style="margin:0 0 20px;font-size:0.9rem;color:#3d3530;line-height:1.7;">Browsers show a security warning once a certificate expires, and Statsy's checks can start to fail. Renew it with your host or certificate provider. If it normally renews by itself, check that the renewal is working.</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">${rowsHtml}</table>
        <a href="https://statsy.page/dashboard" style="display:inline-block;background:#1a1714;color:#f5f2eb;padding:12px 24px;border-radius:4px;font-size:0.875rem;text-decoration:none;font-weight:600;">View dashboard →</a>
        <p style="margin:24px 0 0;font-size:0.8rem;color:#665d50;line-height:1.6;">Your subscribers didn't get this email.</p>
      </td></tr>
      <tr><td style="border-top:1px solid #e8e2d9;padding:14px 32px;">
        <p style="margin:0;font-size:0.75rem;color:#665d50;">
          <a href="https://statsy.page" style="color:#b83a06;text-decoration:none;font-weight:600;">Statsy</a> · Status pages for everyone
        </p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`,
    }, idempotencyKey);
}

export async function sendRefundAccessRevokedEmail({ to }: { to: string }) {
    return sendEmail("refund", {
        from: "Statsy <noreply@statsy.page>",
        to,
        subject: "Your Statsy refund has been processed",
        html: `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background:#f5f2eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f2eb;padding:40px 20px;">
  <tr><td align="center">
    <table width="520" cellpadding="0" cellspacing="0" style="background:white;border:1.5px solid #1a1714;border-radius:4px;overflow:hidden;max-width:520px;">
      <tr><td style="background:#1a1714;padding:20px 32px;">
        <a href="https://statsy.page" style="text-decoration:none;">
          <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#e8500a;vertical-align:middle;margin-right:7px;"></span>
          <span style="color:#f5f2eb;font-size:1rem;font-weight:900;letter-spacing:-0.04em;vertical-align:middle;">Statsy</span>
        </a>
      </td></tr>
      <tr><td style="padding:32px 32px 28px;">
        <h1 style="margin:0 0 8px;font-size:1.5rem;color:#1a1714;font-weight:900;letter-spacing:-0.04em;line-height:1.2;">Refund processed</h1>
        <p style="margin:0 0 20px;font-size:0.9rem;color:#3d3530;line-height:1.7;">
          Your refund has been processed and your account has been moved back to the Free plan. Your status pages and services are still saved.
        </p>
        <p style="margin:0 0 24px;font-size:0.9rem;color:#3d3530;line-height:1.7;">
          If you'd like to get Pro access again, you can upgrade anytime from your billing page.
        </p>
        <a href="https://statsy.page/billing" style="display:inline-block;background:#1a1714;color:#f5f2eb;padding:12px 24px;border-radius:4px;font-size:0.875rem;text-decoration:none;font-weight:600;">View billing →</a>
        <p style="margin:24px 0 0;font-size:0.8rem;color:#665d50;line-height:1.6;">Questions about your refund? Reply to this email.</p>
      </td></tr>
      <tr><td style="border-top:1px solid #e8e2d9;padding:14px 32px;">
        <p style="margin:0;font-size:0.75rem;color:#665d50;">
          <a href="https://statsy.page" style="color:#b83a06;text-decoration:none;font-weight:600;">Statsy</a> · Status pages for everyone
        </p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`,
    });
}
