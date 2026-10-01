# Making a new redesign preview

The checklist we follow every time we pitch a rebuild. Everything happens in the
admin portal: no code changes, no deploys.

**Left side:** the lead's current website, live (a screenshot only if their site
blocks embedding).
**Right side:** our rebuild on `<name>.vercel.app`, live.

Both sides are interactive: the prospect can scroll, click and type on each. Only
the divider handle drags.

---

## Before you start

- [ ] Our rebuild is deployed and loads at `https://<name>.vercel.app/`
- [ ] **The rebuild is actually better than their site** (see "Quality bar" below)
- [ ] You have the lead's current site URL, the contact's name, and the company name as they write it

## Quality bar for the rebuild

The prospect sees both sites side by side and can check anything we claim. Before
sending, run Lighthouse (Chrome DevTools → Lighthouse → Mobile) on **both** sites.
Ours must match or beat theirs, and must have:

- [ ] a `<title>`, meta description and `<html lang>`
- [ ] labels on every form field, and a form that actually submits
- [ ] no horizontal overflow at 390px wide; tap targets ≥ 44px
- [ ] no console errors
- [ ] embedding allowed (no `X-Frame-Options` / `frame-ancestors` header)
- [ ] the click-tracking snippet in its `<head>`, so we can see where the lead clicks:
  `<script src="https://trybsq.com/embed/track.js" defer></script>` (copy it from the
  lead's page → Analytics → Click tracking)

If their site wins on something, fix the rebuild first or don't mention that topic.

## Step 1: Create the draft

**Admin → New preview.** Fill in:

| Field | Notes |
|---|---|
| Company | As they write it. The link fills in from this: "Guy Muller Law" to `guymullerlaw` |
| Contact name | Who it is for |
| Link | Edit it if you want something else, e.g. `guymuller`. Lowercase letters, numbers, single hyphens |
| Lead's current website | Full URL, e.g. `https://guymullerlaw.com/` |
| Our rebuild | Full URL, e.g. `https://guymullerlaw.vercel.app/` |

**Create draft** saves it and checks whether both sites can be embedded. Nothing is
public yet. The add form only asks for these basics; the intro, scorecard, findings, brand
and booking sections are on the lead's page, and every field there (company, contact, link
included) can be edited any time.

## Step 2: Check the Embedding panel

On the edit page:

- **Our rebuild: Blocked** → remove the framing header from the rebuild project, then **Re-check**.
- **Their site: Blocked** → take a screenshot and switch the left side to it:
  ```bash
  pnpm capture -- guymullerlaw https://guymullerlaw.com/
  ```
  Upload `public/shots/guymullerlaw-before.png` somewhere public, choose
  **Left side shows → A screenshot**, and paste its URL. Check the image first:
  no cookie banner or chat bubble over the hero. (Automatic screenshots are on the roadmap.)

## Step 3: Measure, then write the findings

Every finding must be true of their site **today**. A wrong claim in front of a
lawyer or a dentist loses the deal, and they're looking at their own site right
next to the claim.

```bash
URL=https://guymullerlaw.com/
curl -sL $URL -o /tmp/site.html
grep -o 'href="tel:[^"]*"' /tmp/site.html | sort -u    # click-to-call links
grep -o 'href="sms:[^"]*"' /tmp/site.html | sort -u    # text links
grep -c '<form' /tmp/site.html                          # enquiry forms on the homepage
grep -o '<meta name="viewport"[^>]*>' /tmp/site.html    # missing = not mobile-friendly
grep -oE '(&copy;|©)[^<]{0,40}' /tmp/site.html          # footer year
```

| Finding | How to measure it | Only claim it if |
|---|---|---|
| Speed | Lighthouse or [PageSpeed Insights](https://pagespeed.web.dev/), mobile, Largest Contentful Paint | You measured it today, and ours is faster |
| Mobile | Chrome DevTools at 390px wide: overflow, tiny text, tap targets | You saw it, and ours doesn't have the problem |
| Ways to enquire | The `tel:`, `sms:` and `<form` checks, on the homepage **and** the contact page | There really is no form / call / text path |
| Freshness | Footer year, blog dates | The evidence is visible on the site |
| Their traffic numbers | Their analytics | You actually have their data; otherwise leave it out |

Findings are an audit: crawl every page in their sitemap, measure on a phone and a desktop, read
the response headers and the source. Up to 30, each with a **number**, **what it measures**, one or
two sentences of **detail** specific to their site, and **points**. Problems cost 1 to 7, strengths
earn 1 to 3 (be critical, praise sparingly, and only for what is actually good). The page lists them
as a scrolling feed with the running total, and shows the three biggest problems up top, so put the
worst first and a strength after every few problems. The Guy Muller audit is in
`src/lib/data/guymuller-audit.json`, a model of the level of evidence to reach for. The same 28 findings are the
starting entries of **Library, Findings** (grouped by topic: conversion, trust, mobile, speed, search, accessibility,
security, content). In a lead's Findings, **Add from library** copies one in; then replace its numbers with what you
measured on their site, the same day. Library findings never show on a page by themselves.

**Scorecard:** run [PageSpeed Insights](https://pagespeed.web.dev/) (mobile) on **their site and
our rebuild, the same day**. **Standard rows** in the Scorecard card adds the usual metrics; copy
the numbers in and say how you measured, e.g. "PageSpeed Insights, mobile, 14 Sep 2026". Each row
says who wins. If their site wins a row, fix the rebuild or delete the row.

**Brand:** sample their main colours from the live site (DevTools or a colour picker) and list
their typefaces. Do the same for the rebuild. Leave it empty if the difference isn't obvious.

**Headline:** wrap the second half in `<em>…</em>` to mute it. It has to be true
too. Don't call a strong site weak.

## Step 4: Preview the draft

**Preview** opens the page exactly as the prospect will see it (opens there aren't
counted). Check:

- [ ] Left is their site, right is our rebuild, both scroll and click
- [ ] The divider and slider work; the desktop layout shows on a phone too (scaled down)
- [ ] "Prepared for {contact} at {company}" is right
- [ ] Headline, intro, scorecard and findings read correctly
- [ ] Anything tagged **SAMPLE** is filler from **Library**; it won't show on the live link
- [ ] "Book 15 minutes" opens the right booking link

## Step 5: Publish and send

1. **Publish.** The link now works.
2. **Copy link** and open it on your phone and a laptop.
3. Send it to the contact personally, by email or WhatsApp.

**Unpublish** takes the link offline immediately (it returns "not found"). Don't
change the link after sending it; the old one stops working (the lead's page warns you).

## Step 6: Follow up

The **Dashboard** and the lead's **Analytics** section show when the prospect opened
the link, how long they stayed, whether they clicked **Book 15 minutes**, and where
they clicked on our rebuild. **Leads** sorts by interest (Hot, Warm, Cold, Not opened) with the
reason beside each badge, and the lead's page shows time per section and where each visit stopped.

- **Hot**: follow up the same day.
- **Warm**: follow up within a day, mentioning what they looked at.
- **Cold or not opened** after two days: a short nudge with the link again.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| A side is blank | That site blocks embedding, see Step 2 |
| "That slug is already used" | Another preview has that link; add something, e.g. `guymullerlaw-tx` |
| "Add a headline before publishing" | Publishing needs a headline |
| Link shows "not found" | The preview is still a draft, or the link was changed |
| Proof, offer or FAQ missing on the live link | Those entries are still marked Sample in **Library** |
| Opens stay at 0 after you open it | You're signed in, and admin visits aren't counted. Try a private window |
