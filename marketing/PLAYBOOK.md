# Statsy Marketing Playbook

What has worked, what hasn't, and the current strategy. The daily agent reads this
first and rewrites it during the weekly review. Keep it under ~150 lines: merge,
don't append forever.

## Goal
More signups that start monitoring a URL. Search clicks (Google, Bing, AI answers) feed that; impressions alone don't count.

## Audience
Indie hackers and small SaaS teams with paying users but no status page.
Pitch angle: paying users deserve uptime transparency; a status page cuts support
emails and churn during outages.

## Strategy (current)
- New domain with little authority: target specific, low-competition searches
  (long-tail), not head terms like "status page".
- Examples of the right size: "how to tell users your app is down", "how to
  announce scheduled maintenance to users". Rejected after checking intent:
  "status page for supabase app" and "free status page with custom domain"
  (see Known lessons).
- Each post answers one question fully, includes a quickAnswer, links to 1–2 other
  Statsy posts, and ends with a soft CTA to /signup.

## Known lessons
- Indexing first: homepage was non-indexable for months (307 + canonical loop, then
  a Cloudflare challenge). Always verify 200 / no noindex / right canonical with a
  Googlebot UA before anything else.
- Claims: false claims (custom domain on Free, wrong subscriber limit, missing
  "Monitoring" incident stage) recurred across several posts, quickAnswers and
  table cells in different wording. When fixing one, grep all of `content/blog/`
  and `public/llms.txt` for the feature/stage name, and bundle cheap fixes into
  whatever commit already touches nearby content.
- Length sweep: meta descriptions over 160 chars slipped into old posts because the
  rule was only applied to new ones. Sweep periodically (all OK as of 2026-10-04).
- Query intent: web-search every candidate phrase and read what ranks, even ones
  already in this table. "status page for supabase app" = people checking whether
  Supabase is down (wrong intent). "free status page with custom domain" = several
  competitors give it free, so an honest answer loses. "cheap status page" needs a
  listicle, and our two listicles are the weakest posts. Prefer how-to / explainer
  questions; skip queries where the honest answer undercuts the pitch.
- Cheap wins: a page at position 8-20 with impressions and 0 clicks is worth a
  title/description rewrite before any new post (done for instatus-alternatives).
- Checks: `node scripts/check-content.mjs` replaces the old build and lint routine. The auto-merge runs it too.
- Competitor claims: 2026-10-11 re-verified StatusPage (custom domain on $29 Hobby, free plan exists) and Better Stack (free page, extra $15); Freshstatus removed (unverified). Always fetch the pricing page in the same run.
- Competitor claims age: the "Instatus has no monitoring / no middle tier" claim was false (Instatus Free has 15 monitors, 2-min checks). Re-verify the competitor table rows (Better Stack, Freshstatus, StatusPage, Kuma) on pricing pages before relying on them; don't claim what competitors lack.
- Deploy proof: `/blog/[slug]` returns 200 with a generic noindex fallback while a
  deploy rolls out. Poll for the post's own title before pinging IndexNow.
- Pipeline: session branches can't push to `main`; the "Agent auto-merge" action
  merges `claude/**` pushes (content paths only). Confirm the commit is on
  `origin/main`; if not within 10 min, flag NEEDS FERREY and stop. LOG.md on
  `main` is the only memory between runs. (Runs 09-28..10-02 were lost this way,
  which also blew the 2-posts-per-week cap.)
- Search Console data lags about 3 days, and new posts take 2 to 4 weeks to settle.

## Where things stand (GSC 12-01..12-28)
- 6 clicks, 2,354 impressions, average position 22.1. 8 signups in 28 days, 26 users. Where they came from is unknown: signup sources are only recorded from January 2027.
- October to December was mostly new posts and "no content change" days. Volume isn't the bottleneck: 21 posts, and most get no clicks.
- Maintenance wording is the demand: the examples post has 1,372 impressions at position 25.9, and its long-tail queries sit at 44 to 54.
- Page 1 with 0 clicks: how-to-reply-to-customer-emails (87 impr, 5.6), how-to-tell-users (76 impr, 9).
- One step from page 1: degraded-vs-outage (173 impr, 15.9).
- status-page-outage-message-examples (12-10) isn't showing in Google at all. Check `?part=index` first.

## Plan for the first weeks of January
Done 12-31, now cooling down until 01-21: the maintenance examples post (messages moved to the first screen, headings match the queries) and degraded-vs-outage (table first, new title). Both alternatives posts have an inbound link now.

1. The two page-1 posts with 0 clicks: read the results page and see what is taking the click (an AI answer, a template site), then make one rewrite each.
2. Outage examples: fix the indexing problem before writing anything similar.
3. Re-check every competitor price in the two alternatives posts, and link to each from two more posts.

## NEEDS FERREY (open)
- Send the messages and posts Ferrey keeps outside this repo (the drafts here are empty)

## Experiments
Columns: started, change, starting numbers, check on, result. Results older than 60 days become one line under Known lessons.

| Started | Change | Starting numbers | Check on | Result |
|---|---|---|---|---|
| 2026-12-03 | New: how-to-reply-to-customer-emails-during-an-outage | none | 2027-01-05 | 87 impr, position 5.6, 0 clicks on 12-28 |
| 2026-12-31 | maintenance-message-examples: 20 messages, new title, headings for website/system/downtime wording, copy buttons, 4 new inbound links | 1,372 impr, position 25.9 | 2027-01-21 | |
| 2026-12-31 | degraded-vs-outage: comparison table first, new title | 173 impr, position 15.9 | 2027-01-21 | |
| 2027-01-01 | instatus-alternatives: prices re-checked, yearly vs monthly and Instatus Pro limits added; statuspage-alternatives date notes | 91 impr, position 15.2 | 2027-01-22 | |
| 2026-12-10 | New: status-page-outage-message-examples | none | 2027-01-05 | not in Google on 12-28 |
| 2026-12-17 | New: how-to-build-a-maintenance-page-503 | none | 2027-01-14 | 4 impr on 12-28 |

The September to November experiments are closed. Title rewrites alone didn't earn clicks (instatus-alternatives, how-to-tell-users).

Positions per query and page come from seo-stats, so they aren't copied here.
