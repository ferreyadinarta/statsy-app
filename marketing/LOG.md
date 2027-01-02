# Marketing Log

Newest entry first. One entry per run: date, health check, what was done, why,
what to check next time. Keep entries short.

## 2027-01-02
- Numbers: signups n/a (db_failed) / started monitoring n/a / 6 clicks (+4) / 2,327 impressions (+50%) / position 22.3 (from 24.0), 28d
- Did: Saturday outreach. Drafted a DEV article in marketing/OUTREACH.md that carries the maintenance messages and a canonical link to the examples post. No content or page changes.
- Why: maintenance-message-examples is "rising" (1,386 impr, position 26.2) and is in its cool-down until 01-21, so links from other sites are the only lever left. Show HN and Indie Hackers were rejected: Show HN excludes blog posts and sign-up pages, and Indie Hackers blocked my fetch, so I couldn't read its rules. Reddit blocked the fetch as well.
- Check on: 2027-01-21
- NEEDS FERREY: post the DEV draft from OUTREACH.md if you're happy with it.

## 2027-01-01
- Numbers: signups n/a (db_failed) / started monitoring n/a / 6 clicks (+4) / 2,345 impressions (+56%) / position 22.2 (from 24.3), 28d
- Did: Friday compare. instatus-alternatives and statuspage-alternatives re-checked against Instatus, Better Stack and Atlassian pricing pages. Instatus Pro is $20/mo or $15 billed yearly, with 30s checks and 5,000 subscribers; the post now says so and where Statsy is behind. Better Stack free row fixed (10 monitors, 1,000 subscribers). Description says Jan 2027.
- Why: instatus-alternatives lost impressions (289 to 91) and "instatus alternative" sits at 13.6. It is #7 for that query, behind vendor and review-site lists. Top results for "best free status page" are Better Stack's own roundup and other vendor lists; Better Stack, Instatus, Pulsetic and Status Tiger get named most.
- Check on: 2027-01-22
- NEEDS FERREY: seo-stats `?part=signups` still returns db_failed.

## 2026-12-31 (fourth entry)
- Did: signup sources now survive the trip from the homepage to signup, for email, Google and GitHub accounts. Before, a visitor from a badge or a campaign link was recorded as "/". Server functions moved next to the database, and status pages load their data in parallel.
- Rejected: "Freshping alternative" (it closed in March 2026, but strong sites already hold the results) and "Freshstatus alternative" (no official source says it closed).
- Next: from January, read `bySource` to see which links bring signups.

## 2026-12-31 (third entry)
- Did: maintenance-message-examples now has 20 messages, a new title, and headings for "website maintenance", "website downtime", "system maintenance" and "maintenance page examples". Four more posts link to it. Every quoted message on the blog has a copy button, and multi-line templates keep their line breaks.
- Why: the query list for the page shows its biggest searches at positions 43 to 65, so ranking is the problem and not the snippet.
- Next: leave this page alone until the check date. More links from other sites would help it most.
- Check on: 2027-01-21

## 2026-12-31 (second entry, new way of working)
- Did: restructured maintenance-message-examples (short messages first, 16 in total) and degraded-vs-outage (comparison table first). Added inbound links to both alternatives posts and to degraded-vs-outage.
- Why: 1,372 impr at 25.9 and 173 impr at 15.9, the two biggest openings. The first screen of both was introduction, not the answer. This replaces the 12-29 maintenance edit, so measure from today.
- Changed: seo-stats now returns ranked `opportunities`, signups by source and index status. `scripts/check-content.mjs` runs before every merge. The instructions live in `marketing/AGENT_PROMPT.md`.
- Check on: 2027-01-21

## 2026-12-31
- Health: OK. Homepage (canonical https://statsy.page), /blog, /sitemap.xml, /robots.txt and all 24 sitemap URLs: 200 for Googlebot UA, no cf-mitigated, no noindex (header or meta).
- Stats (GSC 2026-12-01..12-28): 6 clicks, 2354 impressions, avg position 22.1. Signups: 8 in 28d (latest 12-29), 26 total users, 7 status pages created (signups endpoint works again). Brand "statsy" 184 impr pos 5.6, 1 click; maintenance-message-examples 1372 impr, 3 clicks, pos 25.9; maintenance-announce 136 impr, 1 click, pos 38.9; degraded-vs-outage 173 impr pos 15.9 (slowly improving); post-incident-review 39 impr, 1 click.
- Did: no content change (log-only run).
- Why: flat; the 12-29 maintenance-examples edit and Nov/Dec posts are too fresh to judge before ~01-05.
- Result/observation: flat; holiday low traffic.
- Next: Mon 01-04 weekly review; judge Nov/Dec posts and the maintenance-examples edit ~01-05. New post allowed (last 12-17) only if a closely matching query turns up.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Request indexing in Search Console for /blog/status-page-outage-message-examples (12-10). Find out why Vercel disabled the deployment on 12-01.

## 2026-12-30
- Health: OK. Homepage (canonical https://statsy.page), /blog, /sitemap.xml, /robots.txt and all 24 sitemap URLs: 200 for Googlebot UA, no cf-mitigated, no noindex meta.
- Stats (GSC 2026-11-30..12-27): 6 clicks, 2344 impressions, avg position 22.0. Brand "statsy" 186 impr pos 5.7, 1 click; "application downtime" 17 impr pos 13.8. Signups and per-page detail: second call to the endpoint timed out (40s), not retried further.
- Did: no content change (log-only run).
- Why: flat (+0.3% impressions vs 12-29); 12-29 maintenance-examples edit and Nov/Dec posts too fresh to judge before ~01-05.
- Result/observation: flat; holiday low traffic.
- Next: judge Nov/Dec posts and the maintenance-examples edit ~01-05; Monday 01-04 weekly review. New post allowed (last 12-17), but only if a closely matching query is found.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Request indexing in Search Console for /blog/status-page-outage-message-examples (12-10). Find out why Vercel disabled the deployment on 12-01. seo-stats endpoint was slow/timing out for signups today (db_failed the last 2 days).

## 2026-12-29
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all sitemap URLs: 200 for Googlebot UA, no cf-mitigated, no robots noindex meta (503 post contains the word "noindex" in body text only).
- Stats (GSC 2026-11-29..12-26): 6 clicks, 2337 impressions, avg position 22.2. Signups: endpoint still returns `db_failed`. maintenance-message-examples 1322 impr, 3 clicks, pos 26.1; maintenance-announce 150 impr, pos 37.1; post-incident-review 39 impr, 1 click; /blog 25 impr pos 16.9.
- Did: extended `content/blog/maintenance-message-examples-for-your-website.mdx` with a "Short maintenance messages for a website" section (planned / in-progress / site down / under maintenance / server maintenance one-liners) and moved the 503 guide link into it. Title/description untouched.
- Why: long-tail queries ("planned maintenance message" 53 impr pos 50, "site maintenance message" 44 pos 50, "site down message" 28 pos 44, "maintenance website message" 30 pos 54) had no matching wording on the page.
- Result/observation: build fails only on the known Supabase-env /login error; frontmatter parses, lint run. Judge the effect ~01-05.
- Next: judge Nov/Dec posts ~01-05; if the maintenance page position does not move, consider a separate "maintenance page examples" design/copy post. New post allowed.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Request indexing in Search Console for /blog/status-page-outage-message-examples (12-10). Find out why Vercel disabled the deployment on 12-01. seo-stats signups return `db_failed` (2 days running).

## 2026-12-28
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 24 sitemap URLs: 200 for Googlebot UA, no cf-mitigated, no noindex meta.
- Stats (GSC 2026-11-28..12-25): 6 clicks, 2302 impressions, avg position 22.0. Signups: endpoint returned `db_failed` (logged, not retried further). maintenance-message-examples 1289 impr, 3 clicks, pos 25.8; maintenance-announce 151 impr, 1 click, pos 37.3; post-incident-review 39 impr, 1 click; degraded-vs-outage 186 impr pos 16.1 (improving after 12-24 edit, from 17.3); email-reply 87 impr pos 5.6; how-to-tell-users 76 pos 9; instatus-alternatives 85 pos 15.6.
- Did: Monday weekly review. Rewrote PLAYBOOK "Next steps". No content change, marketing/ only.
- Why: review due; nothing in data justifies a new post over improving the maintenance-examples post (largest impression source, long-tail queries at pos 40-55).
- Result/observation: flat. Clicks come only from maintenance pages. Outage-examples (12-10) still absent from GSC after 18 days.
- Next: improve `maintenance-message-examples-for-your-website` with planned / site-down / website-text variants (see PLAYBOOK); judge Nov/Dec posts ~01-05.
- NEEDS FERREY: off-site mentions/links (X, Indie Hackers, directories). Request indexing in Search Console for /blog/status-page-outage-message-examples (12-10). Find out why Vercel disabled the deployment on 12-01. Signups stat returned db_failed today: check the seo-stats endpoint's DB query if it persists.

## 2026-12-27
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all sitemap URLs: 200 for Googlebot UA, no cf-mitigated, no noindex meta.
- Stats (GSC to ~12-24): 6 clicks, 2309 impressions, avg position 22.2. Signups: 7 in 28d (latest 12-22), 25 total users, 6 status pages. maintenance-message-examples 1286 impr, 3 clicks, pos 25.9; maintenance-announce 156 impr, 1 click, pos 37.8; post-incident-review 39 impr, 1 click; /blog 25 impr pos 16.9.
- Did: no content change (log-only run; Sunday, holiday low traffic).
- Why: nothing moved notably (+1% impressions vs 12-26); 12-24 edit and Nov/Dec posts too fresh to judge.
- Result/observation: flat.
- Next: Mon 12-28 weekly review; judge Nov/Dec posts ~01-05. New post allowed.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Request indexing in Search Console for /blog/status-page-outage-message-examples (12-10). Find out why Vercel disabled the deployment on 12-01.

## 2026-12-26
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all sitemap URLs: 200 for Googlebot UA, no cf-mitigated, no noindex meta.
- Stats (GSC to ~12-23): 6 clicks, 2316 impressions, avg position 22.5. Signups: 7 in 28d (latest 12-22), 25 total users. maintenance-message-examples 1278 impr, 3 clicks, pos 26.1; maintenance-announce 163 impr, 1 click, pos 37.5; post-incident-review 39 impr, 1 click; /blog 26 impr pos 16.9.
- Did: no content change (log-only run).
- Why: nothing moved notably (+1% impressions vs 12-25); 12-24 edit and Nov/Dec posts too fresh to judge.
- Result/observation: flat; holiday low traffic.
- Next: Mon 12-28 weekly review; judge Nov/Dec posts ~01-05. New post allowed.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Request indexing in Search Console for /blog/status-page-outage-message-examples (12-10). Find out why Vercel disabled the deployment on 12-01.

## 2026-12-25
- Health: OK. Homepage (canonical https://statsy.page), /blog, /sitemap.xml, /robots.txt and all sitemap URLs: 200 for Googlebot UA, no cf-mitigated, no noindex (header or meta).
- Stats (GSC 2026-11-25..12-22): 6 clicks, 2283 impressions, avg position 22.7. Signups: 8 in 28d (latest 12-22), 25 total users, 7 status pages. Brand 194 impr (pos 5.6, 1 click); maintenance-message-examples 1259 impr, 3 clicks, pos 26.4; maintenance-announce 170 impr, 1 click, pos 37.1; post-incident-review 39 impr, 1 click, pos 16.4; /blog 26 impr pos 16.9; "application downtime" 23 impr pos 11.9; "degradation of service" 6 impr pos 43.8 (data predates the 12-24 edit).
- Did: no content change (log-only run).
- Why: 12-24 edit to degraded-vs-outage is too fresh to judge; recent posts show little; nothing in GSC moved notably (impressions +0.4% vs 12-24).
- Result/observation: flat. Christmas Day, low traffic expected.
- Next: Mon 12-28 weekly review (check degraded-vs-outage position after the edit, outage-examples and 503 posts in byPage). New post allowed (last 12-17).
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Please request indexing in Search Console for /blog/status-page-outage-message-examples (12-10, no impressions yet). Also: find out why Vercel disabled the deployment on 12-01.

## 2026-12-24
- Health: OK. Homepage (canonical https://statsy.page), /blog, /sitemap.xml, /robots.txt and all 24 sitemap URLs: 200 for Googlebot UA, no cf-mitigated, no noindex (header or meta).
- Stats (GSC 2026-11-24..12-21): 6 clicks, 2297 impressions, avg position 22.9. Signups: 9 in 28d (latest 12-22), 25 total users, 8 status pages. Brand 194 impr (pos 5.6, 1 click); maintenance-message-examples 1256 impr, 3 clicks, pos 26.7; maintenance-announce 186 impr, 1 click, pos 36.5; degraded-vs-outage 197 impr pos 16.8, 0 clicks; email-reply 64 impr pos 4.9; post-incident-review 39 impr, 1 click; 503 post 3 impr pos 7.3. Outage-examples (12-10) still absent from byPage.
- Did: extended `content/blog/degraded-vs-outage-status-page.mdx` with a short "What degradation of service means" section (definition + how it differs from outage). No new post.
- Why: the page has 197 impr at pos 16.8 and queries like "degradation of service" (6 impr, pos 44), "degraded status meaning", "degraded service meaning" had no direct definition on it. Recent new posts show little, so improving a page that already gets impressions beats adding a 22nd post. Title/description left alone (playbook: don't tweak again).
- Result/observation: build fails only on the known Supabase-env /login error; frontmatter of all posts parses, descriptions <=160. Impressions flat (+1% vs 12-23).
- Next: 12-25+ log-only unless GSC shows something moving; weekly review Mon 12-28; judge Nov/Dec posts ~01-05. Watch whether degraded-vs-outage moves from pos 17 after this edit.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Please request indexing in Search Console for /blog/status-page-outage-message-examples (12-10, no impressions yet). Also: find out why Vercel disabled the deployment on 12-01.

## 2026-12-23
- Health: OK. Homepage (canonical https://statsy.page), /blog, /sitemap.xml, /robots.txt and all 24 sitemap URLs: 200 for Googlebot UA, no cf-mitigated, no robots noindex meta.
- Stats (GSC window ends ~12-20): 6 clicks, 2280 impressions, avg position 23. Signups: 9 in 28d (latest 12-22), 25 total users, 8 status pages. Brand 197 impr (pos 5.6, 1 click); `maintenance-message-examples-for-your-website` 1227 impr, 3 clicks, pos 26.9; maintenance-announce 195 impr, 1 click, pos 35.9; degraded-vs-outage 194 pos 16.9; instatus-alternatives 73 pos 16.5; how-to-tell-users 71 pos 9.9; email-reply 53 impr pos 4.8; post-incident-review 39 impr, 1 click; 503 post 3 impr pos 7.3. Outage-examples (12-10) still absent from byPage. "application downtime" 26 impr pos 13.5.
- Did: no content change (log-only run).
- Why: weekly cap (last post 12-17, next allowed 12-24).
- Result/observation: flat vs 12-22 (+0.3% impressions, clicks 6). Nothing moved notably.
- Next: 12-24 new post: long-tail maintenance variant ("down for maintenance page" 10 impr pos 46) or extend degraded-vs-outage for "degradation of service" (6 impr pos 44).
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Please request indexing in Search Console for /blog/status-page-outage-message-examples (12-10, no impressions yet). Also: find out why Vercel disabled the deployment on 12-01.

## 2026-12-22
- Health: OK. Homepage (canonical https://statsy.page), /blog, /sitemap.xml, /robots.txt and all 24 sitemap URLs: 200 for Googlebot UA, no cf-mitigated, no noindex (header or meta).
- Stats (GSC 2026-11-22..12-19 window): 6 clicks, 2274 impressions, avg position 23.2. Signups: 8 in 28d (latest 12-18), 24 total users, 7 status pages created. Brand 198 impr (pos 5.7, 1 click); `maintenance-message-examples-for-your-website` 1224 impr, 3 clicks, pos 27.2; maintenance-announce 199 impr, 1 click, pos 35.9; degraded-vs-outage 192 pos 17.1; instatus-alternatives 72 pos 16.3; how-to-tell-users 70 pos 9.6; email-reply 50 impr pos 4.8; post-incident-review 38 impr, 1 click; 503 post first appears (1 impr, pos 6). Outage-examples (12-10) still absent from byPage. "application downtime" 27 impr pos 13.
- Did: no content change (log-only run).
- Why: weekly cap (last post 12-17, next allowed 12-24).
- Result/observation: impressions flat to +1% vs 12-21, clicks flat. Outage-examples post still has no impressions 12 days after publish.
- Next: 12-24 new post: long-tail maintenance variant or extend degraded-vs-outage for "degradation of service" (6 impr pos 44).
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Please request indexing in Search Console for /blog/status-page-outage-message-examples (12-10, no impressions yet). Also: find out why Vercel disabled the deployment on 12-01.

## 2026-12-21
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 24 sitemap URLs: 200 for Googlebot UA, no cf-mitigated, no noindex header or robots meta.
- Stats (GSC 2026-11-21..12-18): 6 clicks, 2246 impressions, avg position 23.3. Signups: 10 in 28d (latest 12-18), 24 total users, 9 status pages. Brand 198 impr (pos 5.7, 1 click); `maintenance-message-examples-for-your-website` 1203 impr, 3 clicks, pos 27.2; maintenance-announce 204 impr, 1 click, pos 35.9; degraded-vs-outage 186 pos 17.3; instatus-alternatives 73 pos 15.9 (slipping); how-to-tell-users 72 pos 10.0; email-reply 48 impr pos 4.8; post-incident-review 33 impr, 1 click; Twitter post 5 impr pos 26. Outage-examples (12-10) and 503 (12-17) still absent from byPage. "application downtime" 28 impr pos 12.9.
- Did: Monday weekly review. Rewrote PLAYBOOK "Next steps". No content change, no build needed (marketing/ only).
- Why: weekly cap (last post 12-17, next allowed 12-24); review due.
- Result/observation: impressions +16% over 4 weeks, clicks flat ~6, still only maintenance pages earn clicks. Recent posts show little; judge after ~01-05.
- Next: 12-24 new post on a long-tail variant (see PLAYBOOK) or extend degraded-vs-outage for "degradation of service meaning".
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Please request indexing in Search Console for /blog/status-page-outage-message-examples (12-10, still no impressions) and /blog/how-to-build-a-maintenance-page-503. Also: find out why Vercel disabled the deployment on 12-01.

## 2026-12-20
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 24 sitemap URLs: 200 for Googlebot UA, no cf-mitigated, no noindex (header or meta).
- Stats (GSC 2026-11-20..12-17): 6 clicks, 2184 impressions, avg position 23.1. Signups: 10 in 28d (latest 12-18), 24 total users, 9 status pages. Brand 200 impr (pos 5.8, 1 click); `maintenance-message-examples-for-your-website` 1166 impr, 3 clicks, pos 27.3; maintenance-announce 208 impr, 1 click, pos 36.1; degraded-vs-outage 181 pos 17.5; instatus-alternatives 69 pos 14.1; how-to-tell-users 76 pos 10.1; email-reply post 38 impr pos 4.6; post-incident-review 31 impr, 1 click, pos 15.7; Twitter post 4 impr pos 18.5. "application downtime" 29 impr pos 12.7. Outage-examples (12-10) and 503 (12-17) posts still absent from byPage (data ends 12-17).
- Did: no content change (log-only run; Sunday).
- Why: weekly cap (last post 12-17, next allowed 12-24).
- Result/observation: impressions +2.1% vs 12-19; 28d clicks 7 -> 6 only because older days rolled off. Outage-examples post is absent 10 days after publish: possible indexing lag or not indexed.
- Next: 12-21 Monday weekly review. 12-24 new post (long-tail maintenance/outage copy-paste variant). Flag the outage-examples post for URL Inspection if still absent then.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01. Please run URL Inspection / request indexing in Search Console for /blog/status-page-outage-message-examples (published 12-10, still no impressions) and the 11-26 and 12-17 posts.

## 2026-12-19
- Health: OK. Homepage (canonical https://statsy.page), /blog, /sitemap.xml, /robots.txt and all 24 sitemap URLs: 200 for Googlebot UA, no cf-mitigated, no noindex header.
- Stats (GSC 2026-11-19..12-16): 7 clicks, 2139 impressions, avg position 23.4. Signups: 10 in 28d (latest 12-18), 24 total users, 9 status pages. Brand 201 impr (pos 5.8, 2 clicks); `maintenance-message-examples-for-your-website` 1114 impr, 3 clicks, pos 27.9; maintenance-announce 220 impr, 1 click, pos 35.8; degraded-vs-outage 182 pos 17.9; instatus-alternatives 72 pos 13.5; how-to-tell-users 78 pos 10.0; email-reply post 30 impr pos 5.2; Twitter post 3 impr pos 22.7; post-incident-review 29 impr, 1 click. "application downtime" 30 impr pos 12.4. Outage-examples (12-10) and 503 (12-17) posts still absent from byPage.
- Did: no content change (log-only run; Saturday).
- Why: weekly cap (last post 12-17, next allowed 12-24).
- Result/observation: impressions +2.4% vs 12-18, clicks flat at 7. Outage-examples post still absent 9 days after publish (data ends 12-16): possible indexing lag.
- Next: 12-24 new post (long-tail maintenance/outage copy-paste variant). If outage-examples is still absent from GSC by 12-22, flag it for URL Inspection.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01. Optionally request indexing in Search Console for the 11-26, 12-10 and 12-17 posts.

## 2026-12-18
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 23 sitemap URLs: 200 for Googlebot UA, no cf-mitigated. The 503 post matches "noindex" only because its body text discusses the meta tag (no robots meta on the page).
- Stats (GSC 2026-11-18..12-15): 7 clicks, 2090 impressions, avg position 23.7. Signups: 9 in 28d (latest 12-15), 23 total users, 9 status pages. Brand 199 impr (pos 5.9, 2 clicks); `maintenance-message-examples-for-your-website` 1074 impr, 3 clicks, pos 28.2; maintenance-announce 232 impr, 1 click, pos 35.4; degraded-vs-outage 167 pos 18.2; instatus-alternatives 76 pos 13.1; how-to-tell-users 77 pos 10.2; post-incident-review-template 27 impr, 1 click, pos 15.7 (first click). email-reply post now shows: 22 impr pos 5.4. "application downtime" 31 impr pos 12.2.
- Did: no content change (log-only run).
- Why: weekly cap (last post 12-17, next allowed 12-24).
- Result/observation: impressions +3.5% vs 12-17, clicks 6 -> 7. Twitter and outage-examples posts still absent from byPage (data ends 12-15); the 503 post too (only 1 day of data).
- Next: 12-24 new post (long-tail maintenance/outage copy-paste variant or "application downtime"); recheck the newest posts in GSC ~12-21.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01. Optionally request indexing in Search Console for the 11-26, 12-10 and 12-17 posts.

## 2026-12-17
- Health: OK. Homepage (canonical https://statsy.page), /blog, /sitemap.xml, /robots.txt and all 23 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC 2026-11-17..12-14): 6 clicks, 2018 impressions, avg position 24.1. Signups: 10 in 28d (latest 12-15), 23 total users, 9 status pages. Brand 198 impr (pos 5.9, 2 clicks); `maintenance-message-examples-for-your-website` 1013 impr, 3 clicks, pos 29.1; maintenance-announce 255 impr, 1 click, pos 34.7; degraded-vs-outage 170 pos 19.1; instatus-alternatives 72 pos 13.4, 0 clicks; how-to-tell-users 77 pos 10.2. email-reply post 12 impr pos 4.8; Twitter post 1 impr pos 1; outage-examples (12-10) still absent. "application downtime" 32 impr pos 11.9.
- Did: new post `content/blog/how-to-build-a-maintenance-page-503.mdx` (~1250 words: 503 + Retry-After + Cache-Control, nginx/CDN/platform options, minimal HTML page, API JSON 503, curl test, checklist). Backlink added from `maintenance-message-examples-for-your-website.mdx`; the post links to that and to how-to-announce-scheduled-maintenance. Build fails only on the known Supabase-env /login error; lint = same 8 errors / 7 warnings; all frontmatter parses, descriptions <=160.
- Why: cap allows (last post 12-10). The maintenance cluster is the only one earning clicks and the "maintenance page" queries sit at pos 40-60 with ~100 impr; searched the technical angle and results are scattered docs (MDN, Cloudflare snippet, specification.website), none a small-team how-to. Rejected "application downtime": head term dominated by enterprise APM/vendor posts. Only MDN/Cloudflare-sourced technical claims; no competitor claims; Statsy claims match FACTS.md.
- Result/observation: auto-merge landed on main; post confirmed live (title found in HTML); IndexNow ping run (output tail checked). Intent/volume unverified: experiment.
- Next: no new post until 12-24. Recheck the three newest posts in GSC around 12-21.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01. Optionally request indexing in Search Console for the 11-26, 12-03 and 12-10 posts and the new one.

## 2026-12-16
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 23 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC 2026-11-16..12-13): 6 clicks, 1954 impressions, avg position 24.3. Signups: 10 in 28d (latest 12-15), 23 total users, 9 status pages. Brand 200 impr (pos 6.0, 2 clicks); `maintenance-message-examples-for-your-website` 963 impr, 3 clicks, pos 29.2; maintenance-announce 256 impr, 1 click, pos 35.8; degraded-vs-outage 173 pos 19.4; instatus-alternatives 75 pos 12.9, 0 clicks; how-to-tell-users 77 pos 10.2. "application downtime" 32 impr pos 11.9.
- Did: no content change (log-only run).
- Why: weekly cap (last post 12-10, next allowed 12-17).
- Result/observation: first appearance in byPage of the email-reply post (3 impr, pos 2.3, tiny sample); status-page-email-notifications 4 impr pos 4.8; Twitter and outage-examples posts still absent (data ends 12-13).
- Next: 12-17 new example/template post on a long-tail variant (e.g. "scheduled maintenance notice", "temporarily down for maintenance message", "application downtime"); web-check intent first.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01. Optionally request indexing for the 11-26 and 12-10 posts in Search Console.

## 2026-12-15
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 22 sitemap URLs (incl. /demo): 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC 2026-11-15..12-12): 6 clicks, 1912 impressions, avg position 24.2. Signups: 9 in 28d (latest 12-10), 22 total users, 9 status pages. Brand 201 impr (pos 5.9, 2 clicks); `maintenance-message-examples-for-your-website` 922 impr, 3 clicks, pos 29.2; maintenance-announce 254 impr, 1 click, pos 35.9; degraded-vs-outage 178 pos 19.6; instatus-alternatives 90 pos 12.5, 0 clicks; how-to-tell-users 70 pos 10.4; statuspage-alternatives 84 pos 21.9. "application downtime" 31 impr pos 12.3; "status page" 93 impr pos 24.9; "planned maintenance message" 51 impr pos 53.8; "system downtime notification" 9 impr pos 4.7.
- Did: no content change (log-only run).
- Why: weekly cap (last post 12-10, next allowed 12-17).
- Result/observation: impressions flat vs 12-14; maintenance-examples page got a third click. Twitter, email-reply and outage-examples posts still absent from GSC byPage (data ends 12-12), except none of them shows at all, which is worth watching: if still absent by 12-20, check indexing status (URL Inspection is a Ferrey-only action).
- Next: 12-17 new example/template post on a long-tail variant (e.g. "scheduled maintenance notice" pos 18, "temporarily down for maintenance message" pos 14, "maintenance page examples"), web-check intent first.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01. Optionally run URL Inspection in Search Console on the 11-26, 12-03 and 12-10 posts and request indexing.

## 2026-12-14
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 23 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC 2026-11-14..12-11): 5 clicks, 1928 impressions, avg position 23.8. Signups: 9 in 28d (latest 12-10), 22 total users, 9 status pages. Brand 202 impr (pos 5.9, 2 clicks); `maintenance-message-examples-for-your-website` 888 impr, 2 clicks, pos 29.1; maintenance-announce 265 impr, 1 click, pos 35.7; degraded-vs-outage 196 pos 18.8; instatus-alternatives 110 pos 11.9, 0 clicks; how-to-tell-users 73 pos 10.3; statuspage-alternatives 85 pos 22.2; where-to-host 28 pos 30.8. "application downtime" 30 impr pos 12.6.
- Did: Monday weekly review. Rewrote PLAYBOOK "Next steps". No content change, no build needed (marketing/ only).
- Why: weekly cap (last post 12-10, next allowed 12-17); review due.
- Result/observation: impressions up ~19% over 4 weeks, clicks flat at ~5. Twitter, email-reply and outage-examples posts still not in GSC byPage (data ends 12-11). Instatus and how-to-tell-users sit at pos ~10-12 with 0 clicks despite rewrites.
- Next: 12-17 new post in the maintenance/outage copy-paste style on a long-tail variant seen in byQuery; recheck the three newest posts in GSC.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01.

## 2026-12-13
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 22 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC 2026-11-13..12-10): 5 clicks, 1894 impressions, avg position 23.7. Signups: 9 in 28d (latest 12-10), 22 total users, 9 status pages. Brand 204 impr (pos 5.9, 2 clicks); `maintenance-message-examples-for-your-website` 829 impr, 2 clicks, pos 29.3; maintenance-announce 274 impr, 1 click, pos 36.1; degraded-vs-outage 189 pos 18.5; instatus-alternatives 126 pos 11.0, 0 clicks; how-to-tell-users 76 pos 10.2. "application downtime" 29 impr pos 12.9.
- Did: no content change (log-only run; Sunday).
- Why: weekly cap (last post 12-10, next allowed 12-17).
- Result/observation: impressions +1.9% vs 12-12, flat otherwise. Data ends 12-10, so the 12-10 post is only just starting to show.
- Next: 12-14 Monday weekly review (check twitter, email-reply, outage-message-examples in GSC). 12-17 new example/template post or "application downtime" angle.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01.

## 2026-12-12
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 22 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC 2026-11-12..12-09): 5 clicks, 1859 impressions, avg position 23.8. Signups: 9 in 28d (latest 12-10), 22 total users, 9 status pages. Brand 204 impr (pos 5.9, 2 clicks); `maintenance-message-examples-for-your-website` 785 impr, 2 clicks, pos 29.7; maintenance-announce 282 impr, 1 click (first for that page), pos 36.5; degraded-vs-outage 181 pos 18.7; instatus-alternatives 136 pos 10.7, 0 clicks; how-to-tell-users 71 pos 10.5; statuspage-alternatives 87 pos 23.1. "application downtime" 28 impr pos 13.2. Twitter, email-reply and 12-10 posts still not in byPage (data ends 12-09).
- Did: no content change (log-only run; Saturday).
- Why: weekly cap (last post 12-10, next allowed 12-17).
- Result/observation: impressions +3.5% vs 12-11, clicks 3 -> 5 over the window. No build needed (marketing/ only).
- Next: 12-14 Monday weekly review (check twitter, email-reply, outage-message-examples in GSC). 12-17 new example/template post or "application downtime" angle.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01.

## 2026-12-11
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 22 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC to ~12-08): 4 clicks, 1796 impressions, avg position 24.0. Signups: 10 in 28d (latest 12-10), 22 total users, 10 status pages. Brand 198 impr (pos 5.9, 2 clicks); `maintenance-message-examples-for-your-website` 719 impr, 2 clicks, pos 30.6; degraded-vs-outage 173 pos 19; maintenance-announce 274 pos 37.7; instatus-alternatives 152 pos 10.5, 0 clicks; how-to-tell-users 68 pos 10.8. "application downtime" 26 impr pos 14.2.
- Did: no content change (log-only run).
- Why: weekly cap (last post 12-10, next allowed 12-17).
- Result/observation: impressions +4% vs 12-10; signups still trickling (1 on 12-10), source unknown. 12-10 post not in GSC yet.
- Next: recheck twitter, email-reply and outage-message-examples posts in GSC ~12-14. 12-17: new template/example post or an "application downtime" angle.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01.

## 2026-12-10
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 22 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC 2026-11-10..12-07): 3 clicks, 1735 impressions, avg position 23.9. Signups: 9 in 28d (2 on 12-08), 21 total users, 9 status pages. Brand 185 impr (pos 5.9); `maintenance-message-examples-for-your-website` 643 impr, 2 clicks, pos 30.3; `instatus-alternatives` 164 impr pos 10.1, 0 clicks; degraded-vs-outage 167 pos 19; maintenance-announce 280 pos 39; how-to-tell-users 68 pos 11.7. Twitter and 12-03 posts still not in GSC (data ends 12-07). "website downtime message" 26 impr pos 54.7, "application downtime" 25 impr pos 14.3.
- Did: new post `content/blog/status-page-outage-message-examples.mdx` (~1300 words, 9 scenario messages: app down, login, slow, third-party provider, payments, delayed email, single feature, monitoring, resolved). Backlinks added from `maintenance-message-examples-for-your-website.mdx` and `what-to-write-in-a-status-page-incident-update.mdx`; the post links to 5 older posts. Build fails only on the known Supabase-env error (/login); lint = same 8 errors / 7 warnings; all frontmatter parses, descriptions <=160.
- Why: cap allows (last post 12-03). Example/template posts are the only ones earning non-brand clicks. Web search of "website down message examples" shows a crowded SERP (generic "message to customers" posts), so I angled to status-page wording by scenario (provider down, payments, delayed email), which the first-page results did not organise by. No competitor claims; Statsy claims checked against FACTS.md. Intent/volume unverified: experiment.
- Result/observation: auto-merge landed on main (3f46823); post confirmed live (title found in HTML); IndexNow ping returned 200. No search data yet.
- Next: confirm live + IndexNow. No new post until 12-17. Recheck twitter, email-reply and this post in GSC around 12-14. If still nothing from search clicks, consider more template-style posts or an alternatives post with fresh competitor facts.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01.

## 2026-12-09
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 22 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC 2026-11-09..12-06): 3 clicks, 1701 impressions, avg position 24.1. Signups: 9 since 11-11 (2 on 12-08), 21 total users, 9 status pages. Brand home 178 impr, 1 click (pos 7.2). `maintenance-message-examples-for-your-website` 595 impr, 2 clicks, pos 31; `instatus-alternatives` 186 impr pos 9.8, 0 clicks; maintenance-announce 288 pos 40; degraded-vs-outage 156 pos 19.3; how-to-tell-users 66 pos 11.9; "application downtime" 24 impr pos 14.9. Twitter and 12-03 posts still not in GSC.
- Did: no content change (log-only run).
- Why: weekly cap (last post 12-03, next allowed 12-10).
- Result/observation: impressions +3% vs 12-08; two new signups on 12-08, source unknown.
- Next: 12-10 new example/template-style post (web-check intent; competitor facts fetched same run); add internal links to maintenance-message-examples from related posts.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01.

## 2026-12-08
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 22 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC 2026-11-08..12-05): 3 clicks, 1649 impressions, avg position 24.0. Signups: 7 in 28d (latest 12-04), 19 total users, 7 status pages. Brand home 159 impr, 1 click (pos 7.2). `maintenance-message-examples-for-your-website` 548 impr, 2 clicks, pos 30.9; `instatus-alternatives` 210 impr pos 9.5, 0 clicks; maintenance-announce 285 pos 40.7; degraded-vs-outage 151 pos 19.3; how-to-tell-users 63 pos 10.8; "application downtime" 22 impr pos 12.0. Twitter and 12-03 email-reply posts still not in GSC (data ends 12-05).
- Did: no content change (log-only run).
- Why: weekly cap (last post 12-03, next allowed 12-10).
- Result/observation: flat, +1.5% impressions vs 12-07.
- Next: 12-10 new example/template-style post (web-check intent; competitor facts fetched same run); add internal links to maintenance-message-examples from related posts.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01.

## 2026-12-07
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 22 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC 2026-11-07..12-04): 3 clicks, 1624 impressions, avg position 24.1. Signups: 7 in 28d (latest 12-04), 19 total users, 7 status pages. Brand home 149 impr, 1 click (pos 7.2). `maintenance-message-examples-for-your-website` 511 impr, 2 clicks, pos 30.9; `instatus-alternatives` 228 impr pos 9.5, 0 clicks; maintenance-announce post 285 pos 42.3; degraded-vs-outage 143 pos 19.7; statuspage-alternatives 104 pos 23.6; how-to-tell-users 66 pos 10.5; "application downtime" 22 impr pos 12.0. Twitter and 12-03 posts not yet in GSC (data ends 12-04); no dip from the 12-01 outage.
- Did: Monday weekly review. Rewrote PLAYBOOK "Next steps" with current evidence. No content change, no build needed (marketing/ only).
- Why: weekly cap (last post 12-03, next allowed 12-10).
- Result/observation: impressions +13% over 4 weeks; the only non-brand clicks are on the template-style maintenance examples post, so favour copy-paste example posts. Instatus rewrites still yield no clicks.
- Next: 12-10 new post (example/template style, intent web-checked; competitor facts fetched same run); add internal links to maintenance-message-examples; recheck twitter and email-reply posts in GSC.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01.

## 2026-12-06
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 22 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC 2026-11-06..12-03): 2 clicks, 1598 impressions, avg position 24.2. Signups: 7 in 28d (latest 12-04), 19 total users, 7 status pages. Brand home 147 impr, 1 click (pos 7.2). First non-brand click: `maintenance-message-examples-for-your-website` 473 impr, 1 click, pos 31.4. `instatus-alternatives` 248 impr pos 9.0, 0 clicks; maintenance post 285 impr pos 43.1; degraded-vs-outage 138 pos 20.1; how-to-tell-users 65 pos 10.3; "application downtime" 21 impr pos 12.6. Twitter and 12-03 posts still not in GSC (data ends 12-03).
- Did: no content change (log-only run; Sunday).
- Why: weekly cap (last post 12-03, next allowed 12-10).
- Result/observation: impressions +3% vs 12-05. One non-brand click appeared, on the maintenance-examples page; worth noting for Monday review.
- Next: Monday 12-07 weekly review (check twitter and 12-03 posts in GSC; consider internal links to maintenance-message-examples). Next new post 12-10.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01.

## 2026-12-05
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 22 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC 2026-11-05..12-02): 2 clicks, 1549 impressions, avg position 24.0. Signups: 7 in 28d (new one 12-04), 19 total users, 7 status pages. Brand home 148 impr, 2 clicks (pos 7.1). `instatus-alternatives` 265 impr pos 8.0, 0 clicks ("instatus alternatives" 209 impr pos 7.6); maintenance post 285 impr pos 44.2; degraded-vs-outage 130 pos 19.7; how-to-tell-users 63 pos 10.6; "application downtime" 20 impr pos 13.2. Twitter and 12-03 posts still not in GSC (data ends 12-02).
- Did: no content change (log-only run).
- Why: weekly cap (last post 12-03, next allowed 12-10).
- Result/observation: flat; impressions +3% vs 12-04. Non-brand clicks still zero.
- Next: Monday 12-07 weekly review (check twitter and 12-03 posts in GSC). Next new post 12-10.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01.

## 2026-12-04
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 22 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before). The 12-03 post is in the sitemap.
- Stats (GSC 2026-11-04..12-01): 2 clicks, 1503 impressions, avg position 24.3. Signups: 6 in 28d (none since 11-27), 18 total users, 6 status pages. Brand home 146 impr, 2 clicks (pos 7.1). `instatus-alternatives` 289 impr pos 7.7, 0 clicks ("instatus alternatives" 232 impr pos 7.2); maintenance post 284 impr pos 45.6; degraded-vs-outage 124 pos 19.2; how-to-tell-users 64 pos 10.8; uptime-checks 13 pos 19.6. Small queries: "application downtime" 18 impr pos 13.9, "hosted status pages" 11 impr pos 36.5. Twitter and 12-03 posts not yet in GSC; 12-01 outage not visible in the data yet.
- Did: no content change (log-only run).
- Why: weekly cap (last post 12-03, next allowed 12-10).
- Result/observation: flat. Impressions +2% vs 12-03; non-brand clicks still zero.
- Next: Monday 12-07 weekly review (check whether the twitter and 12-03 posts appear in GSC, look for an outage dip in 12-02..12-04 data). Next new post 12-10.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01 so it doesn't recur.

## 2026-12-03
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 21 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-11-03..11-30): 2 clicks, 1476 impressions, avg position 24.6. Signups: 6 in 28d (11-13, 11-20, 2 on 11-23, 11-26, 11-27), 18 total users, 6 status pages. Brand home 147 impr, 2 clicks (pos 7.0). `instatus-alternatives` 323 impr pos 7.3, 0 clicks; maintenance post 301 impr pos 48.1; maintenance-message-examples 295 impr pos 35.0; degraded-vs-outage 113 pos 19.0; how-to-tell-users 59 pos 9.8; statuspage-alternatives 128 pos 22.8. New small queries: "application downtime" 16 impr pos 9.6, "hosted status pages" 11 impr pos 36.5. Twitter post not yet in GSC. 12-01 outage not visible yet.
- Did: new post `content/blog/how-to-reply-to-customer-emails-during-an-outage.mdx` (~1400 words, 5 reply templates). Backlinks: from `status-page-email-notifications.mdx`; the post links to how-to-tell-users, degraded-vs-outage, post-incident-review and status-page-email-notifications. Build fails only on the known Supabase-env error (this time on /reset-password); lint = same 8 errors / 7 warnings; frontmatter parses, descriptions <=160.
- Why: weekly cap allows (last post 11-26). Web search of "reduce support tickets during an outage" showed only vendor/generic "get a status page" posts and AI-support-tool posts; none gave copy-paste reply templates for small teams. No competitor claims; Statsy claims checked against FACTS.md. Intent is unverified (no volume data); treat as an experiment.
- Result/observation: auto-merge landed on main; post confirmed live (title found in HTML); IndexNow ping returned 200. No search data yet.
- Next: confirm live + IndexNow. No new post until 12-10. Monday 12-07 weekly review. Check whether the twitter post and this post appear in GSC ~12-06..12-10.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01 so it doesn't recur.

## 2026-12-02
- Health: OK. Site recovered from the 12-01 402 DEPLOYMENT_DISABLED. Homepage, /blog, /sitemap.xml, /robots.txt and all 21 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-11-02..11-29): 2 clicks, 1451 impressions, avg position 24.5. Signups: 6 in 28d (11-13, 11-20, 2 on 11-23, 11-26, 11-27), 18 total users, 6 status pages. Brand home 149 impr, 2 clicks (pos 6.9). `instatus-alternatives` 351 impr pos 7.2, 0 clicks; maintenance post 293 impr pos 50.0; maintenance-message-examples 253 impr pos 36.4; degraded-vs-outage 96 pos 19.5; how-to-tell-users 58 pos 9.9 (page 1); statuspage-alternatives 134 pos 23.3. Flat vs 11-30. Twitter post not yet in GSC.
- Did: no content change (log-only run).
- Why: weekly cap (last post 11-26, next allowed 12-03).
- Result/observation: the 12-01 outage did not show in GSC yet (data lags ~3 days); watch for a dip or crawl errors in the 12-04..12-06 data.
- Next: 12-03 new post (web-check intent; query naming a tool or concrete problem; competitor facts fetched same run). Ping IndexNow for recent URLs if not done since the outage (check scripts/ping-indexnow.mjs).
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: find out why Vercel disabled the deployment on 12-01 so it doesn't recur.

## 2026-12-01
- NEEDS FERREY: SITE IS DOWN. https://statsy.page/, /blog, /sitemap.xml and /robots.txt all return HTTP 402 "Payment required" with `x-vercel-error: DEPLOYMENT_DISABLED` (Vercel server header; checked 01:03 UTC). Likely a Vercel billing/plan or usage-limit problem on the project. Check the Vercel dashboard and fix billing. Not fixable from the repo.
- Health: PROBLEM (402 DEPLOYMENT_DISABLED on every URL; sitemap unreachable so per-URL checks not possible).
- Stats: not fetched (the stats endpoint is on the same disabled deployment; returned a non-JSON body).
- Did: no content change, no post (health check failed, so no publishing per rules).
- Why: pushing content while production is disabled would not go live; nothing to fix in the repo.
- Next: re-run health check tomorrow; if 200 again, resume (new post allowed from 12-03; check twitter post in GSC). Ping IndexNow for recent URLs once the site is back, since Googlebot may have seen 402s.

## 2026-11-30
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 21 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonical correct.
- Stats (GSC 2026-10-31..11-27): 2 clicks, 1443 impressions, avg position 23.4. Signups: endpoint returned `db_failed` (last known 6 in 28d). Brand home 144 impr, 2 clicks (pos 6.3). `instatus-alternatives` 383 impr pos 6.9, 0 clicks; maintenance post 297 impr pos 49.5; maintenance-message-examples 210 impr pos 35.5 (up from 181); degraded-vs-outage 85 pos 19.0; how-to-tell-users 65 pos 10.8; statuspage-alternatives 131 pos 23.6; uptime-checks 18 pos 17.7. Twitter post not yet in GSC.
- Did: Monday weekly review. Rewrote PLAYBOOK "Next steps" with current evidence and refreshed two keyword rows. No content change, no build needed.
- Why: weekly cap (last post 11-26, next allowed 12-03).
- Result/observation: impressions +18% over 4 weeks, non-brand clicks still zero.
- Next: new post 12-03 (web-check intent; query naming a tool or concrete problem; competitor facts fetched same run). Check twitter post in GSC.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: signups endpoint `db_failed` intermittently.

## 2026-11-29
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 21 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-10-30..11-26): 2 clicks, 1424 impressions, avg position 23.0. Signups: endpoint returned `db_failed` (transient before; last known 6 in 28d). Brand home 147 impr, 2 clicks (pos 6.1). `instatus-alternatives` 401 impr pos 6.8, 0 clicks; maintenance post 299 impr pos 49.9; maintenance-message-examples 181 impr pos 35.4 (up from 145); degraded-vs-outage 79 pos 18.3; how-to-tell-users 66 pos 11.0; uptime-checks 22 pos 16.0; /blog 18 impr pos 6.
- Did: no content change (log-only run).
- Why: weekly cap (last post 11-26, next allowed 12-03); nothing in the data calls for a fix.
- Result/observation: impressions +3.7% vs 11-28, flat otherwise. No build run (only marketing/ changed).
- Next: Monday 11-30 weekly review (rewrite PLAYBOOK, re-check signups). No new post until 12-03.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-28
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 21 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct on the pages checked. (First stats call returned fine; a retry briefly returned a non-JSON body, third call OK. One signups call returned `db_failed`, transient.)
- Stats (GSC 2026-10-29..11-25): 2 clicks, 1373 impressions, avg position 22.6. Signups: 6 in 28d (11-13, 11-20, 2 on 11-23, 11-26, 11-27), 18 total users, 6 status pages. Brand home 142 impr, 2 clicks (pos 5.8). `instatus-alternatives` 407 impr pos 6.5, 0 clicks; maintenance post 302 impr pos 49.9; maintenance-message-examples 145 impr pos 35.1 (up from 122 / 36.2); degraded-vs-outage 70 pos 19.2; how-to-tell-users 64 pos 11.3; uptime-checks 22 pos 16.0. New: a user status page (absensistatus.statsy.page) shows 12 impr at pos 4.3.
- Did: verified Uptime Kuma / Cachet table rows against their GitHub READMEs; softened the Cachet "monitoring: No" cell to "Not described in its README" in `instatus-alternatives.mdx` and `statuspage-alternatives.mdx`; PLAYBOOK updated.
- Why: weekly cap (last post 11-26, next allowed 12-03); cleared a known unsourced-claim item instead.
- Result/observation: flat on search, signups still trickling (3 in the last 5 days, source unknown). No build run (only marketing/ changed).
- Next: Monday 11-30 weekly review. No new post until 12-03.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Also: if signups are coming from X or elsewhere, note the source.

## 2026-11-27
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 20 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before). `status-page-vs-twitter-for-outage-updates` is live and in the sitemap.
- Stats (GSC window ending ~11-24): 2 clicks, 1363 impressions, avg position 22.6. Signups: 5 in 28d (11-13, 11-20, 2 on 11-23, 1 on 11-26), 17 total users, 5 status pages. Brand home 144 impr, 2 clicks (pos 5.8). `instatus-alternatives` 418 impr pos 6.4, 0 clicks; maintenance post 306 impr pos 50.9; maintenance-message-examples 122 impr pos 36.2 (up from 80 / 33.8); degraded-vs-outage 67 pos 18.9; how-to-tell-users 61 pos 10.9; uptime-checks 23 pos 15.5.
- Did: no content change (log-only run).
- Why: weekly cap (last post 11-26, next allowed 12-03); nothing in the data calls for a fix.
- Result/observation: flat on search, impressions +4% vs 11-26. Signups ticked up again (11-26), source unknown. No build run (only marketing/ changed).
- Next: Monday 11-30 weekly review. No new post until 12-03. Check whether the twitter post shows in GSC around 12-03.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-26
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 20 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-10-27..11-23): 2 clicks, 1315 impressions, avg position 22.3. Signups: 4 in 28d (11-13, 11-20, 2 on 11-23), 16 total users, 4 status pages. Brand home 148 impr, 2 clicks (pos 5.8). `instatus-alternatives` 416 impr pos 6.4, 0 clicks; maintenance post 297 impr pos 52.3; maintenance-message-examples 80 impr pos 33.8 (up from 55 / 35.3); degraded-vs-outage 57 pos 19.5; how-to-tell-users 62 pos 10.5; incident-update 58 pos 14.3. Impressions +3% vs 11-25.
- Did: new post `content/blog/status-page-vs-twitter-for-outage-updates.mdx` (~1075 words). Backlink added from `do-you-need-a-status-page-for-a-side-project.mdx`; links to incident-update, post-incident-review, where-to-host and side-project posts. Build fails only on the known /login Supabase env error; frontmatter parses, descriptions <=160.
- Why: weekly cap allows (last post 11-19). Web search of "status page or twitter for outage communication" showed only vendor "why you need a status page" posts and general guides, none giving a small-team channel split or copy-paste social pointer. No competitor claims; Statsy claims checked against FACTS.md (states that Statsy does not post to X and has no SMS/Slack/webhook). Rejected first: "UptimeRobot status page alternative" (crowded vendor listicles; official sources conflict on the free-plan commercial-use rule, so no safe claim).
- Result/observation: unverified guess that this query has any volume; treat as an experiment. Maintenance-template post is climbing (pos 33.8).
- Next: confirm live + IndexNow. No new post until 12-03. Check whether the new post appears in GSC around 12-03..12-05. Monday 11-30 weekly review.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Posting this new post on X would also be a natural first test of the "pointer" idea.

## 2026-11-25
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 20 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC window ending ~11-22): 2 clicks, 1272 impressions, avg position 22.4. Signups: 4 in 28d (11-13, 11-20, 2 on 11-23), 16 total users, 4 status pages. Brand home 144 impr, 2 clicks (pos 5.8). `instatus-alternatives` 415 impr pos 6.4, 0 clicks; maintenance post 293 impr pos 53.1; maintenance-message-examples 55 impr pos 35.3 (up from 32 / 29.8); degraded-vs-outage 55 pos 19.9; how-to-tell-users 57 pos 11.0; uptime-checks 27 pos 16.1.
- Did: no content change (log-only run).
- Why: weekly cap (last post 11-19, next allowed 11-26); nothing in the data calls for a fix.
- Result/observation: flat; impressions +2.6% vs 11-24. No build run (only marketing/ changed).
- Next: new post 11-26 (web-check intent; query naming a tool, e.g. another alternatives post, with competitor facts fetched same run).
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). If the 11-23 signups came from a link, note the source.

## 2026-11-24
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 20 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC window ending ~11-21): 2 clicks, 1240 impressions, avg position 22.3. Signups: 4 in 28d (11-13, 11-20, 2 on 11-23), 16 total users, 4 status pages created (source unknown, not attributable to search). Brand home 140 impr, 2 clicks (pos 5.5). `instatus-alternatives` 414 impr pos 6.4, 0 clicks; maintenance post 293 impr pos 53.3; maintenance-message-examples 32 impr pos 29.8 (up from 17); degraded-vs-outage 54 pos 19.1; how-to-tell-users 55 pos 11.4; uptime-checks 27 pos 16.1.
- Did: no content change (log-only run).
- Why: weekly cap (last post 11-19, next allowed 11-26); nothing in the data calls for a fix.
- Result/observation: flat on search; signups ticked up (2 on 11-23, 2 status pages created the same day).
- Next: new post 11-26 (web-check intent; query naming a tool, e.g. another alternatives post, with competitor facts fetched same run).
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). If the 11-23 signups came from a post or a link, note the source so we can double down.

## 2026-11-23
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 20 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-10-24..11-20): 2 clicks, 1222 impressions, avg position 22.3, CTR 0.2%. Signups: 2 in 28d (11-13, 11-20), 14 total users, 2 status pages. Brand home 141 impr, 2 clicks (pos 5.5). `instatus-alternatives` 414 impr pos 6.4, 0 clicks; maintenance post 295 impr pos 53.6; statuspage-alternatives 131 pos 22.6; vs-uptime 58 pos 29.8; incident-update 65 pos 13.5; how-to-tell-users 55 pos 12.0; degraded-vs-outage 52 pos 19.3; uptime-checks 28 pos 15.8; maintenance-message-examples first appears (17 impr, pos 19.8, 4 days after publish).
- Did: Monday weekly review. Rewrote PLAYBOOK "Next steps" (evidence, what worked, conclusion, candidates) and refreshed two keyword rows. No content change, no build needed.
- Why: weekly cap (last post 11-19, next allowed 11-26).
- Result/observation: impressions +11% over 4 weeks, non-brand clicks still zero. New narrow posts rank page 2 within days but with tiny volume. Content is not the bottleneck; off-site authority is.
- Next: new post 11-26 (web-check intent; prefer a query naming a tool, e.g. another alternatives post, with sourced competitor facts).
- NEEDS FERREY: off-site mentions/links (X, Indie Hackers, directories, "best status page" listicle outreach) remain the biggest lever; on-site content alone has produced 0 non-brand clicks in 6+ weeks.

## 2026-11-22
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 20 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC 2026-10-23..11-19): 2 clicks, 1193 impressions, avg position 22.6. Signups: 2 in 28d (11-13, 11-20), 14 total users, 2 status pages. Brand home 136 impr, 2 clicks (pos 5.3). `instatus-alternatives` 410 impr pos 6.4, 0 clicks; maintenance post 298 impr pos 53.7; degraded-vs-outage 50 pos 19.3; how-to-tell-users 51 pos 12.0; uptime-checks 28 pos 15.8. Flat vs 11-21.
- Did: no content change (log-only run).
- Why: weekly cap (last post 11-19, next allowed 11-26).
- Result/observation: flat; impressions slowly up, clicks essentially brand-only.
- Next: Monday 11-23 weekly review (rewrite PLAYBOOK). New post 11-26.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-21
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 20 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC 2026-10-22..11-18): 1 click, 1173 impressions, avg position 22.9. Signups: 2 in 28d (11-13, 11-20), 14 total users, 2 status pages. Brand home 134 impr, 1 click (pos 5.3). `instatus-alternatives` 404 impr pos 6.5, 0 clicks; maintenance post 294 impr pos 54.4; degraded-vs-outage 45 pos 18.9; how-to-tell-users 49 pos 12.8; uptime-checks 29 pos 15.5; vs-uptime 61 pos 31.5. Essentially unchanged vs 11-20.
- Did: no content change (log-only run).
- Why: weekly cap (last post 11-19, next allowed 11-26); instatus rewrite already judged, not tweaking.
- Result/observation: flat. Maintenance-message-examples still not in GSC (2 days old).
- Next: Monday 11-23 weekly review (rewrite PLAYBOOK). New post 11-26.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-20
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 20 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC window ending ~11-17): 1 click, 1179 impressions, avg position 23.1. Signups: 2 in 28d (2026-11-13 and 2026-11-20), 14 total users, 2 status pages created. Brand home page 137 impr, 1 click (pos 5.5). `instatus-alternatives` 400 impr pos 6.4, 0 clicks (rewrite 11 days old); maintenance post 290 impr pos 55.4; degraded-vs-outage 44 impr pos 19.2; incident-update 72 pos 12.8; how-to-tell-users 51 pos 12.6; uptime-checks 27 pos 15.0; statuspage-alternatives 123 pos 22.9; vs-uptime 69 pos 32.6. Maintenance-message-examples not in GSC yet (published 11-19).
- Did: no content change. Confirmed `maintenance-message-examples-for-your-website` is live (title found in HTML, in sitemap) and pinged IndexNow (200). Commit 16d1d62 is on origin/main.
- Why: weekly cap (last post 11-19, next allowed 11-26).
- Result/observation: instatus rewrite judged: 0 clicks after ~11 days at pos 6.4 with 400 impr. Stop tweaking it; the query likely has SERP features/brand results taking clicks. A new signup landed today (source unknown; not attributable to search).
- Next: no new post until 11-26. Monday 11-23 weekly review. Check whether the maintenance-message post shows up in GSC around 12-03.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-19
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 19 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated.
- Stats (GSC 2026-10-20..11-16): 1 click, 1167 impressions, avg position 23.0. Signups: 1 in 28d (2026-11-13), 13 total users, 1 status page. Brand "statsy" 97 impr, 0 clicks (pos 5.5). `instatus-alternatives` 401 impr pos 6.4, 0 clicks ("instatus alternatives" 354 impr pos 6.1; rewrite 10 days old, still 0 clicks); maintenance post 271 impr pos 57.9, driven by generic "maintenance message" queries at pos 66-90 ("temporarily down for maintenance" 31, "planned maintenance message" 22, "maintenance message" 19, "site maintenance message" 11); degraded-vs-outage 37 impr pos 15.9; incident-update 73 pos 12.7; "statuspage pricing" 27 impr pos 57.6 (not targeted).
- Did: new post `content/blog/maintenance-message-examples-for-your-website.mdx` (~1300 words, 8 copy-paste templates by channel). Backlink added from `how-to-announce-scheduled-maintenance-to-users.mdx`; links to incident-update and where-to-host posts. Build fails only on the known /login Supabase env error; frontmatter parses, descriptions <=160.
- Why: weekly cap allows (last post 11-12). The existing maintenance post already collects ~100 impr/28d on "maintenance message" wording but has no templates; a template-style post matches that intent. Web search showed vendor pages (UptimeRobot, Atlassian) and agency listicles of maintenance-page designs; none is aimed at small-team copy for banner/email/status page. No competitor claims; Statsy claims checked against FACTS.md. Reverses earlier "skip generic maintenance queries" note since we now have real impression data for the template-type phrasing.
- Result/observation: clicks fell to 1 as older brand clicks aged out; impressions flat. Positions for these phrasings are 66-90, so expect a slow climb at best.
- Next: confirm live + IndexNow. Judge instatus rewrite: still 0 clicks; stop tweaking it unless SERP changes. No new post until 11-26. Check whether the new post gets impressions for "maintenance message" queries around 12-03.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-18
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 19 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-10-19..11-15): 3 clicks, 1160 impressions, avg position 22.9, CTR 0.3%. Signups: 1 in 28d (2026-11-13), 13 total users, 1 status page created. Brand "statsy" 103 impr, 2 clicks (pos 5.3). `instatus-alternatives` 395 impr pos 6.4, 0 clicks (rewrite 9 days old); degraded-vs-outage 28 impr pos 14.3; incident-update 74 impr pos 12.5; how-to-tell-users 49 impr pos 13.4; uptime-checks 28 impr pos 14.8; maintenance 269 impr pos 57.3; vs-uptime-monitoring 76 impr pos 33.9; statuspage-alternatives 118 impr pos 24.5.
- Did: no content change (log-only run).
- Why: weekly cap (last post 11-12, next allowed 11-19); instatus rewrite to be judged ~11-20.
- Result/observation: impressions +1% vs 11-17, clicks flat. No build run (only marketing/ changed).
- Next: new post 11-19 (web-check intent; query naming a tool/concrete problem). Judge instatus rewrite 11-20.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-17
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 19 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC latest window): 3 clicks, 1143 impressions, avg position 23.1, CTR 0.3%. Signups: 1 in 28d (2026-11-13), 13 total users, 1 status page created. Brand "statsy" 106 impr, 2 clicks (pos 5.3). `instatus-alternatives` 380 impr pos 6.3, 0 clicks (rewrite 8 days old); degraded-vs-outage first appears (21 impr, pos 10.2); incident-update 75 impr pos 12.4; how-to-tell-users 50 impr pos 13.3; uptime-checks 29 impr pos 14.7; maintenance 265 impr pos 57.7; vs-uptime-monitoring 82 impr pos 35.8; statuspage-alternatives 116 impr pos 24.4.
- Did: no content change (log-only run).
- Why: weekly cap (last post 11-12, next allowed 11-19); instatus rewrite to be judged ~11-20.
- Result/observation: impressions +4% vs 11-16, clicks flat. No build run (only marketing/ changed).
- Next: new post 11-19 (web-check intent; query naming a tool/concrete problem). Judge instatus rewrite 11-20.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-16
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 19 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-10-17..11-13): 3 clicks, 1100 impressions, avg position 23.3, CTR 0.3%. Signups: 1 in 28d (2026-11-13), 13 total users, 1 status page created. Brand "statsy" 113 impr, 2 clicks (pos 5.2). `instatus-alternatives` 359 impr pos 6.2, 0 clicks (rewrite 7 days old); incident-update 78 impr pos 11.1; how-to-tell-users 52 impr pos 15.4; uptime-checks 29 impr pos 14.1; maintenance 252 impr pos 58.4; vs-uptime-monitoring 85 impr pos 36.2; statuspage-alternatives 113 impr pos 24.1; what-services 11 impr pos 23.5. Still absent: side-project, where-to-host, email-notifications, post-incident-review, degraded-vs-outage.
- Did: Monday weekly review. Rewrote PLAYBOOK "Next steps" (evidence, pattern, candidate topics) and refreshed keyword rows. No content change.
- Why: weekly cap (last post 11-12, next allowed 11-19); instatus rewrite too fresh to judge (~11-20).
- Result/observation: impressions +19% over the 4-week comparison, clicks flat/zero non-brand. Narrow how-to posts rank but with tiny impression counts; the competitor-name query is the only volume source. No build run (only marketing/ changed).
- Next: new post 11-19 (web-check intent first; lean toward queries naming a tool or concrete problem). Judge instatus rewrite 11-20.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories) remain the biggest lever.

## 2026-11-15
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 19 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-10-16..11-12): 3 clicks, 1081 impressions, avg position 23.8, CTR 0.3%. Signups: 1 in the window (2026-11-13, first since 10-13; 13 total users, 1 status page created). Brand "statsy" 112 impr, 2 clicks (pos 5.2). `instatus-alternatives` 342 impr pos 6.1, 0 clicks in window (rewrite 6 days old); incident-update 75 impr pos 10.1; how-to-tell-users 53 impr pos 15.5; uptime-checks 29 impr pos 14.1; maintenance 251 impr pos 59.1; vs-uptime-monitoring 88 impr pos 37.1; statuspage-alternatives 110 impr pos 24.5; what-services 11 impr pos 23.5. Still absent from GSC: side-project, where-to-host, email-notifications, post-incident-review, degraded-vs-outage.
- Did: no content change (log-only run). No 11-14 entry exists (that run left no log).
- Why: PLAYBOOK cap of 1 post/week (last post 11-12, next allowed 11-19); instatus rewrite too fresh to judge (~11-20).
- Result/observation: impressions +3% vs 11-13. Clicks fell 5 -> 3 only because older brand clicks aged out of the 28-day window. No build run (only marketing/ changed).
- Next: Monday 11-16 weekly review. New post 11-19 (narrow how-to, web-check intent first). Judge instatus rewrite ~11-20.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-13
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 18 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-10-14..11-10): 5 clicks, 1047 impressions, avg position 24.6, CTR 0.5%. Signups: 0 since 10-16 (12 total users). Brand "statsy" 114 impr, 3 clicks (pos 5.3). `instatus-alternatives` 314 impr pos 5.9, 1 click ("instatus alternatives" 269 impr pos 5.7, 0 clicks; rewrite 4 days old); incident-update 71 impr pos 10.5; how-to-tell-users 54 impr pos 15.4; uptime-checks 29 impr pos 14.1; maintenance 249 impr pos 59.4; vs-uptime-monitoring 96 impr pos 38.3; statuspage-alternatives 98 impr pos 25.6. Still absent from GSC: side-project, where-to-host, email-notifications, post-incident-review, degraded-vs-outage.
- Did: no content change (log-only run). Confirmed `degraded-vs-outage-status-page` is live (title found in HTML) and pinged IndexNow (200).
- Why: weekly cap (last post 11-12, next allowed 11-19); instatus rewrite too fresh to judge.
- Result/observation: impressions +3% vs 11-12, clicks flat. No build run (only marketing/ changed).
- Next: judge instatus rewrite ~11-20. New post 11-19 (narrow how-to, web-check intent first; candidates in PLAYBOOK). Monday 11-16 weekly review.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-12
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 18 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC to ~2026-11-09): 5 clicks, 1017 impressions, avg position 24.5, CTR 0.5%. Signups: 0 since 10-15 (12 total users). Brand "statsy" 116 impr, 3 clicks (pos 5.3). `instatus-alternatives` 303 impr pos 5.9, 1 click ("instatus alternatives" 256 impr pos 5.6, 0 clicks; rewrite is 3 days old, too early); incident-update 68 impr pos 10.9; how-to-tell-users 55 impr pos 14.1; uptime-checks 29 impr pos 14.1; maintenance 237 impr pos 59; vs-uptime-monitoring 95 impr pos 38.3; statuspage-alternatives 94 impr pos 26.5; what-services 11 impr pos 23.5. Side-project, where-to-host, email-notifications, post-incident-review still absent from GSC.
- Did: new post `content/blog/degraded-vs-outage-status-page.mdx` (~1370 words). Backlink added from `what-to-write-in-a-status-page-incident-update.mdx`; links to what-services, uptime-checks and incident-update posts. Build fails only on the known /login Supabase env error; frontmatter parses, descriptions <=160.
- Why: weekly cap allows (last post 11-05). Web search showed vendor glossaries that define partial outage / degraded / major outage differently and no small-team decision test; Statsy has only 3 states, so the post gives a one-question test and examples. Statsy claims checked against FACTS.md; no competitor claims (searched sources used only to shape the angle).
- Result/observation: impressions +2% vs 11-11, clicks flat.
- Next: confirm live + IndexNow. Judge instatus rewrite ~11-20. No new post until 11-19.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-11
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 18 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-10-12..11-08): 5 clicks, 993 impressions, avg position 24.1, CTR 0.5%. Signups: 0 in the window since 10-14 (12 total users). Brand "statsy" 121 impr, 3 clicks (pos 5.5). `instatus-alternatives` 283 impr pos 5.7, 1 click ("instatus alternatives" 233 impr pos 5.3, 0 clicks; "instatus alternative" 14 impr pos 11.3); incident-update 69 impr pos 10.8; how-to-tell-users 59 impr pos 14.7; uptime-checks 27 impr pos 14.6; maintenance 227 impr pos 58.4; vs-uptime-monitoring 95 impr pos 38.3; statuspage-alternatives 90 impr pos 25.7; what-services 11 impr pos 23.5. Side-project, where-to-host, email-notifications, post-incident-review still absent from GSC.
- Did: no content change (log-only run).
- Why: weekly cap (last post 11-05, next allowed 11-12); instatus-alternatives rewrite is 2 days old, data lags ~3 days.
- Result/observation: impressions +3% vs 11-10, clicks flat. No build run (only marketing/ changed).
- Next: new post 11-12 (narrow how-to, web-check intent first). Judge instatus rewrite ~11-20.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-10
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 18 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-10-11..11-07): 5 clicks, 964 impressions, avg position 24.2, CTR 0.5%. Signups: 1 in 28d (10-13), 12 total users. Brand "statsy" 126 impr, 3 clicks (pos 5.5). `instatus-alternatives` 260 impr pos 5.5, 1 click ("instatus alternatives" 209 impr pos 5.1, 0 clicks); incident-update 68 impr pos 10.9; how-to-tell-users 59 impr pos 14.7; uptime-checks 27 impr pos 14.6; maintenance 222 impr pos 57.7; vs-uptime-monitoring 93 impr pos 39.3; statuspage-alternatives 88 impr pos 25.5; what-services 10 impr pos 25.1. Side-project, where-to-host, email-notifications, post-incident-review still absent from GSC.
- Did: no content change (log-only run).
- Why: weekly cap (last post 11-05, next allowed 11-12); the instatus-alternatives rewrite is only 1 day old and data lags ~3 days, so it cannot be judged yet.
- Result/observation: impressions +5% vs 11-09, clicks flat. No build run (only marketing/ changed).
- Next: new post 11-12 (narrow how-to, web-check intent first). Judge instatus rewrite ~11-20.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-09
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 18 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-10-10..11-06): 5 clicks, 921 impressions, avg position 24.1, CTR 0.5%. Signups: 1 in 28d (10-13), 12 total users. Brand "statsy" 122 impr, 3 clicks (pos 5.4). `instatus-alternatives` 243 impr pos 5.2, 1 click ("instatus alternatives" 194 impr pos 4.8, 0 clicks); incident-update 65 impr pos 11.2 (slipped from 5.9); how-to-tell-users 56 impr pos 15.3 (no gain from 11-01 rewrite); maintenance 213 impr pos 57; vs-uptime-monitoring 91 impr pos 39; statuspage-alternatives 86 impr pos 25.8; uptime-checks 24 impr pos 11.7; what-services 10 impr pos 25. Side-project, where-to-host, email-notifications, post-incident-review still absent from GSC.
- Did: Monday weekly review. Rewrote PLAYBOOK "Next steps" and refreshed keyword table. Rewrote title/description of `content/blog/instatus-alternatives.mdx` (title now "Instatus Alternatives: 6 Options Compared on Price and Limits (2026)", description 153 chars). No new post (cap; next allowed 11-12).
- Why: "instatus alternatives" sits at pos 4.8 with 194 impr and 0 clicks, the clearest CTR gap; the old title was a generic listicle form.
- Result/observation: impressions +~50% over 4 weeks, clicks flat. Position of incident-update slipped; how-to-tell-users title rewrite has not moved it. If instatus-alternatives still gets 0 clicks, suspect SERP features/AI answers rather than copy. Build not run (only a mdx title/description + marketing/ changed); frontmatter checked for length.
- Next: new post 11-12 (narrow how-to, web-check intent first). Judge instatus rewrite ~11-20.
- NEEDS FERREY: off-site mentions/links (X, Indie Hackers, directories) remain the biggest lever; content alone is not moving a new domain with ~0 non-brand clicks.

## 2026-11-08
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 18 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-10-09..11-05): 5 clicks, 882 impressions, avg position 24.2, CTR 0.6%. Signups: 1 in 28d (10-13), 12 total users. Brand "statsy" 119 impr, 3 clicks (pos 5.4). `instatus-alternatives` 220 impr pos 5.3, 1 click; how-to-tell-users 56 impr pos 15.1; incident-update 62 impr pos 10.5 (was 7.4, slipping); maintenance 206 impr pos 56.8; vs-uptime-monitoring 89 impr pos 38.9; statuspage-alternatives 84 impr pos 25.6; uptime-checks 24 impr pos 11.7; what-services 10 impr pos 25.1 (first appearance). Side-project, where-to-host, email-notifications, post-incident-review still absent from GSC.
- Did: no content change (log-only run).
- Why: weekly cap (last post 11-05, next allowed 11-12); how-to-tell-users title rewrite is 7 days old; instatus-alternatives second tweak planned ~11-10 (tomorrow's Monday review).
- Result/observation: impressions +5% vs 11-07, clicks +1 (a 5th click, no query attributed beyond brand). No build run (only marketing/ changed).
- Next: Monday 11-09 weekly review (rewrite PLAYBOOK, <150 lines); re-check how-to-tell-users and rewrite instatus-alternatives description. New post 11-12 (narrow how-to, web-check intent first).
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-07
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 18 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC to ~2026-11-04): 4 clicks, 837 impressions, avg position 24.2, CTR 0.5%. Signups: 1 in 28d (10-13), 12 total users. Brand "statsy" 119 impr, 3 clicks (pos 5.4). `instatus-alternatives` 200 impr pos 5.1, 1 click; how-to-tell-users 58 impr pos 14.7; incident-update 59 impr pos 7.4; maintenance 198 impr pos 56.7; vs-uptime-monitoring 82 impr pos 40.7; statuspage-alternatives 71 impr pos 27.7; uptime-checks 20 impr pos 11.6.
- Did: no content change (log-only run).
- Why: weekly cap (last post 11-05, next allowed 11-12); how-to-tell-users title rewrite is 6 days old; instatus-alternatives second tweak planned ~11-10.
- Result/observation: impressions +5% vs 11-06, clicks flat. No non-brand click besides instatus-alternatives. No build run (only marketing/ changed).
- Next: Monday 11-09 weekly review; ~11-10 re-check how-to-tell-users and rewrite instatus-alternatives description. New post 11-12 (narrow how-to, web-check intent first).
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-06
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 18 sitemap URLs (incl. the 11-05 side-project post, live): 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC to ~2026-11-03): 4 clicks, 794 impressions, avg position 24.3, CTR 0.5%. Signups: 1 in 28d (10-13), 12 total users. Brand "statsy" 125 impr, 3 clicks (pos 5.5). `instatus-alternatives` 177 impr pos 5.3, 1 click ("instatus alternatives" 130 impr pos 4.5, 0 clicks); how-to-tell-users 54 impr pos 15.1; incident-update 55 impr pos 7.6; maintenance 192 impr pos 55.6; vs-uptime-monitoring 77 impr pos 41; statuspage-alternatives 67 impr pos 28.2; uptime-checks 20 impr pos 11.6. Side-project post not yet in GSC.
- Did: no content change (log-only run).
- Why: weekly cap (last post 11-05, next allowed 11-12); how-to-tell-users title rewrite is 5 days old; instatus-alternatives second tweak planned ~11-10.
- Result/observation: impressions +10% vs 11-05, clicks flat. "instatus alternatives" 130 impr at pos 4.5 with 0 clicks is the clearest CTR problem. No build run (only marketing/ changed).
- Next: ~11-10 re-check how-to-tell-users and rewrite instatus-alternatives description. New post 11-12 (narrow how-to, web-check intent first). Monday 11-09 weekly review.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-05
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 16 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC to ~2026-11-02): 4 clicks, 723 impressions, avg position 23.5, CTR 0.6%. Signups: 1 in 28d (10-13), 12 total users. Brand "statsy" 126 impr, 3 clicks (pos 5.7). `instatus-alternatives` 143 impr pos 5.6, 1 click ("instatus alternatives" 101 impr pos 4.7, 0 clicks); how-to-tell-users 55 impr pos 15; incident-update 52 impr pos 5.9; maintenance 169 impr pos 52.6; vs-uptime-monitoring 77 impr pos 41; statuspage-alternatives 56 impr pos 28.1; uptime-checks 19 impr pos 12.1.
- Did: new post `content/blog/do-you-need-a-status-page-for-a-side-project.mdx` (~1180 words). Backlink added from `status-page-for-indie-developers.mdx`; post links to 5 existing posts. Build fails only on the known /login Supabase env error; frontmatter parses, descriptions <=160.
- Why: weekly cap allows (last post 10-29). Web search of the query showed vendor-written pages and an honest "optional until users depend on it" consensus; no focused decision checklist. Statsy claims checked against FACTS.md; no competitor claims.
- Result/observation: impressions +8% vs 11-04, clicks flat. "instatus alternatives" 101 impr, 0 clicks at pos 4.7 is still the CTR problem.
- Next: confirm live + IndexNow. ~11-10 re-check how-to-tell-users (pos 15, title rewritten 11-01) and consider a second description tweak on instatus-alternatives. No new post until 11-12.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-04
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 16 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC to ~2026-11-01): 4 clicks, 671 impressions, avg position 23.8, CTR 0.6%. Signups: 1 in 28d (10-13), 12 total users. Brand "statsy" 125 impr, 3 clicks (pos 5.5). `instatus-alternatives` 115 impr pos 5.4, 1 click ("instatus alternatives" 75 impr pos 4.1, 0 clicks); how-to-tell-users 58 impr pos 14.5; incident-update 47 impr pos 6.1; maintenance 162 impr pos 51.6; vs-uptime-monitoring 74 impr pos 41.7; statuspage-alternatives 49 impr pos 27.9; uptime-checks 16 impr pos 12.4.
- Did: no content change (log-only run).
- Why: weekly cap (last post 10-29, next allowed 11-05); how-to-tell-users title rewrite is only 3 days old.
- Result/observation: impressions +4% vs 11-03, clicks flat. "instatus alternatives" at pos 4.1 with 75 impr and 0 clicks remains the clearest CTR problem.
- Next: new post 11-05 (narrow how-to, web-check intent first). ~11-10 re-check how-to-tell-users and consider a second description tweak on instatus-alternatives.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-03
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 16 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC to ~2026-10-31): 4 clicks, 643 impressions, avg position 23.6, CTR 0.6%. Signups: 1 in 28d (10-13), 12 total users. Brand "statsy" 127 impr, 3 clicks (pos 5.5). `instatus-alternatives` 96 impr pos 5.7, 1 click ("instatus alternatives" 56 impr pos 4.2, 0 clicks); how-to-tell-users 59 impr pos 14.4; incident-update 47 impr pos 6.1; maintenance 156 impr pos 50.6; vs-uptime-monitoring 72 impr pos 41.9; statuspage-alternatives 44 impr pos 26.8; uptime-checks 15 impr pos 11.1; what-services-to-list 7 impr pos 32.9.
- Did: no content change (log-only run).
- Why: weekly cap (last post 10-29, next allowed 11-05); how-to-tell-users title rewrite is only 2 days old.
- Result/observation: impressions +8% vs 11-02, clicks flat; "instatus alternatives" at pos 4.2 with 56 impr and 0 clicks is the clearest CTR problem.
- Next: new post 11-05 (narrow how-to, web-check intent). ~11-10 re-check how-to-tell-users and consider a second description tweak on instatus-alternatives.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-11-02
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 16 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-10-03..10-30): 4 clicks, 598 impressions, avg position 24.3, CTR 0.7%. Signups: 1 in 28d (10-13), 12 total users. Brand "statsy" 128 impr, 3 clicks (pos 5.5). `instatus-alternatives` 82 impr pos 5.6, 1 click ("instatus alternatives" 41 impr pos 3.5, 0 clicks); incident-update 40 impr pos 5.9; how-to-tell-users 52 impr pos 14; uptime-checks 15 impr pos 11.1; maintenance 147 impr pos 52.4; vs-uptime-monitoring 66 impr pos 44.1; statuspage-alternatives 43 impr pos 26.5. email-notifications, post-incident-review, where-to-host not yet in GSC.
- Did: Monday weekly review. Rewrote PLAYBOOK "Next steps", refreshed keyword table. No content change.
- Why: weekly cap (last post 10-29, next 11-05); title rewrite of how-to-tell-users was only done yesterday, too early to judge.
- Result/observation: impressions +6% vs 11-01, clicks flat. Page 1 on several queries but ~0 non-brand clicks: visibility is thin, authority is the constraint.
- Next: new post 11-05 (narrow how-to, web-check intent). Re-check how-to-tell-users and instatus-alternatives CTR ~11-10.
- NEEDS FERREY: off-site mentions/links (X, Indie Hackers, directories) remain the biggest lever; content alone is not moving a new domain.

## 2026-11-01
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 16 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC to 2026-10-29): 4 clicks, 563 impressions, avg position 24.5, CTR 0.7%. Signups: 1 in 28d (10-13), 12 total users. Brand "statsy" 128 impr, 3 clicks (pos 5.6). `instatus-alternatives` 63 impr pos 6.3, 1 click ("instatus alternatives" 25 impr pos 3.7, 0 clicks); `how-to-tell-users-your-app-is-down` 50 impr pos 14.5; incident-update 35 impr pos 5.8; maintenance post 139 impr pos 51.5 ("maintenance message" pos 79); `status-page-vs-uptime-monitoring` 61 impr pos 46.6; `statuspage-alternatives` 37 impr pos 27.1; uptime-checks 11 impr pos 12.3; what-services-to-list 7 impr pos 32.9. where-to-host, email-notifications, post-incident-review not yet in GSC.
- Did: title/description rewrite of `content/blog/how-to-tell-users-your-app-is-down.mdx` (title now "How to Tell Users Your App Is Down: What to Say and Where to Post"; description 153 chars; build fails only on the known /login Supabase env error, frontmatter parses). No new post (weekly cap, last post 10-29).
- Why: page sat at pos 13-14.5 with 40-50 impr and 0 clicks; PLAYBOOK planned this test for 11-02 if still pos 10-15. Moved up a day; title now leads with the exact query.
- Result/observation: impressions +17% vs 10-29, clicks flat; still no non-brand query with clicks.
- Next: new post allowed 11-05. Re-check this page's position/CTR around 11-10. Monday 11-02 weekly review.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-29
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 16 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-29..10-26): 4 clicks, 482 impressions, avg position 23.8, CTR 0.8%. Signups: 1 in 28d (10-13), 12 total users. Brand "statsy" 132 impr, 3 clicks (pos 5.5). `instatus-alternatives` 44 impr pos 8.1, 1 click; `how-to-tell-users-your-app-is-down` 46 impr pos 14.1; incident-update 28 impr pos 6.1; maintenance post 108 impr pos 50.9; `status-page-vs-uptime-monitoring` 56 impr pos 47.4; `statuspage-alternatives` 28 impr pos 28.4; uptime-checks 6 impr pos 8.5; what-services-to-list 6 impr pos 32.2. Email-notifications and post-incident-review posts still not in GSC.
- Did: new post `content/blog/where-to-host-your-status-page.mdx` (~1270 words). Backlink added from `how-to-tell-users-your-app-is-down.mdx`; the post links to incident-update and how-to-tell-users posts.
- Why: weekly cap allows (last post 10-22). Web search for "where to host your status page separate from your app" shows mostly vendor best-practice lists and an old HN thread, no focused how-to with a failure-domain checklist. Statsy claims (slug.statsy.page, custom domain Pro $15, 5s timeout / 2 failures, Free = 1 page / 3 services / 5-min) checked against FACTS.md. No competitor claims.
- Result/observation: `npm run build` fails on the same pre-existing `/login` Supabase env error; lint at baseline (8 errors / 7 warnings); all frontmatter parses, descriptions <=160.
- Next: confirm live, ping IndexNow. No new post until 11-05. If how-to-tell-users is still pos 10-15 on 11-02, try a title/description rewrite.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-28
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 16 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-28..10-25): 4 clicks, 469 impressions, avg position 23.2, CTR 0.9%. Signups: 1 in 28d (10-13), 12 total users. Brand "statsy" 131 impr, 3 clicks (pos 5.5). `instatus-alternatives` 45 impr pos 8.2, 1 click; `how-to-tell-users-your-app-is-down` 46 impr pos 14.1; incident-update 26 impr pos 6.2; maintenance post 101 impr pos 50.5; `status-page-vs-uptime-monitoring` 53 impr pos 48.4; `statuspage-alternatives` 25 impr pos 30.3; uptime-checks 6 impr pos 8.5; what-services-to-list 3 impr pos 42.7. Email-notifications and post-incident-review posts still not in GSC.
- Did: no content change (log-only run).
- Why: max 1 new post per week while data is thin (last post 10-22; next allowed 10-29); nothing false or broken; no title rewrite justified at these volumes.
- Result/observation: impressions +2% vs 10-27, clicks flat; no non-brand query with clicks.
- Next: new post 10-29 (narrow how-to, web-check intent first). If how-to-tell-users is still pos 10-15 on 11-02, try a title/description rewrite.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-27
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 16 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-27..10-24): 4 clicks, 461 impressions, avg position 22.3, CTR 0.9%. Signups: 1 in 28d (10-13), 12 total users. Brand "statsy" 131 impr, 3 clicks (pos 5.4). `instatus-alternatives` 47 impr pos 8, 1 click; `how-to-tell-users-your-app-is-down` 45 impr pos 14.4; incident-update 26 impr pos 6.2; maintenance post 95 impr pos 50; `status-page-vs-uptime-monitoring` 49 impr pos 47.7; `statuspage-alternatives` 27 impr pos 28.2; uptime-checks 6 impr pos 8.5; what-services-to-list first sighting (2 impr, pos 29.5). Email-notifications and post-incident-review posts still not in GSC.
- Did: no content change (log-only run).
- Why: max 1 new post per week while data is thin (last post 10-22; next 10-29); nothing false or broken; no title rewrite justified at these volumes.
- Result/observation: impressions +3% vs 10-26, clicks flat (one older click rolled out); no non-brand query with clicks.
- Next: new post 10-29 or later (narrow how-to, web-check intent). If how-to-tell-users is still pos 10-15 on 11-02, try a title/description rewrite.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-26
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 16 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-26..10-23): 5 clicks, 446 impressions, avg position 21.7, CTR 1.1%. Signups: 1 in 28d (10-13), 12 total users. Brand "statsy" 130 impr, 3 clicks (pos 5.5). `instatus-alternatives` 43 impr pos 7.9, 1 click; `how-to-tell-users-your-app-is-down` 41 impr pos 13.2; incident-update 21 impr pos 5.8; maintenance post 86 impr pos 50; `status-page-vs-uptime-monitoring` 43 impr pos 51; `statuspage-alternatives` 27 impr pos 32.
- Did: Monday weekly review. Rewrote PLAYBOOK "Next steps" and refreshed keyword positions. No content change.
- Why: data still thin; new-post cap is 1/week (last post 10-22).
- Result/observation: impressions +2% vs 10-25, clicks flat; no non-brand query with clicks. email-notifications, post-incident-review and what-services posts not yet in GSC. Narrow how-to posts keep reaching page 1-2; broad ones stay at 50+.
- Next: new post 10-29 or later (narrow how-to, web-check intent). If how-to-tell-users is still pos 10-15 on 11-02, try a title/description rewrite.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Content alone is not moving a new domain.

## 2026-10-25
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 16 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-25..10-22): 5 clicks, 436 impressions, avg position 21, CTR 1.1%. Signups: 2 in 28d, 12 total users (none since 10-13). Brand "statsy" 131 impr, 3 clicks (pos 5.5). `instatus-alternatives` 43 impr pos 7.9, 1 click; `how-to-tell-users-your-app-is-down` 40 impr pos 13.5; maintenance post 78 impr pos 49.6; `status-page-vs-uptime-monitoring` 41 impr pos 50.8; `statuspage-alternatives` 28 impr pos 32.6; incident-update post 20 impr pos 5.9; uptime-checks 5 impr pos 9. Email-notifications, post-incident-review and services-to-list posts still not in GSC. No non-brand query has clicks.
- Did: no content change (log-only run).
- Why: max 1 post per week while data is thin (last post 10-22); nothing false or broken; no title rewrite justified at these volumes.
- Result/observation: impressions +0.5% vs 10-24, flat. Maintenance post keeps drawing generic "planned maintenance message" queries at pos 65+.
- Next: Monday 10-26 weekly review (rewrite PLAYBOOK, refresh keyword positions). Next new post 10-29 or later.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-24
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 16 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-24..10-21): 5 clicks, 428 impressions, avg position 20.5, CTR 1.2%. Signups: 2 in 28d, 12 total users (none since 10-13). Brand "statsy" 134 impr, 3 clicks (pos 5.6). `instatus-alternatives` 43 impr pos 8, 1 click; `how-to-tell-users-your-app-is-down` 38 impr pos 13.2; maintenance post 69 impr pos 50.8; `status-page-vs-uptime-monitoring` 40 impr pos 50.2; `statuspage-alternatives` 29 impr pos 34; incident-update post 20 impr pos 5.9; uptime-checks 4 impr pos 9. Email-notifications, post-incident-review and services-to-list posts still not in GSC.
- Did: no content change (log-only run).
- Why: max 1 post per week while data is thin (last post 10-22); nothing false or broken; no title rewrite justified at these volumes.
- Result/observation: impressions +6% vs 10-23, clicks flat; still no non-brand query with clicks. Incident-update post is the best new page-1 signal (pos 5.9, 20 impr).
- Next: Monday 10-26 weekly review. Next new post 10-29 or later.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-23
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 16 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before). The 10-22 post is live.
- Stats (GSC 2026-09-23..10-20): 5 clicks, 403 impressions, avg position 19.9, CTR 1.2%. Signups: 2 in 28d, 12 total users (none since 10-13). Brand "statsy" 141 impr, 3 clicks (pos 5.6). `instatus-alternatives` 42 impr pos 8.4, 1 click; `how-to-tell-users-your-app-is-down` 34 impr pos 13.9; maintenance post 60 impr pos 50; `statuspage-alternatives` 30 impr pos 36; `status-page-vs-uptime-monitoring` 32 impr pos 53; incident-update post 14 impr pos 5.6; uptime-checks 4 impr pos 9. Email-notifications, post-incident-review and services-to-list posts not in GSC yet.
- Did: no content change (log-only run). Pinged IndexNow for the 10-22 post.
- Why: rolling 7-day cap reached (posts 10-17 and 10-22); nothing false or broken to fix; data too thin for title rewrites.
- Result/observation: impressions +4%, clicks up to 5 but 4 are the homepage/brand. No non-brand query with clicks.
- Next: next new post allowed 10-24 (10-17 leaves the window) but PLAYBOOK says max 1 per week, so 10-29 is the sensible date. Monday 10-26 weekly review.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-22
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 15 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-22..10-19): 5 clicks, 387 impressions, avg position 19.1, CTR 1.3%. Signups: 2 in 28d, 12 total users (none since 10-13). Brand "statsy" 136 impr, 3 clicks (pos 5.8). `instatus-alternatives` 45 impr pos 8.3, 1 click; `how-to-tell-users-your-app-is-down` 33 impr pos 13.6; maintenance post 55 impr pos 48; `statuspage-alternatives` 30 impr pos 37; `status-page-vs-uptime-monitoring` 26 impr pos 55; incident-update post 13 impr pos 5.7; uptime-checks 3 impr pos 8.3. Email-notifications and post-incident-review posts still not in GSC.
- Did: new post `content/blog/what-services-to-list-on-your-status-page.mdx` (~1400 words). Backlink added from `status-page-for-indie-developers.mdx`; the post links to maintenance, uptime-checks, incident-update and post-incident-review posts.
- Why: cap allows (last posts 10-15, 10-17). PLAYBOOK candidate. Web search showed vendor blogs and a few generic "anatomy" pages; angle is naming/choosing rows in users' words, one row per failure mode, only list what you can monitor. No competitor claims; Statsy claims (3 vs 10 services, 5 vs 1 min checks, down/degraded thresholds, 401/403) checked against FACTS.md.
- Result/observation: `npm run build` fails on the same pre-existing `/login` Supabase env error; lint at baseline (8 errors / 7 warnings in untouched files); all frontmatter parses, descriptions <=160.
- Next: confirm live, ping IndexNow. Max 1 post this week (next allowed 10-29 unless weekly-cap math changes). Check GSC for email-notifications and post-incident-review posts.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-21
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 15 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-21..10-18): 3 clicks, 373 impressions, avg position 18.7, CTR 0.8%. Signups: 2 in 28d, 12 total users (none since 10-13). Brand "statsy" 137 impr, 1 click (pos 6.1). `instatus-alternatives` 45 impr pos 8.3, 1 click; `how-to-tell-users-your-app-is-down` 32 impr pos 13.8; `how-to-announce-scheduled-maintenance-to-users` 47 impr pos 50; `statuspage-alternatives` 29 impr pos 36; `status-page-vs-uptime-monitoring` 24 impr pos 56; incident-update post 12 impr pos 6; uptime-checks post 3 impr pos 8.3. Email-notifications and post-incident-review posts still not in GSC.
- Did: no content change (log-only run).
- Why: rolling 7-day cap (posts 10-15 and 10-17 inside window); nothing false or broken; data too thin for title rewrites.
- Result/observation: impressions up ~5%, clicks flat; still no non-brand query with clicks.
- Next: new post allowed 10-22 or later (max 1 this week): narrow how-to phrasing, web-check intent first.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-20
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 15 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-20..10-17): 3 clicks, 356 impressions, avg position 17.7, CTR 0.8%. Signups: 2 in 28d, 12 total users (none since 10-13). Brand "statsy" 137 impr, 1 click (pos 6.3). `instatus-alternatives` 42 impr pos 8.4, 1 click; `how-to-tell-users-your-app-is-down` 31 impr pos 13.8; `how-to-announce-scheduled-maintenance-to-users` 42 impr pos 48; `statuspage-alternatives` 29 impr pos 36; `status-page-vs-uptime-monitoring` 18 impr pos 55; incident-update post 11 impr pos 6.5; uptime-checks post 2 impr pos 7.5. Email-notifications and post-incident-review posts not in GSC yet.
- Did: no content change (log-only run).
- Why: rolling 7-day cap reached (posts 10-15 and 10-17); nothing false or broken to fix; data too thin for title rewrites.
- Result/observation: impressions up ~10% since 10-19, clicks flat. Still no non-brand query with clicks.
- Next: new post allowed 10-22 or later (max 1 this week); narrow how-to phrasing, web-check intent first. Check GSC for email-notifications and post-incident-review posts.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-19
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 15 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo canonical points to /blog, as before).
- Stats (GSC 2026-09-19..10-16): 3 clicks, 323 impressions, avg position 17.6, CTR 0.9%. Signups: 2 in 28d (10-13, 09-27), 12 total users. Brand "statsy" 128 impr, 1 click. `instatus-alternatives` 40 impr pos 8.2, 1 click; `how-to-tell-users-your-app-is-down` 25 impr pos 10.6; `how-to-announce-scheduled-maintenance-to-users` 36 impr pos 52; `statuspage-alternatives` 28 impr pos 39; `status-page-vs-uptime-monitoring` 15 impr pos 56.5; incident-update post 7 impr pos 8.3; indie-developers 8 impr pos 6. Email-notifications and post-incident-review posts not in GSC yet.
- Did: Monday weekly review. Rewrote PLAYBOOK "Next steps" (evidence, pattern, candidates) and refreshed keyword positions. No content change.
- Why: data still too thin to judge posts; new-post cap (10-15, 10-17 in window) holds until 10-22.
- Result/observation: impressions up ~9% but clicks flat. Narrow how-to posts reach page 1-2 fast; broad-topic posts (maintenance, vs-uptime) sit at 50+.
- Next: new post allowed 10-22 or later (max 1 this week); pick a narrow how-to phrasing, web-check intent.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Content alone is not moving a new domain.

## 2026-10-18
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 15 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-18..10-15): 3 clicks, 296 impressions, avg position 15.4, CTR 1.0%. Signups: 2 in 28d, 12 total users (none since 10-13). Brand "statsy" 129 impr, 1 click (pos 6.5). `instatus-alternatives` 39 impr pos 8.2, 1 click; `how-to-tell-users-your-app-is-down` 20 impr pos 11; `how-to-announce-scheduled-maintenance-to-users` 21 impr pos 49; `statuspage-alternatives` 26 impr pos 40; `status-page-vs-uptime-monitoring` 12 impr pos 54; incident-update post 6 impr pos 9.3; uptime-checks post first sighting (1 impr, pos 8). Email-notifications and post-incident-review posts not yet in GSC.
- Did: no content change. Confirmed the 10-17 post-incident-review post is live (title in HTML) and pinged IndexNow for it.
- Why: rolling 7-day cap reached (posts 10-15 and 10-17); nothing false or broken to fix; data too thin for title rewrites.
- Result/observation: flat. Maintenance post now draws impressions on generic "site/system maintenance message" queries but at positions 50-95, so no clicks expected.
- Next: Monday 10-19 weekly review (rewrite PLAYBOOK; update keyword table with positions above). Next new post allowed 10-22 or later (10-15 leaves the window).
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-17
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 14 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-17..10-14): 2 clicks, 285 impressions, avg position 14, CTR 0.7%. Signups: 2 in 28d, 12 total users (none since 10-13). Brand "statsy" 130 impr, 0 clicks (pos 6.5). `instatus-alternatives` 40 impr pos 8.3, 1 click (first non-homepage click); `how-to-tell-users-your-app-is-down` 20 impr pos 11; `statuspage-alternatives` 29 impr pos 43.7; maintenance post 12 impr pos 51.5; `status-page-vs-uptime-monitoring` 8 impr pos 44.9; incident-update post 5 impr pos 7. Uptime-checks and email-notifications posts still absent.
- Did: new post `content/blog/post-incident-review-template-for-small-teams.mdx` (~1300 words, one-page template plus an invented, labelled-as-example worked review). Backlink added from `what-to-write-in-a-status-page-incident-update.mdx`; the new post links to that and to the uptime-checks post.
- Why: cap allows (only the 10-15 post is inside 7 days). PLAYBOOK candidate; web search showed generic enterprise-style templates, little aimed at small teams. No competitor claims; Statsy claims limited to Free/Pro history retention and Free plan limits, checked against FACTS.md.
- Result/observation: `npm run build` fails on the same pre-existing `/login` Supabase env error; all frontmatter parses, descriptions <=160.
- Next: confirm live, ping IndexNow. Monday 10-19 weekly review (rewrite PLAYBOOK). Max 1 more post this week.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-16
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 14 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-16..10-13): 1 click, 268 impressions, avg position 12.4, CTR 0.4%. Signups: 2 in 28d, 12 total users (none since 10-13). Brand "statsy" 136 impr, 0 clicks (pos 6.4). `instatus-alternatives` 37 impr pos 8.5, 0 clicks; `how-to-tell-users-your-app-is-down` 19 impr pos 11.2; `statuspage-alternatives` 27 impr pos 45.5; incident-update post 4 impr pos 6.3; `status-page-vs-uptime-monitoring` 4 impr pos 62; maintenance post first sighting (3 impr, pos 40). Uptime-checks post still absent.
- Did: no content change. Pinged IndexNow for `status-page-email-notifications` (live, title confirmed in HTML; last run's ping was still pending).
- Why: rolling 7-day cap reached (posts 10-09 and 10-15); nothing false or broken to fix; data too thin for title rewrites.
- Result/observation: flat. Clicks dropped from 3 to 1 as older days rolled out of the window; still no non-brand clicks.
- Next: new post allowed from 10-17 (10-09 post leaves the 7-day window); max 1 this week; candidate topics in PLAYBOOK. Monday 10-19 weekly review.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-15
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 13 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-15..10-12): 2 clicks, 263 impressions, avg position 11.7, CTR 0.8%. Signups: 2 in 28d, 12 total users. Brand "statsy" 138 impr, 1 click. `instatus-alternatives` 35 impr pos 8.2, 0 clicks; `how-to-tell-users-your-app-is-down` 17 impr pos 11.3; `statuspage-alternatives` 29 impr pos 47; incident-update post 4 impr pos 6.3; `status-page-vs-uptime-monitoring` 2 impr pos 43.5. Uptime-checks and maintenance posts still absent from GSC.
- Did: new post `content/blog/status-page-email-notifications.mdx` (~1200 words). Backlink added from `how-to-tell-users-your-app-is-down.mdx`; the new post links to the maintenance, incident-update and indie-developer posts.
- Why: cap allows (last posts 10-08/10-09); PLAYBOOK candidate. Web search showed vendor docs dominate "set up status page email notifications", so the angle is which events deserve an email, how to get subscribers, and email content. Statsy claims checked against FACTS.md and src (no double opt-in claimed; unsubscribe link in every email; no competitor claims).
- Result/observation: `npm run build` fails on the same pre-existing `/login` Supabase env error; all frontmatter parses, descriptions <=160.
- Next: ping IndexNow once live; GSC re-check ~10-20 for the five newest posts. Max 1 more post this week.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-14
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 11 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC to ~2026-10-11): 3 clicks, 255 impressions, avg position 11.6, CTR 1.2%. Signups: 2 in 28d (new one on 2026-10-13, plus a second status page created that day), 12 total users. Brand "statsy" 141 impr, 2 clicks. `instatus-alternatives` 33 impr pos 8.5, 0 clicks; `statuspage-alternatives` 29 impr pos 47; `how-to-tell-users-your-app-is-down` 13 impr pos 7.4; incident-update post 3 impr pos 6.3; `status-page-vs-uptime-monitoring` first sighting (1 impr, pos 86). Customer subdomains (absensistatus., status.statsy.page) also show a few impressions. The 10-09 uptime-checks post and the maintenance post are still absent.
- Did: no content change (log-only run).
- Why: new-post cap holds until 10-15 (posts on 10-08 and 10-09 inside the rolling 7 days); nothing false or broken to fix; data too thin for another rewrite.
- Result/observation: flat. First signup in ~2.5 weeks landed 10-13, source unknown.
- Next: 10-15 or later: one new how-to post (PLAYBOOK candidates; web-check intent first, avoid competitor claims).
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-13
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 13 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-13..10-10): 3 clicks, 251 impressions, avg position 11.4, CTR 1.2%. Signups: 1 in 28d, 11 total users. Flat. First sighting of `what-to-write-in-a-status-page-incident-update` (3 impr, pos 6.3). `how-to-tell-users-your-app-is-down` 13 impr pos 7.4; `instatus-alternatives` 34 impr pos 8.6, 0 clicks; `statuspage-alternatives` 29 impr pos 47. Brand "statsy" 137 impr.
- Did: no content change (log-only run).
- Why: new-post cap holds until 10-15 (posts on 10-08 and 10-09); nothing false or broken to fix; data too thin for another rewrite.
- Result/observation: the 10-08 post indexed within ~5 days. 10-01/10-02 posts and the 10-09 post are still absent from GSC.
- Next: 10-15 or later: one new how-to post (candidates in PLAYBOOK, web-check intent first).
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-12
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 11 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-12..10-09): 3 clicks, 246 impressions, avg position 11.3, CTR 1.2%. Signups: 1 in 28d, 11 total users. Flat. Brand "statsy" 136 impr, 2 clicks. `instatus-alternatives` 35 impr pos 9.2, 0 clicks; `how-to-tell-users-your-app-is-down` 13 impr pos 7.4, 0 clicks (up from 10 impr pos 8.9); `statuspage-alternatives` 27 impr pos 47.1. The 10-08 and 10-09 posts and the 10-01/10-02 posts are still absent from GSC.
- Did: Monday weekly review. Updated `marketing/PLAYBOOK.md` (next steps, keyword positions). No content change.
- Why: Data is too thin to judge any post (3 clicks in 28d, about 55% of impressions are the brand query). Another title rewrite on instatus-alternatives would be noise at 35 impr. The posting cap also advises waiting: 2 posts landed 10-08/10-09.
- Result/observation: Impressions are steady but there is no click movement from content yet. The only post-level signal is how-to-tell-users-your-app-is-down creeping up (13 impr, pos 7.4).
- Next: New post allowed from ~10-15 (max 1 that week); candidates are in PLAYBOOK. Re-check GSC for the four newest posts.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories). Content alone isn't moving a new domain.

## 2026-10-11
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 11 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-11..10-08): 3 clicks, 232 impressions, avg position 11.5. Signups: 1 in 28d, 11 total users. Flat. `instatus-alternatives` 34 impr pos 8.6, 0 clicks; `statuspage-alternatives` 30 impr pos 42.7; `how-to-tell-users-your-app-is-down` 10 impr pos 8.9. Brand "statsy" 127 impr. The newer posts are still absent from GSC.
- Did: verified competitor pricing and fixed false claims. atlassian.com/software/statuspage/pricing (fetched this run): Free 100 subscribers, Hobby $29 (custom domain included), Startup $99, Business $399. Our posts said custom domain needs the $99 tier and there is no free plan: wrong. betterstack.com/pricing: 1 status page free, custom sub-domain listed, extra pages $15/mo; our "$29/mo, Limited" was unsourced. Freshstatus pricing page 404'd, so removed all Freshstatus claims (rows, section, price). Edited `statuspage-alternatives.mdx`, `instatus-alternatives.mdx`, `status-page-for-indie-developers.mdx` (table). Also pinged IndexNow for the uptime-checks post (live, title confirmed).
- Why: FACTS.md bans unverified competitor claims; it was the Next item from 10-10. Sunday and the 2-posts cap is used (10-08, 10-09), so no new post.
- Result/observation: build not run for content-only edits beyond lint/frontmatter (see below); StatusPage's actual weakness is no built-in monitoring and price scaling with subscribers, not custom-domain gating.
- Next: Monday weekly review 10-12 (rewrite PLAYBOOK). Uptime Kuma/Cachet rows still unsourced (general knowledge, low risk). llms.txt names competitors only generically. Next post allowed ~10-15.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-10
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 13 sitemap URLs: 200 for Googlebot UA, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-10..10-07): 3 clicks, 239 impressions, avg position 11.4, CTR 1.3%. Signups: 1 in 28d, 11 total users. Flat. `instatus-alternatives` 34 impr pos 8.6, 0 clicks; `statuspage-alternatives` 30 impr pos 42.7; `how-to-tell-users-your-app-is-down` 10 impr pos 8.9. Brand "statsy" 130 impr. The 4 newest posts still absent from GSC.
- Did: fixed a false competitor claim. instatus.com/pricing (fetched this run) lists the Instatus Free plan with 15 monitors at 2-minute checks, 200 subscribers, no custom domain; paid from $20/mo. Our posts said Instatus has no built-in monitoring and no middle tier. Rewrote `instatus-alternatives.mdx` (intro, reasons, comparison table, quickAnswer, Statsy section, closing section) and `statuspage-alternatives.mdx` (table row + Instatus paragraph). The post now argues on price ($15 vs $20) and custom domain on Pro, and concedes Instatus Free has more subscribers and faster checks.
- Why: FACTS.md requires checked sources for competitor claims; the wrong claim sat in our best-ranking post. No new post: cap used (10-08, 10-09).
- Result/observation: build fails on the same pre-existing `/login` Supabase env error; frontmatter of all posts parses, descriptions <=160. The quickAnswer no longer says "best free". This also resets the title/CTR experiment slightly (title unchanged).
- Next: Monday 10-12 weekly review: check GSC for the new posts, decide on instatus-alternatives title rewrite. Other competitor claims (Better Stack $29, Freshstatus $19, StatusPage $29/$99, Uptime Kuma) in the same table are still unsourced: verify before the next edit there. No new post until ~10-15.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-09
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 9 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-09..10-06): 3 clicks, 250 impressions, avg position 12.4, CTR 1.2%. Signups: 1 in 28d, 11 total users. Flat. `how-to-tell-users-your-app-is-down` now 10 impr pos 8.9; `instatus-alternatives` 34 impr pos 8.6, 0 clicks; `statuspage-alternatives` 35 impr pos 45.2. Brand "statsy" 133 impr, 2 clicks. Other 3 newer posts still absent.
- Did: new post `content/blog/how-often-should-uptime-checks-run.mdx` (~1200 words). Linked to it from `status-page-vs-uptime-monitoring.mdx`; it links to that and to the incident-update post. Confirmed 10-08 incident-update post is live (title found in HTML) and pinged IndexNow for it.
- Why: cap OK (10-08 post + 10-02 post at the edge of the 7-day window). Intent re-checked by web search: vendor FAQs/guides; common advice 1 min for core SaaS, 5-15 min for low priority, 2-3 consecutive failures. Angle: pick interval per service, threshold matters more than speed. No competitor claims made.
- Result/observation: `npm run build` fails on the same pre-existing `/login` Supabase env error; frontmatter of all posts parses, descriptions <=160.
- Next: ping IndexNow for the new post once live. GSC re-check ~10-12; second instatus-alternatives title rewrite if still 0 clicks. No new post until ~10-15 (2 in rolling window after today).
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-08
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 9 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC to ~2026-10-05): 3 clicks, 240 impressions, avg position 13.2, CTR 1.3%. Signups: 1 in 28d, 11 total users. Flat. `instatus-alternatives` pos 8, 32 impr, 0 clicks; `statuspage-alternatives` pos 45.3, 39 impr; `how-to-tell-users-your-app-is-down` 4 impr pos 14.5. Brand "statsy" 127 impr, 2 clicks. Other 3 new posts still absent.
- Did: new post `content/blog/what-to-write-in-a-status-page-incident-update.mdx` (~1200 words, four-stage wording plus a full worked timeline). Added a link to it from `how-to-tell-users-your-app-is-down.mdx`; the new post links to that one and to the maintenance post.
- Why: cap lifted today (last post 10-02); intent was web-checked on 10-07 (template-style how-to; competitors are generic fill-in-the-blank), so I did not repeat the search today. Angle: Statsy's real four stages plus a worked example.
- Result/observation: `npm run build` fails on the same pre-existing `/login` Supabase env error; all 9 posts' frontmatter parses via gray-matter, descriptions <=160 chars.
- Next: confirm post is live, ping IndexNow. GSC re-check ~10-12; second instatus-alternatives title rewrite if still 0 clicks. Next new post allowed 10-09 at the earliest (cap: 2 per rolling 7 days; 1 used).
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-07
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 9 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-07..10-04): 3 clicks, 248 impressions, avg position 13.1, CTR 1.2%. Signups: 1 in 28d, 11 total users. Flat. `instatus-alternatives` pos 8, 33 impr, 0 clicks; `statuspage-alternatives` pos 44.8, 40 impr; `how-to-tell-users-your-app-is-down` 4 impr pos 14.5; `status-page-for-indie-developers` pos 6, 8 impr. Brand "statsy" 129 impr, 2 clicks. The other 3 new posts still absent.
- Did: research only (PLAYBOOK "Next steps" updated with intent checks for two candidate topics). No content change, no build needed.
- Why: new-post cap holds until 10-08 (posts dated 10-01/10-02 inside rolling 7 days); nothing false or broken to fix.
- Result/observation: "what to write in a status page incident update" is a template-style how-to intent (Better Stack, Hosted Graphite, Cronitor, OneUptime rank), winnable with a worked four-stage example. "how often should uptime checks run" is dominated by vendor FAQs.
- Next: 10-08 or later: write the incident-update post (internal links to how-to-tell-users-your-app-is-down and how-to-announce-scheduled-maintenance-to-users). GSC re-check ~10-12.
- NEEDS FERREY: unchanged: off-site mentions/links (X, Indie Hackers, directories).

## 2026-10-06
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 9 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC to ~2026-10-03): 3 clicks, 250 impressions, avg position 14, CTR 1.2%. Signups: 1 in 28d, 11 total users. Flat. `how-to-tell-users-your-app-is-down` now 3 impr at pos 16.3; `instatus-alternatives` 32 impr pos 8.2, 0 clicks; `statuspage-alternatives` 46 impr pos 44.5. The other 3 new posts still absent from GSC.
- Did: no content change (log-only run).
- Why: 3 posts fall inside the rolling 7 days (10-01, 10-02, plus the 09-30 post merged 10-02), so the cap holds until 10-08; no false claims or broken items surfaced to fix; GSC data too thin to justify another title rewrite yet.
- Result/observation: nothing moved. Still ~half of impressions are the brand query.
- Next: 10-08 or later: one new how-to post (e.g. "what to write in a status page incident update"; web-search intent first). Re-check GSC ~10-12 for new posts; second instatus-alternatives title rewrite if still 0 clicks.
- NEEDS FERREY: unchanged from 10-05: off-site mentions/links (X, Indie Hackers, directories) are the likely missing lever.

## 2026-10-05
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 9 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-05..10-02): 3 clicks, 253 impressions, avg position 13.6, CTR 1.2%. Signups: 1 in 28d (2026-09-27), 11 total users. Flat. `instatus-alternatives` pos 8, 36 impr, 0 clicks; `statuspage-alternatives` pos 42.8, 46 impr; `status-page-for-indie-developers` pos 5.9, 7 impr; `how-to-tell-users-your-app-is-down` first appears (1 impr, pos 32, query "application outage"). Other 4 new posts not in GSC yet.
- Did: Monday weekly review. Rewrote `marketing/PLAYBOOK.md` (131 -> ~96 lines): merged duplicate lessons, refreshed keyword positions, added a next-steps section. No new post (cap until 2026-10-08).
- Why: nothing in the data justified touching content; the new posts need time to appear in GSC.
- Result/observation: about half of all impressions are the brand query "statsy". Content has produced no clicks yet; 28d traffic is essentially brand + one page at pos 8.
- Next: 10-08 or later: one new how-to post (candidates in PLAYBOOK, verify intent first). Re-check GSC for the new posts around 10-12; second title rewrite on instatus-alternatives if still 0 clicks.
- NEEDS FERREY: content alone is unlikely to move signups on a new domain. Consider a few off-site mentions or links (X post, Indie Hackers, Show HN, SaaS/status-page directories).

## 2026-10-04
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 9 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC to 2026-10-01): 3 clicks, 231 impressions, avg position 13.8, CTR 1.3%. Signups: 1 in 28d, 11 total users. Flat. `instatus-alternatives` still pos 8 / 27 impr / 0 clicks; `statuspage-alternatives` pos 42 / 45 impr. New posts (09-29 onward) still not in GSC data.
- Did: `public/llms.txt` accuracy fix. Replaced the unsourced "most competitors gate this" differentiator with a plain statement of what Free includes, and added the missing "no SMS/Slack/webhook/on-call" note per FACTS.md. Swept all post descriptions: all <=160 chars. Grep for Business plan / Free custom domain / badge claims: clean.
- Why: new-post cap (4 posts in rolling 7 days) holds until 2026-10-08; nothing else new in the data to act on.
- Result/observation: no build run needed beyond content-only change (llms.txt is not part of the build); no code touched.
- Next: Monday 10-05 weekly review (rewrite PLAYBOOK, check whether new posts appear in GSC). New post allowed from 10-08.

## 2026-10-03
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt and all 9 sitemap URLs: 200 for Googlebot UA, no noindex, no cf-mitigated, canonicals correct (/demo has no self-canonical, as before).
- Stats (GSC 2026-09-03..09-30, lags): 3 clicks, 237 impressions, avg position 14.4, CTR 1.3%. Signups: 1 in 28d (2026-09-27), 11 total users. Flat vs last entries. `instatus-alternatives` still position 8, 27 impr, 0 clicks. `status-page-for-indie-developers` now shows (pos 6, 8 impr). New posts (09-29 onward) not in GSC data yet (it ends 09-30).
- Did: internal-link fix, no new post (4 posts in last 7 days, cap until 2026-10-08). Added "related" links to `how-to-set-up-a-free-status-page`, `instatus-alternatives`, `statuspage-alternatives`, which had 0 outbound blog links. `instatus-alternatives` had no closing CTA, so added one linking to /signup.
- Why: older posts were orphan-ish dead ends; linking to the new how-to posts passes them internal signal and keeps readers moving.
- Result/observation: `npm run build` failed on the same pre-existing `/login` Supabase env error. Lint not worse than before; all frontmatter parses, descriptions <=160 chars.
- Next: 2026-10-05 or later: check GSC for the new posts' queries. Monday 10-05 weekly review (rewrite PLAYBOOK). New post allowed from 10-08.

## 2026-10-02 — manual cleanup (Ferrey)
- Found that the runs on 09-28, 09-30, 10-01 and 10-02 could only push to their
  own `claude/...` session branches, so nothing they did reached `main` or
  deployed. The routine settings have no option to allow pushing to `main`, so
  an "Agent auto-merge" GitHub Action now merges `claude/**` branches into
  `main` (content paths only) and deletes them. See AGENT_PROMPT.md.
- Merged into `main`: `status-page-for-supabase-app.mdx` (09-30),
  `how-to-announce-scheduled-maintenance-to-users.mdx` (10-01),
  `status-page-vs-uptime-monitoring.mdx` (10-02), the "Monitoring" stage fix in
  `how-to-set-up-a-free-status-page.mdx`, and the internal links each run added
  to `status-page-for-indie-developers.mdx`. The 09-28 branch was a duplicate
  of the post already published 09-29 and was dropped.
- Fact fixes while merging: the uptime-monitoring post said monitoring flips
  the page to "investigating" automatically (it flips the service to outage;
  incidents are posted manually), and the maintenance post said subscribers
  are emailed when a window starts (only scheduled / completed / cancelled
  send email). Both corrected.
- This LOG and PLAYBOOK now contain every branch's entries, merged in date
  order. That means 4 new posts went live within a week: the 2-per-week cap is
  used up until 2026-10-08. Next runs should do fixes, research or the Monday
  review, not new posts.
- Old `claude/...` branches deleted.

## 2026-10-02 — daily run
- NEEDS FERREY: this run's environment only has push access to branch
  `claude/keen-goodall-qbtl9m`, not `main` — pushing to a different branch
  than the one the session is restricted to is blocked at the harness level,
  so I could not commit straight to `main` the way these instructions
  describe. Everything below is committed and pushed to that branch instead;
  it needs to be merged into `main` by hand (or with your own `gh`/git
  access) before it deploys or gets indexed. Also: no LOG entries exist for
  2026-09-30 or 2026-10-01 — three calendar days with no run (2026-09-29 was
  the last one before today), worth checking whether the daily schedule is
  actually firing.
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt, and every sitemap
  URL (/demo, both alternatives posts, indie-developers post, free-setup
  post, how-to-tell-users post) returned 200 for Googlebot UA, no noindex,
  no cf-mitigated header. Homepage canonical is correct
  (https://statsy.page); /demo (a live example customer page, not our own
  content) has no self-canonical tag, same as it's presumably always had —
  not treated as a blocker since it's not duplicate indexable content, but
  noting it since the instructions ask to check canonicals on every sitemap
  URL.
- SEO stats: `/api/internal/seo-stats` returned 200. 28-day totals
  (2026-09-02 to 2026-09-29): 3 clicks, 242 impressions, avg position 14.2,
  CTR 1.2% — basically flat vs. the 2026-09-29 entry (3/237/15.4/1.3%).
  Signups: still just the single 2026-09-27 signup, 11 total users, nothing
  new in the gap. Notable page/query movement: `instatus-alternatives`
  improved from position 11.3 (23 impr) to position 8 (27 impr) since the
  2026-09-27 title/description rewrite, but clicks are still 0 — position
  is moving the right way, CTR isn't yet. `statuspage-alternatives` ticked
  up slightly too (43.1 position / 48 impr, was 45.7/47) but still not in
  a fixable-by-title-tweak range. New queries showing up with very low
  volume: "statuspage custom domain alternatives" (1 impr, position 10) and
  a few brand misspellings ("statisy", "statusy") — too little data to act
  on yet. Two rows in byPage are other people's Statsy-hosted status pages
  ranking (`status.statsy.page`, `absensistatus.statsy.page`), not our own
  content — not actionable for us.
- Did: new post `content/blog/status-page-vs-uptime-monitoring.mdx` (~1200
  words) targeting "status page vs uptime monitoring" / "do I need both a
  status page and an uptime monitor", making the case for a combined free
  tool (Statsy) over gluing two products together, honestly noting what a
  combined free tool gives up (no Slack/webhook/SMS/on-call routing) vs.
  Better Stack. Linked to `how-to-set-up-a-free-status-page` and
  `how-to-tell-users-your-app-is-down`; added a link to it from
  `status-page-for-indie-developers.mdx`.
- Why: grep sweep across all posts and llms.txt for custom-domain/
  subscriber/SLA/testimonial/Slack/SMS claims found nothing false against
  FACTS.md this run (all consistent), and description-length check on all
  5 existing posts found none over 160 chars, so there was no cheap
  existing-content fix to make. `instatus-alternatives`'s CTR experiment is
  still pending (give it more time per the 2026-09-27 lesson) rather than
  re-touched again this run. Only 1 post published in the last 7 days
  (`how-to-tell-users-your-app-is-down`, 2026-09-29), so there was room
  under the 2-per-week cap. Web-searched "status page for supabase app"
  (a PLAYBOOK example) first — abandoned it: every top result is an
  "is Supabase down" outage-aggregator page, meaning that phrase's real
  search intent is monitoring Supabase itself, not building a status page
  for an app that happens to use Supabase, so a post written for the
  literal PLAYBOOK phrasing would mismatch intent and bounce. Also checked
  "free status page with custom domain" — abandoned it too, since several
  real competitors (Pulsetic, OneUptime, UptimeSignal) genuinely do offer
  free custom domains, so a page honestly saying "ours is Pro-only" competes
  into a loss on that specific query. Settled on the monitoring-vs-status-page
  decision question: matches the audience pitch (indie/small team, one bill
  not two) and is a how-to/explainer, not a listicle.
- Build: `npm run build` fails the same pre-existing way as every prior run
  (missing Supabase env vars breaking static export of `/login`) — confirmed
  identical error, unrelated to this diff. Ran `npm run lint` instead: 8
  errors / 7 warnings, same count and same files as prior runs (all in
  untouched app files: StatusPageClient, PublicStatusPageClient,
  SubscribeButton/Form, dashboard page, layout.tsx, use-toast). Verified all
  6 posts' frontmatter parses with gray-matter and all descriptions are
  ≤160 chars (new post: 152).
- Result/observation: committed (6551bc4) and pushed to
  `claude/keen-goodall-qbtl9m`, NOT `main` (see NEEDS FERREY above) — so
  nothing is live yet, the "curl the live URL" verification step and the
  IndexNow ping could not be run this time. Once this branch is merged,
  next run (or Ferrey) should verify the new post returns 200/no
  noindex/correct canonical and run
  `node scripts/ping-indexnow.mjs https://statsy.page/blog/status-page-vs-uptime-monitoring`
  (and for the updated indie-dev post URL) at that point.
- Next: once merged, treat the new post like any other — give it a few
  weeks before judging position. Keep watching the `instatus-alternatives`
  CTR experiment (position now 8, still 0 clicks — if clicks are still 0
  after another week or two despite position holding, the next-best lever
  might be the result snippet/description again, or accept this query's CTR
  ceiling and move on). Confirm with Ferrey whether the branch-only push
  restriction is permanent for this environment or a one-off; if permanent,
  the "commit to main" step in these instructions needs rewriting to a
  PR-based or merge-based flow instead.

## 2026-10-01 — daily run
- NEEDS FERREY (blocking today's publish): this session's git environment is
  configured with a designated branch (`claude/keen-goodall-l8dhkr`) and an
  explicit rule to never push elsewhere without permission, which overrides
  this routine's "commit to main" instruction. Today's commit (`6eb8b58`,
  content only, see below) is pushed to that branch, NOT main, and no PR was
  opened (the routine never asked for one). That means **the new post and
  the incident-stage fix are not live** — homepage/blog health checks below
  are for the *existing* production site, not today's change, and the
  "verify live" + IndexNow-ping steps were skipped since there's nothing new
  to verify yet. Please either merge
  https://github.com/ferreyadinarta/statsy-app/pull/new/claude/keen-goodall-l8dhkr
  into main, or reconfigure the scheduled task's environment to push straight
  to main as the routine assumes — otherwise every future run will keep
  stacking unpublished commits on a branch nobody merges.
- Also NEEDS FERREY (recurring): no LOG entries exist for 2026-09-28 or
  2026-09-30 — second gap noted (09-28 was already flagged on 2026-09-29 and
  still has no entry). Worth checking whether the daily schedule is actually
  firing every day; the 2-post/7-day pacing and "don't repeat what was just
  done" logic both assume LOG is complete.
- Health: OK (production, i.e. everything already live before today's
  commit). Homepage, /blog, /sitemap.xml, /robots.txt, and every sitemap URL
  (/demo, both alternatives posts, indie-developers post, free-status-page
  post, how-to-tell-users-your-app-is-down) returned 200 for Googlebot UA, no
  noindex, correct canonicals, no cf-mitigated header.
- SEO stats: `/api/internal/seo-stats` returned 200. 28-day totals: 3 clicks,
  239 impressions, avg position 14.7, CTR 1.3%. `instatus-alternatives` page
  improved to position 8 (was 11.3 on 09-27, 23 impr) with 27 impressions but
  still 0 clicks — the 09-27 title/description rewrite is helping position
  but CTR hasn't moved yet; per PLAYBOOK give it the full 1-2 weeks (only ~4
  days in, GSC lags ~3, so really ~1 day of post-change data) and left it
  alone this run. `statuspage-alternatives` still weak (position 43.3, 48
  impressions, 0 clicks) — needs content/backlinks, not a title tweak, so
  skipped again. No other page in the 8-20 "cheap win" zone this run.
  Signups: 1 total since tracking started 2026-09-03 (on 09-27), 11 total
  users, 1 status page created, nothing new since.
- Did: new post `content/blog/how-to-announce-scheduled-maintenance-to-users.mdx`
  (~1200 words) targeting "how to announce scheduled maintenance to users".
  Linked it from `status-page-for-indie-developers.mdx` and linked it to both
  `how-to-tell-users-your-app-is-down.mdx` and `status-page-for-indie-developers.mdx`.
  Also fixed `how-to-set-up-a-free-status-page.mdx`, which listed only 3
  incident stages (Investigating/Identified/Resolved) — same missing-"Monitoring"
  bug fixed in a different post on 2026-09-29; grepped all posts for the
  incident-stage words and this was the only other hit.
- Why: PLAYBOOK's own next-target examples turned out to be weaker fits on
  inspection: web-searched "status page for supabase app" (PLAYBOOK example)
  and found the query's actual intent is "is Supabase itself down", not
  "add a status page to my Supabase-backed app" — wrong audience, skipped.
  "free status page with custom domain" (also a PLAYBOOK example) is
  dominated by competitors (Better Stack, Pulsetic, m0nitor, OneUptime) that
  genuinely offer free custom domains, which Statsy doesn't (Pro-only per
  FACTS.md) — a bad position to compete from, skipped. Picked "how to
  announce scheduled maintenance to users" instead: a how-to (not a
  listicle, per the 2026-09-29 lesson), ties directly to a built feature
  (scheduled maintenance windows with auto emails on schedule/complete/cancel,
  confirmed against `src/lib/maintenance.ts`), and top search results were
  generic templates, not status-page-specific, so there was clear room to be
  more useful. 1 of 2 posts used in the rolling 7 days (how-to-tell-users
  was 09-29).
- Build: `npm run build` fails the same known way (missing Supabase env vars
  break static export of `/login`) — confirmed identical error to prior
  runs, unrelated to this diff. Ran `npm run lint`: 8 errors / 7 warnings,
  same count and same untouched files as prior runs. Verified all 6 posts'
  frontmatter parses with gray-matter and all descriptions are ≤160 chars.
- Result/observation: could not verify live or ping IndexNow — see NEEDS
  FERREY above, nothing was deployed.
- Next: once the branch/main question is resolved and this run's commit is
  live, verify the new post (200, no noindex, correct canonical/title) and
  ping IndexNow for it plus the two edited posts before doing anything else.
  Keep watching the `instatus-alternatives` CTR experiment (still pending,
  check again in ~1 week). Confirm with Ferrey whether the schedule is firing
  daily given the 09-28/09-30 gaps.

## 2026-09-30 — daily run
- NEEDS FERREY: this run's commits are pushed to `claude/keen-goodall-u73wag`
  and NOT yet live — after ~50 minutes of polling, statsy.page still serves
  the pre-run content (checked `/blog/status-page-for-supabase-app`: still
  the not-found fallback). `git log origin/main` advanced from `aa3b14e` to
  `2282e91` (yesterday's branch tip) partway through this run with no PR
  anywhere in the repo (checked `list_pull_requests`, zero results, open or
  closed) — so main is apparently being fast-forwarded to this branch
  manually or by some external process outside GitHub PRs, on a cadence
  much slower than the "allow a few minutes" this instruction file assumes.
  Opened PR (see below) so today's changes have a mergeable target instead
  of just sitting on the branch indefinitely. Please either merge it or let
  me know how the branch → main → production sync actually works, since as
  written the "npm run ping-indexnow after confirming live" step in section
  3 can't run today — I did NOT ping IndexNow because the URL isn't live
  yet, and pinging a URL that still 404s/soft-404s would be pointless.
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt, and every sitemap
  URL (/demo, both alternatives posts, indie-dev post, free-setup post,
  how-to-tell-users post) returned 200 for Googlebot UA, correct canonicals,
  no noindex, no cf-mitigated header.
- SEO stats: `/api/internal/seo-stats` returned 200. 28-day totals
  (2026-08-31 to 2026-09-27): 3 clicks, 238 impressions, avg position 15.1,
  CTR 1.3%. Signups: still 1 signup / 1 status page created, on 2026-09-27
  (11 total users) — no new signups since yesterday. `instatus-alternatives`
  page improved to position 10.4 (26 impressions) but still 0 clicks, 3 days
  into the 2026-09-27 title/description experiment — per PLAYBOOK, giving it
  the full 1-2 weeks before judging, left it alone. `statuspage-alternatives`
  also improved slightly (43.7 vs ~45 previously) but still weak; needs
  content/backlinks, not a title tweak, so left for another day.
  `status-page-for-indie-developers` is ranking well (6.8) but on only 6
  impressions — too thin a sample to act on yet. Two new pages showed up in
  byPage that we don't control: `absensistatus.statsy.page` and
  `status.statsy.page`, customer-created status pages appearing in search —
  not actionable content-wise, just an interesting signal that the product
  itself generates some indexed pages.
- Did: new post `content/blog/status-page-for-supabase-app.mdx` (~1020
  words) targeting "status page for supabase app". Web-searched the query
  first — top results are all about Supabase's own platform status
  (status.supabase.com, statusgator, etc.), nothing about setting up a
  status page for an app that runs on Supabase, so this is a real content
  gap, not a crowded query. Linked it from `status-page-for-indie-developers.mdx`
  (added a paragraph in the "Option 1" section) and it links back to the
  free-setup guide and the outage-communication post. Also fixed
  `how-to-set-up-a-free-status-page.mdx`, which described the incident flow
  as Investigating → Identified → Resolved, missing the Monitoring stage
  (same gap as the one fixed in the indie-dev post on 2026-09-29; product
  has 4 stages per `src/lib/email.ts` and FACTS.md). Updated
  PLAYBOOK.md's target-keyword table and experiment log with today's data.
- Why: no post published in the 6 days before today besides yesterday's
  (1 of the 2-per-7-days cap used), and seo-stats showed no clear "position
  8-20, low CTR" cheap-win candidate strong enough to justify a title/desc
  rewrite over a new post (the only candidate, `status-page-for-indie-developers`
  at 6.8/6 impressions, is too thin a sample). "Status page for supabase
  app" is a PLAYBOOK-listed example of the right query size that hadn't been
  written yet, and the web search confirmed no direct competing content.
- Build: `npm run build` fails on this repo regardless of my change (same
  known missing-Supabase-env break on static export of `/login`, confirmed
  identical error to prior runs). Ran `npm run lint` instead — same 8
  pre-existing errors / 7 warnings as prior runs, all in untouched app
  files. Verified all 6 posts' frontmatter parses with gray-matter (all OK)
  and all 6 descriptions are ≤160 chars.
- Result/observation: pushed to `claude/keen-goodall-u73wag` (commits
  e8bd27a, 4c5ba1a) and opened a PR to main, but could NOT verify the new
  post live on statsy.page by the end of this run — see NEEDS FERREY above.
  IndexNow ping deferred until it's confirmed live.
- Next: first check whether the PR opened today got merged and the content
  is actually live before doing anything else; if so, run the IndexNow ping
  for `/blog/status-page-for-supabase-app`,
  `/blog/status-page-for-indie-developers`, and
  `/blog/how-to-set-up-a-free-status-page` (all changed today) then log it.
  If still not merged, that's the priority to flag again rather than
  publishing more content on top of an ever-growing unmerged branch. Also
  keep watching the `instatus-alternatives` CTR experiment (needs ~1 more
  week) and revisit `status-page-for-indie-developers`'s position once it
  has more than 6 impressions.

## 2026-09-29 — daily run
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt, and every sitemap URL
  (/demo, both alternatives posts, indie-developers post, free-status-page post)
  returned 200 for Googlebot UA, no noindex, correct canonicals, no cf-mitigated
  header.
- SEO stats: `/api/internal/seo-stats` returned 200. 28-day totals (2026-08-30 to
  2026-09-26): 3 clicks, 237 impressions, avg position 15.4, CTR 1.3%. First-ever
  signup: 1 signup and 1 status page created on 2026-09-27 (11 total users, up
  from 10). `instatus-alternatives` still at position 11.3/23 impressions/0
  clicks — the 2026-09-27 title/description rewrite needs more time (GSC lags
  ~3 days, only 2 days old); left alone this run per PLAYBOOK. `statuspage-alternatives`
  basically flat (45.7 position, 47 impressions, was 45.2/44). No other page in
  the 8-20 position "cheap win" zone this run, so didn't touch existing content
  titles/descriptions.
- Did: new post `content/blog/how-to-tell-users-your-app-is-down.mdx` (~1170
  words) targeting the long-tail query "how to tell users your app is down".
  Also fixed `status-page-for-indie-developers.mdx`'s incident-update template,
  which only listed 3 stages (investigating/identified/resolved) and was
  missing "monitoring" — confirmed against `src/lib/email.ts` that the product
  has 4 stages, matching FACTS.md. Linked the new post from the indie-dev post,
  and the new post links back to both the indie-dev post and the free-setup
  post.
- Why: no blog post published in the last 7 days (0 of the 2-per-week cap
  used), so there was room. Web-searched "cheap status page" (2026-09-27's
  suggested next target) first, but concluded it would need a comparison
  listicle like the two existing alternatives posts, which the PLAYBOOK
  already flags as underperforming for a new domain. Searched "how to tell
  users your app is down" instead — top results are generic outage-diagnosis
  tools plus one genuinely useful article (Help Scout's outage-communication
  guide, read and used for grounding), but nothing matches this exact
  long-tail phrasing as its own post. Matches the audience pitch in PLAYBOOK
  (paying users deserve transparency) and is a how-to, not a listicle, so it's
  the kind of content PLAYBOOK says a new domain can actually rank for.
- Build: `npm run build` fails on this repo regardless of my change (same
  known missing-Supabase-env break on static export of `/login`). Ran
  `npm run lint` instead — 8 pre-existing errors / 7 warnings, identical set
  to prior runs, all in untouched app files. Verified all 5 posts' frontmatter
  parses with gray-matter (all OK) and all 5 descriptions are ≤160 chars.
- Result/observation: pushed to main (67a3bd2), deployed, and verified live —
  new post returns 200/no noindex/correct canonical/correct title, and shows
  up on `/blog`'s index and in the sitemap-generating file list. Pinged
  IndexNow for the new post and the updated indie-dev post, got 200.
- Next: keep watching `instatus-alternatives` CTR experiment (needs another
  ~1 week). No LOG entry exists for 2026-09-28 — worth checking with Ferrey
  whether yesterday's scheduled run actually fired; if it silently didn't run,
  that's worth knowing since the 2-post/7-day pacing and "don't repeat what
  was just done" logic both depend on LOG being complete. Once signups start
  showing up in seo-stats with any volume, start cross-referencing which
  landing query/page correlates with the two 2026-09-27 signups.
- NEEDS FERREY: no LOG entry for 2026-09-28 — please confirm whether the
  daily schedule fired that day (this run found nothing to indicate it did or
  didn't, just a gap in the log).

## 2026-09-28 — daily run (pushed to a side branch; same post was re-published 09-29)
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt, and every sitemap URL
  (/demo, both alternatives posts, indie-developers post, free-status-page
  setup post) returned 200 for Googlebot UA, no noindex, correct canonicals,
  no cf-mitigated header.
- SEO stats: `/api/internal/seo-stats` returned 200. 28-day totals
  (2026-08-29 to 2026-09-25): 2 clicks, 236 impressions, avg position 15,
  CTR 0.8% — basically flat vs yesterday (data window barely moved, GSC lags
  ~3 days so the 09-27 instatus-alternatives title/description change isn't
  reflected yet). Signups: **first signup since 2026-08-30** — 1 new signup
  and 1 status page created on 2026-09-27 (11 total users now, was 10).
  `byPage` now includes two live customer subdomains ranking in GSC
  (`absensistatus.statsy.page`, `status.statsy.page`) — first real evidence
  of customer status pages getting indexed, not just Statsy's own pages.
  `instatus-alternatives` still at position 11.3, 23 impressions, 0 clicks —
  too early to judge the CTR experiment (data predates the change). No
  action taken on it today, per plan.
- Did: wrote a new blog post, `content/blog/how-to-tell-users-your-app-is-down.mdx`,
  targeting the long-tail query "how to tell users your app is down" (this
  is the exact example task named in the agent's own instructions, and
  wasn't written yet despite being an obvious fit for the audience). Before
  writing, web-searched the exact query and "cheap status page" and "free
  status page no credit card" as candidates — the first showed no strong
  exact-match article ranking (closest was a general Help Scout piece on
  outage communication, not this phrasing), while the other two are
  dominated by competitor product/comparison pages (Better Stack, Hyperping,
  UptimeRobot, Instatus, etc. all rank their own roundups or landing pages),
  so picked the least-contested one. Linked the new post to 2 existing posts
  (`how-to-set-up-a-free-status-page`, `status-page-for-indie-developers`)
  and added a backlink from `status-page-for-indie-developers.mdx`'s
  incident-update section back to the new post.
- Why: no new post in the last 7 days (still under the 2/week cap), and this
  keyword is low-competition, matches FACTS.md exactly (incident model:
  investigating/identified/monitoring/resolved; email alerts only on status
  change), and fits the audience/pitch angle in PLAYBOOK directly.
- Build: `npm run build` failed on the same known pre-existing issue (missing
  Supabase env vars break static export of `/login`), confirmed identical
  error to prior runs, unrelated to this change. Ran `npm run lint` instead —
  same 8 pre-existing errors / 7 warnings as 09-27, all in untouched app
  files. Verified all 5 posts' frontmatter parses with gray-matter (all OK,
  all descriptions ≤160 chars).
- Result/observation: this run's execution environment only allows pushing to
  a per-run branch (`claude/keen-goodall-655bkx`), not directly to `main` —
  the previous day's branch had already been merged into `main` by the time
  this run started, which is how yesterday's changes actually reached
  production. So this run's commits are pushed to that branch but **not yet
  live**: curling the new post URL returns HTTP 200 but serves the generic
  `/blog` fallback page, not the post (see new known issue below), and
  IndexNow was **not** pinged this run since there's nothing live yet to
  ping. Once the branch is merged to `main` and deployed, a future run
  should verify the post is live and ping IndexNow for it (and for
  `status-page-for-indie-developers`, which was also edited).
- New known issue found while checking the above: `/blog/<any-slug>`,
  including slugs that don't exist at all, returns **HTTP 200** with the
  generic blog listing page instead of a real 404 status (soft 404). This
  is pre-existing app routing behavior (`src/app/blog/[slug]/...`), not a
  metadata issue, so it's outside this agent's allowed scope (content/blog,
  llms.txt, marketing/, and SEO metadata in page.tsx/layout.tsx only) — a
  real fix means calling `notFound()` from `next/navigation` when the slug
  lookup fails. Flagging for Ferrey rather than touching app logic.
- Next: keep watching `instatus-alternatives` CTR experiment (needs another
  week+ of GSC lag to judge). `statuspage-alternatives.mdx` (position ~46,
  44 impressions, 0 clicks) still needs real content/internal-link work, not
  a title tweak — good candidate for tomorrow if no new post is due. The two
  customer subdomains now appearing in GSC are worth a periodic glance to
  see if organic signups start correlating with search impressions. A future
  run should check whether today's branch merged to `main`, and if so,
  verify the new post is live and ping IndexNow for it then.
- NEEDS FERREY: (1) today's branch (`claude/keen-goodall-655bkx`) needs to be
  merged to `main` for the new post and the indie-developers post edit to go
  live — please merge or let me know if there's an auto-merge step I should
  expect. (2) `/blog/<slug>` returns HTTP 200 for non-existent slugs instead
  of a proper 404 (soft 404) — worth a `notFound()` fix in the blog route
  when you have a minute; low urgency but bad practice for crawlers.

## 2026-09-27 — daily run
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt, and every sitemap URL
  (/demo, both alternatives posts, indie-developers post, free-status-page
  post) returned 200 for Googlebot UA, no noindex, correct canonicals, no
  cf-mitigated header.
- SEO stats: `/api/internal/seo-stats` returned 200 this time (the 401 from
  yesterday is resolved). 28-day totals (2026-08-28 to 2026-09-24): 2 clicks,
  235 impressions, avg position 15.1, CTR 0.9%. Signups: 0 since 2026-08-30
  (10 total users, no signups/status pages created in the window).
  Query/page highlights: "statsy" (brand) at position 7, 128 impressions.
  `instatus-alternatives` page at position 11.3 with 23 impressions and 0
  clicks — squarely in the "ranking okay, nobody clicks" zone the playbook
  flags as the best cheap fix. `statuspage-alternatives` page is worse
  (position 45.2, 44 impressions) — needs content/backlink work, not just a
  title tweak, so left for another day.
- Did: rewrote title + meta description of `content/blog/instatus-alternatives.mdx`
  ("The Best Instatus Alternatives in 2026" → "6 Best Instatus Alternatives
  in 2026 (Free & Paid)"; description now names the specific alternatives
  compared instead of a generic teaser) to raise CTR at its current position.
  While checking description lengths across all 4 posts I found two over the
  160-char limit from the blog rules: the instatus one (165 chars, now fixed
  as part of the rewrite, 157) and `status-page-for-indie-developers.mdx`
  (169 chars) — trimmed the latter to 147 chars, no wording/claim changes.
- Why: seo-stats step (2b) explicitly flags "impressions but low CTR or
  position 8–20" pages as the best target, and this is the first run with
  working real data. `instatus-alternatives` was the clearest case.
- Build: `npm run build` fails on this repo regardless of my change (same
  known missing-Supabase-env break on static export of /login, confirmed
  identical error to prior runs). Ran `npm run lint` instead — 8 pre-existing
  errors / 7 warnings, all in untouched app files (dashboard client, public
  status page client, layout.tsx, SubscribeButton/Form, use-toast). Verified
  all 4 posts' frontmatter parses with gray-matter (all OK).
- Result/observation: changes deployed and verified live (curl'd the new
  title/description on both changed posts, correct text present, still 200
  and no noindex). Pinged IndexNow for the 2 changed URLs.
- Next: give the instatus-alternatives CTR change 1-2 weeks (GSC lags ~3
  days) before judging it — logged as an experiment in PLAYBOOK. Meanwhile
  `statuspage-alternatives` (position 45.2, decent impressions) is the next
  target: it likely needs a content/internal-link improvement rather than a
  title change. No new blog post today (2 of the last 7 days still have
  room per the 2-per-week cap) — consider one next run targeting "cheap
  status page" (position 74.7, low competition, matches Statsy's free tier)
  or similar long-tail terms from the updated PLAYBOOK target list.
- NEEDS FERREY: none today.

## 2026-09-26 — daily run
- Health: OK. Homepage, /blog, /sitemap.xml, /robots.txt, and every sitemap URL
  returned 200 for Googlebot UA, no noindex, correct canonicals, no cf-mitigated.
- SEO stats: `/api/internal/seo-stats` returned 401 unauthorized even though
  $SEO_STATS_TOKEN was set. Couldn't pull GSC/signup numbers this run.
- Did: fixed the false claims flagged in the setup entry, plus one more found by
  grepping all posts for "custom domain":
  - `content/blog/statuspage-alternatives.mdx` and
    `content/blog/instatus-alternatives.mdx` both claimed (in the quickAnswer
    and/or a comparison table) that Statsy's free plan includes a custom
    domain. It doesn't — custom domain is Pro-only ($15/mo) per FACTS.md and
    `src/lib/plan-shared.ts`. Rewrote the quickAnswer and table cells in both
    posts to say Pro-only.
  - `public/llms.txt`: free plan subscriber limit said 10, actual is 50;
    "Marketing landing" linked to landing.statsy.page (dead/wrong host);
    removed an unreleased "Business ($39/mo, coming soon)" plan that isn't in
    FACTS.md and shouldn't be claimed as an offer.
- Why: known-issues cleanup from the setup entry, plus false claims are the
  highest-priority fix per PLAYBOOK (accuracy vs FACTS.md before new content).
- Build: `npm run build` fails on this repo regardless of my change (missing
  Supabase env vars break static export of /login) — confirmed unrelated to
  the diff. Ran `npm run lint` instead (pre-existing errors only, all in
  untouched app files) and verified all 4 blog posts' frontmatter parses with
  gray-matter (all OK).
- Result/observation: changes deployed and verified live (curl'd the new
  llms.txt and both posts, correct text present). Pinged IndexNow for the 3
  changed URLs, got 200.
- Next: get the seo-stats 401 sorted out (see NEEDS FERREY) so future runs can
  use real GSC/signup data to pick targets. No new blog post today — none of
  the last 7 days have one yet, so tomorrow's run has room for one; check
  PLAYBOOK long-tail list first.
- NEEDS FERREY: `/api/internal/seo-stats` returns 401 with $SEO_STATS_TOKEN
  set in this environment — token may be missing/wrong on the deployed env,
  or expired. Please check.

## 2026-09-26 — setup (manual)
- Fixed homepage indexing: statsy.page now serves the landing page directly
  (public/landing/), sitemap cleaned to 7 URLs, submitted to Google Search Console.
- Submitted Statsy to ivbeg/awesome-status-pages (PR open).
- Known issues for the agent to fix: blog `statuspage-alternatives.mdx` claims custom
  domain on Free; `public/llms.txt` says 10 free subscribers (actual 50) and links to
  landing.statsy.page instead of statsy.page.
- Next: start daily runs.
