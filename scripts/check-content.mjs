#!/usr/bin/env node
// Checks blog posts before they go live. No install or build needed.
//   node scripts/check-content.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const BLOG = path.join(ROOT, "content", "blog");
const REQUIRED = ["title", "description", "quickAnswer", "date", "author", "tags"];
const HYPE = /\b(revolutionary|game-?changer|cutting-edge|seamless(?:ly)?|supercharge|unleash|in today's fast-paced|delve|elevate your|look no further|ultimate guide)\b/i;
const FALSE_CLAIMS = [
  [/\bfree plan\b[^.\n]{0,60}\b(includes?|comes with|gives you)\b[^.\n]{0,40}\bcustom domain/i, "custom domain is Pro only"],
  [/\bstatsy\b(?![^.\n]{0,40}\b(?:not|no|never|doesn't|can't)\b)[^.\n]{0,80}\b(sends?|supports?|offers?|has|includes?)\b(?![^.\n]{0,20}\b(no|not)\b)[^.\n]{0,30}\b(SMS|phone calls?|on-call)\b/i, "Statsy has no SMS, calls or on-call"],
  [/\b(trusted by|used by|loved by) (thousands|hundreds|[\d,]+)/i, "no customer numbers"],
];

const errors = [];
const warnings = [];
const files = fs.readdirSync(BLOG).filter((f) => /\.mdx?$/.test(f));
const slugs = new Set(files.map((f) => f.replace(/\.mdx?$/, "")));
const linkedTo = new Set();
const titles = new Map();
const today = new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString().slice(0, 10);

const appRoute = (p) => ["", "blog", "signup", "login", "demo", "terms", "tools"].includes(p.split("/")[1] ?? "")
  && (!p.startsWith("/tools/") || fs.existsSync(path.join(ROOT, "src/app", p, "page.tsx")));

for (const file of files) {
  const slug = file.replace(/\.mdx?$/, "");
  const bad = (msg) => errors.push(`${file}: ${msg}`);
  const warn = (msg) => warnings.push(`${file}: ${msg}`);
  const raw = fs.readFileSync(path.join(BLOG, file), "utf8").replace(/\r\n/g, "\n");
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) { bad("frontmatter is missing or not closed"); continue; }
  const [, head, body] = match;
  const meta = Object.fromEntries([...head.matchAll(/^(\w+):\s*(.*)$/gm)].map(([, k, v]) => [k, v.replace(/^(["'])([\s\S]*)\1$/, "$2").trim()]));

  for (const key of REQUIRED) if (!meta[key]) bad(`frontmatter "${key}" is missing`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) bad("file name must be lower-case words joined by hyphens");
  for (const key of ["date", "updated"]) {
    if (!meta[key]) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(meta[key])) bad(`"${key}" must look like 2027-01-31`);
    else if (meta[key] > today) bad(`"${key}" is in the future`);
  }
  if ((meta.description ?? "").length > 160) bad(`description is ${meta.description.length} characters (160 at most)`);
  if ((meta.title ?? "").length > 70) warn(`title is ${meta.title.length} characters and may be cut off in search`);
  if (titles.has(meta.title)) bad(`same title as ${titles.get(meta.title)}`);
  titles.set(meta.title, file);
  if (/^# /m.test(body.replace(/```[\s\S]*?```/g, ""))) bad('starts a second H1 ("# "); use "## "');
  if ((body.match(/^```/gm) ?? []).length % 2) bad("a code block is not closed");

  const words = body.split(/\s+/).length;
  if (words < 500) warn(`only ${words} words`);
  const prose = body.replace(/```[\s\S]*?```/g, "");
  const hype = prose.match(HYPE);
  if (hype) warn(`sounds like an ad: "${hype[0]}"`);
  for (const [pattern, why] of FALSE_CLAIMS) {
    const hit = `${head}\n${prose}`.match(pattern);
    if (hit) warn(`check this claim (${why}): "${hit[0].slice(0, 110)}"`);
  }

  let internal = 0;
  for (const [, href] of prose.matchAll(/\]\(([^)\s]+)[^)]*\)|href="([^"]+)"/g).map((m) => [m[0], m[1] ?? m[2]])) {
    const own = href.replace(/^https:\/\/statsy\.page(?=\/|$)/, "").split(/[?#]/)[0];
    if (!own.startsWith("/")) continue;
    if (own.startsWith("/blog/")) {
      const target = own.slice(6).replace(/\/$/, "");
      if (!slugs.has(target)) bad(`links to a post that doesn't exist: ${own}`);
      if (target !== slug) { linkedTo.add(target); internal++; }
    } else if (!appRoute(own)) bad(`links to a page that doesn't exist: ${own}`);
  }
  if (!internal) warn("doesn't link to any other post");
}
for (const slug of slugs) if (!linkedTo.has(slug)) warnings.push(`${slug}: no other post links here`);

for (const w of warnings) console.log(`warning  ${w}`);
for (const e of errors) console.log(`ERROR    ${e}`);
console.log(`${files.length} posts, ${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
