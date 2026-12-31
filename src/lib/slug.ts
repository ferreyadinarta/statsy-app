// Subdomains and root paths a status page must not take over.
const RESERVED_SLUGS = new Set([
  "www", "api", "app", "admin", "dashboard", "billing", "login", "signup", "callback",
  "forgot-password", "reset-password", "blog", "tools", "badge", "landing", "terms", "demo", "pay",
  "mail", "status", "support", "help", "docs", "statsy",
]);

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

// Returns an error message, or null when the slug is usable.
export function slugError(slug: string): string | null {
  if (!/^[a-z0-9-]+$/.test(slug)) return "Lowercase letters, numbers, and hyphens only.";
  if (slug.length < 3) return "Slug must be at least 3 characters.";
  if (slug.length > 60) return "Slug must be 60 characters or fewer.";
  if (/^-|-$/.test(slug)) return "Slug can't start or end with a hyphen.";
  if (RESERVED_SLUGS.has(slug)) return "This slug is reserved. Try another.";
  return null;
}

// "acme.com/health" -> "https://acme.com/health". Null when it isn't a public web address.
export function normalizeUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw || /\s/.test(raw)) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".") && !url.hostname.startsWith("[")) return null;
    return url.pathname === "/" && !url.search && !url.hash ? url.origin : url.toString();
  } catch {
    return null;
  }
}

const SHARED_HOSTS = /\.(vercel\.app|netlify\.app|github\.io|pages\.dev|workers\.dev|onrender\.com|fly\.dev|herokuapp\.com|web\.app)$/;

// "https://api.my-app.co.uk" -> "My App"
export function nameFromUrl(url: string): string {
  const host = new URL(url).hostname.replace(/^www\./, "");
  const labels = host.split(".");
  let label = labels[0];
  if (!SHARED_HOSTS.test(host) && labels.length > 2) {
    const secondLevel = /^(co|com|org|net|gov|ac|edu)$/.test(labels[labels.length - 2]);
    label = labels[labels.length - (secondLevel ? 3 : 2)] ?? labels[0];
  }
  return label
    .split("-")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ") || host;
}
