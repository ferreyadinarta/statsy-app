import { escapeHtml } from "@/lib/html";
import { cleanLink, cleanText, dayName, formatTime, toInstant, type When } from "./window";

export const LAYOUTS = [
  ["plain", "Plain"],
  ["bold", "Full color"],
  ["facts", "Fact sheet"],
] as const;
export type Layout = (typeof LAYOUTS)[number][0];

export type PageInput = When & {
  layout: Layout;
  name: string;
  heading: string;
  message: string;
  accent: string;
  link: string;
};

const DEFAULT_ACCENT = "#e8500a";

export const cleanAccent = (value: string) =>
  /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : DEFAULT_ACCENT;

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

// Black or white, whichever reads better on the accent color.
export const textOn = (accent: string) =>
  contrast(accent, "#000000") >= contrast(accent, "#ffffff") ? "#000000" : "#ffffff";

const BASE = `*{box-sizing:border-box;margin:0}
body{min-height:100vh;font:400 18px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-wrap:anywhere}
h1{line-height:1.1;letter-spacing:-.02em;text-wrap:balance}
a{color:inherit;text-underline-offset:3px}`;

const CSS: Record<Layout, (accent: string, on: string) => string> = {
  plain: (accent) => `body{padding:12vh 24px 48px;background:#fff;color:#1b1b1b}
main{max-width:34rem;margin:0 auto}
.name{display:flex;align-items:center;gap:10px;font-weight:600}
.name::before{content:"";width:14px;height:14px;background:${accent}}
h1{margin:28px 0 14px;font-size:clamp(2rem,6vw,2.9rem)}
.back{margin-top:28px;font-weight:600}
.link{margin-top:8px}`,
  bold: (accent, on) => `body{display:flex;padding:clamp(24px,6vw,72px);background:${accent};color:${on}}
main{display:flex;flex-direction:column;width:100%}
.name{font-weight:700}
h1{max-width:14ch;margin:auto 0 18px;padding-top:28px;font-size:clamp(2.6rem,9vw,6rem);line-height:.98}
.message{max-width:36rem;font-size:1.15rem}
.foot{display:flex;flex-wrap:wrap;gap:8px 32px;margin-top:36px;padding-top:18px;border-top:2px solid;font-weight:600}`,
  facts: (accent, on) => `body{display:grid;place-items:center;padding:24px;background:#eceef1;color:#1d2126}
main{width:100%;max-width:33rem;background:#fff;border:1px solid #c9ced6;border-radius:6px;overflow:hidden}
.name{padding:14px 24px;background:${accent};color:${on};font-weight:700}
.text{padding:26px 24px 22px}
h1{margin-bottom:10px;font-size:1.65rem}
dl>div{display:grid;grid-template-columns:8.5rem 1fr;gap:12px;padding:13px 24px;border-top:1px solid #dfe3e8;font-size:1rem}
dt{color:#59616c}
dd{font-weight:600}
@media(max-width:420px){dl>div{grid-template-columns:1fr;gap:0}}`,
};

// Adds the visitor's own time after the written one.
const LOCAL_TIME = `<script>
var t=document.querySelector("time");
if(t&&window.Intl)t.insertAdjacentText("afterend"," ("+new Intl.DateTimeFormat([],{weekday:"short",hour:"2-digit",minute:"2-digit"}).format(new Date(t.dateTime))+" your time)");
</script>`;

export function buildMaintenancePage(input: PageInput): string {
  const name = escapeHtml(cleanText(input.name));
  const heading = escapeHtml(cleanText(input.heading) || "We're down for maintenance");
  const message = escapeHtml(input.message.trim()).replace(/\s*\r?\n\s*/g, "<br>");
  const accent = cleanAccent(input.accent);
  const link = escapeHtml(cleanLink(input.link));
  const linkText = link.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const instant = toInstant(input);
  const back = instant
    ? `<time datetime="${instant.toISOString()}">${dayName(instant, input.timeZone, true)}, ${formatTime(instant, input.timeZone, instant)}</time>`
    : "";

  const nameLine = name ? `<p class="name">${name}</p>` : "";
  const messageLine = message ? `<p class="message">${message}</p>` : "";
  const anchor = link ? `<a href="${link}">${linkText}</a>` : "";

  const bodies: Record<Layout, string[]> = {
    plain: [
      nameLine,
      `<h1>${heading}</h1>`,
      messageLine,
      back && `<p class="back">Expected back: ${back}</p>`,
      anchor && `<p class="link">Updates: ${anchor}</p>`,
    ],
    bold: [
      nameLine,
      `<h1>${heading}</h1>`,
      messageLine,
      (back || anchor) &&
        `<div class="foot">${[back && `<p>Back by ${back}</p>`, anchor && `<p>Updates: ${anchor}</p>`].filter(Boolean).join("")}</div>`,
    ],
    facts: [
      nameLine,
      `<div class="text"><h1>${heading}</h1>${messageLine}</div>`,
      (back || anchor) &&
        `<dl>${[
          back && `<div><dt>Expected back</dt><dd>${back}</dd></div>`,
          anchor && `<div><dt>Updates</dt><dd>${anchor}</dd></div>`,
        ].filter(Boolean).join("")}</dl>`,
    ],
  };

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${heading}${name ? ` | ${name}` : ""}</title>
<style>
${BASE}
${CSS[input.layout](accent, textOn(accent))}
</style>
</head>
<body>
<main>
${bodies[input.layout].filter(Boolean).join("\n")}
</main>
${back ? `${LOCAL_TIME}\n` : ""}</body>
</html>
`;
}

// An HTTP date when the end is known, otherwise an hour in seconds.
export const retryAfter = (when: When) => toInstant(when)?.toUTCString() ?? "3600";

export function serverSnippets(retry: string): { id: string; name: string; note: string; code: string }[] {
  return [
    {
      id: "nginx",
      name: "nginx",
      note: "Save the page as /var/www/maintenance/maintenance.html. Create the file “on” next to it to switch maintenance on, and delete it to switch it off. No reload needed. If you have other location blocks, add the same if line to each.",
      code: `server {
    # keep your existing server settings

    error_page 503 /maintenance.html;

    location = /maintenance.html {
        internal;
        root /var/www/maintenance;
        add_header Retry-After "${retry}" always;
        add_header Cache-Control "no-store" always;
    }

    location / {
        if (-f /var/www/maintenance/on) { return 503; }
        # keep your existing proxy_pass or try_files here
    }
}`,
    },
    {
      id: "next",
      name: "Next.js on Vercel",
      note: "Put the page in public/maintenance.html. Set MAINTENANCE to 1 in your project settings and redeploy; an environment variable change only applies to new deployments. Before Next.js 16, name the file middleware.ts and the function middleware.",
      code: `// proxy.ts
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  if (process.env.MAINTENANCE !== "1") return NextResponse.next();

  const page = await fetch(new URL("/maintenance.html", request.url));
  return new NextResponse(await page.text(), {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Retry-After": "${retry}",
      "Cache-Control": "no-store",
    },
  });
}

export const config = { matcher: "/((?!maintenance\\\\.html$).*)" };`,
    },
    {
      id: "cloudflare",
      name: "Cloudflare Workers",
      note: "Route the Worker in front of your site and keep the page next to it. Set the variable MAINTENANCE to 1 to switch it on. It still answers when your own server is off.",
      code: `// src/index.js
import page from "./maintenance.html";

export default {
  async fetch(request, env) {
    if (env.MAINTENANCE !== "1") return fetch(request);

    return new Response(page, {
      status: 503,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Retry-After": "${retry}",
        "Cache-Control": "no-store",
      },
    });
  },
};`,
    },
    {
      id: "express",
      name: "Express",
      note: "Add this before your other routes, then restart the app with MAINTENANCE=1.",
      code: `const path = require("node:path");

app.use((req, res, next) => {
  if (process.env.MAINTENANCE !== "1") return next();

  res
    .status(503)
    .set("Retry-After", "${retry}")
    .set("Cache-Control", "no-store")
    .sendFile(path.join(__dirname, "maintenance.html"));
});`,
    },
  ];
}
