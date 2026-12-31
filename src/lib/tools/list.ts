export type Tool = { slug: string; name: string; summary: string; sample: string };

export const TOOLS: Tool[] = [
  {
    slug: "maintenance-message-generator",
    name: "Maintenance message generator",
    summary: "Fill in the time and what's affected, and get wording for a banner, email, status page or social post.",
    sample: "Planned maintenance on 19 Jan, 02:00 to 03:00 UTC. The dashboard will be unavailable for up to an hour.",
  },
  {
    slug: "maintenance-page-generator",
    name: "Maintenance page generator",
    summary: "Make a “down for maintenance” page as one HTML file, with the server config to send it as a 503.",
    sample: "HTTP/1.1 503 Service Unavailable\nRetry-After: 3600",
  },
  {
    slug: "uptime-calculator",
    name: "Uptime calculator",
    summary: "Turn an uptime percentage into the downtime it allows, or your downtime into a percentage.",
    sample: "99.9% uptime allows 43m 12s of downtime in a 30-day month.",
  },
  {
    slug: "website-down-checker",
    name: "Website down checker",
    summary: "Enter an address and see whether the site answers, with its status code and response time.",
    sample: "example.com is up\nHTTP 200 in 142ms",
  },
];

// Bump when the tools change.
export const TOOLS_UPDATED = "2026-12-31";
