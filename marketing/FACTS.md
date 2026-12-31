# Statsy Facts (source of truth)

Every public claim about Statsy (blog, llms.txt, metadata) must match this file.
If the code disagrees with this file, the code wins: fix this file and log it.
Plan limits live in `src/lib/plan-shared.ts`; pricing copy lives in `public/landing/index.html`.

## Product
- Status page SaaS for indie developers and small teams. Live at https://statsy.page
- Built and run solo by Ferrey Adinarta (@Ferrey435491 on X)
- Stack: Next.js on Vercel, Supabase, Paddle billing, Resend email

## Plans
| | Free ($0, forever) | Pro ($15/mo or $144/yr) |
|---|---|---|
| Status pages | 1 | 3 |
| Services per page | 10 | 50 |
| Email subscribers | 50 | 500 |
| Incident history | 7 days | 90 days |
| Monitoring interval | every 5 min | every 1 min, custom per service |
| Domain | Statsy subdomain only (`slug.statsy.page`) | Custom domain |
| Embeddable status badge | Yes, with a "Powered by Statsy" link | Yes, no Statsy link |
| Statsy branding | Shown | Removable |

- No credit card required for Free.
- A "Business" plan is NOT available. Do not mention it as a current offer.

## Features (all plans unless noted)
- Automated URL monitoring: 5s timeout; a failed check is repeated about a minute later, and 2 failures in a row mark the service down; 2 good checks in a row mark it recovered; 2xx slower than 3s (twice) = degraded; 401/403 count as up
- On Free, expect 1 to 6 minutes between a site going down and the page changing
- Outage log: automatic record of when each monitored outage started and ended
- Services: operational / degraded / outage
- Incidents with timeline updates: investigating / identified / monitoring / resolved
- Scheduled maintenance windows (1 active on Free, no limit on Pro)
- Email alerts to the owner and subscribers, only on status change
- Discord or Slack webhook alerts for the page owner (both plans)
- Daily uptime history and % per monitored service (7 days Free, 90 days Pro), recorded from when v2 went live
- SSL certificate warnings to the page owner by email 14, 7, 3 and 1 days before expiry and once expired, plus Slack or Discord if connected (both plans; checked once a day; subscribers are not told; very short-lived certificates get fewer warnings)
- RSS feed of incidents and maintenance on every public page, at `/feed.xml`
- Daily average response time chart per service on the dashboard (needs 5 measured days)
- Weekly email report to the owner with uptime, outages and response times; can be turned off
- Free tools with no account, at /tools: maintenance message generator, maintenance page generator, uptime calculator, website down checker
- The homepage runs one real check on any address a visitor enters, without an account
- One-step setup: paste a URL to get a page with monitoring on
- Live-updating public page
- Embeddable badge (iframe) + public JSON badge API (both plans; Free badges carry a "Powered by Statsy" link)

## Never claim
- Custom domain on the Free plan
- SMS, on-call, or generic webhook alerts (not built; only Discord and Slack webhooks exist)
- Customer counts, uptime SLAs, or testimonials that aren't in this file
- Anything about a competitor without a source URL checked in the same run
