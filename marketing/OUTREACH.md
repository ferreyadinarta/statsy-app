# Outreach drafts

Ready-to-post text for Ferrey. Nothing here has been posted. The agent adds one on Saturdays and keeps 5 open drafts at most. When one is posted or rejected, move it to Done with the date and, later, the signups it brought (`bySource` in seo-stats).

Add `?utm_source=<place>` to links so signups can be counted.

## Open

### 1. DEV article: maintenance messages to copy (drafted 2027-01-02)
- **Where:** DEV Community, https://dev.to/new. Rule checked 2027-01-02 at https://dev.to/terms: posts must be on-topic, high quality and "not designed primarily for the purposes of promotion or creating backlinks". Its editor supports `canonical_url` and an `ai_disclosure_level` field (editor guide, https://dev.to/p/editor_guide). Tags: `webdev`, `devops`, `saas`, `startup`. I could not read a separate self-promotion page, so read the DEV guidelines once before posting.
- **Why these readers:** developers who run a small product and have never had to write a "we're down for maintenance" message. The post is useful without Statsy. The target page has 1,386 impressions at position 26 and needs links from other sites more than it needs edits.
- **How:** post it as yourself, say you run Statsy, keep the canonical URL pointing at our post so the link credit goes to the page. Set `ai_disclosure_level` to whatever is true for how you wrote it. Reply to comments yourself. Don't ask anyone to upvote.
- **Link to use:** `https://statsy.page/blog/maintenance-message-examples-for-your-website?utm_source=devto`

Text (title: **Maintenance messages you can copy, and the four facts every one needs**):

```
---
title: Maintenance messages you can copy, and the four facts every one needs
published: false
tags: webdev, devops, saas, startup
canonical_url: https://statsy.page/blog/maintenance-message-examples-for-your-website?utm_source=devto
---

The first time you take your site down on purpose, you end up writing "We'll be back soon!" on a white page. That tells visitors nothing. Soon could mean five minutes or tomorrow.

Every good maintenance message has the same four facts:

1. **What is affected.** "The dashboard", "API requests", "the whole site".
2. **When.** A start and end time as a range, in UTC. "02:00 to 03:00 UTC" beats "tonight".
3. **What users will notice.** Downtime, slowness, logged-out sessions.
4. **What to do.** Usually nothing. If they must retry or save work, say so here.

Use the word "temporarily" when the site is fully down. Without it, "down for maintenance" can read as "this service is gone".

Here is that recipe applied to the cases I run into most.

**Before the work (planned):**

> Planned maintenance on 24 Nov, 02:00 to 03:00 UTC. The site will be temporarily unavailable. Nothing is needed from you.

**Only part of the product is affected:**

> We're upgrading our billing system on 24 Nov, 02:00 to 02:30 UTC. You won't be able to change your plan during that time. Everything else will work as usual.

**It's taking longer than you said:**

> Maintenance is taking longer than planned. We now expect to be back by 04:00 UTC. Your data is safe, and we'll post the next update at [status link] by 03:30 UTC.

**For developers calling your API:**

> The API and dashboard are unavailable from 02:00 to 03:00 UTC for a server upgrade. Requests during this time return a 503. Retry after 03:00 UTC.

**When it's done, so nobody has to test the site:**

> Maintenance is finished and the site is back to normal as of 02:41 UTC. You don't need to do anything.

One thing people get wrong is serving the maintenance page with a 200 status. Search engines can then index "down for maintenance" as your page. Return a 503 with a Retry-After header instead.

I collected 20 of these (site down, system maintenance, banner and email versions too) here: https://statsy.page/blog/maintenance-message-examples-for-your-website?utm_source=devto

Disclosure: I'm the solo maker of Statsy, a status page and uptime monitor, so I'm biased about where these messages should be posted. The messages work on any status page or a plain HTML file.
```

## Done

None yet.
