# Making a new redesign preview

The checklist we follow every time we pitch a rebuild. One lead takes about
30 minutes once the rebuild itself is live on Vercel.

**Left side:** the lead's current website, as a screenshot.
**Right side:** our rebuild on `<name>.vercel.app`, loaded live.

Worked example used throughout:

| | |
|---|---|
| Lead's current site | https://guymullerlaw.com/ |
| Our rebuild | https://guymullerlaw.vercel.app/ |
| Preview link | `/preview/guy-muller-law-61876e7e` |

---

## What you need before starting

- [ ] Our rebuild deployed and loading at `https://<name>.vercel.app/`
- [ ] The lead's current site URL
- [ ] Contact's full name and the company name as they write it
- [ ] Their booking link (default `https://cal.com/brandsquare/15min`)
- [ ] The repo cloned and `npm install` run once

```bash
gh repo clone thekhaledfarhad/redesign-preview
cd redesign-preview
npm install
```

---

## Step 1 — Check our rebuild can be embedded

The right side is an iframe. If the rebuild sends `X-Frame-Options` or a
`frame-ancestors` CSP, the pane is silently blank.

```bash
curl -sI https://guymullerlaw.vercel.app/ | grep -i -E "x-frame-options|content-security-policy"
```

Nothing printed = fine. If something prints, remove that header from the rebuild
project before continuing.

## Step 2 — Make the slug

Company name plus a random suffix. The URL is the only thing keeping the page
private, so never use the bare company name.

```bash
echo "guy-muller-law-$(openssl rand -hex 4)"
```

Lowercase letters, numbers and hyphens only. Once a link has been sent, never
change its slug — the old link stops working.

## Step 3 — Screenshot their current site

```bash
npm run capture -- guy-muller-law-61876e7e https://guymullerlaw.com/
```

Saves `public/shots/<slug>-before.png` at 1440px wide. Open the file and check:

- [ ] The whole page is there, top to bottom
- [ ] No cookie banner, chat bubble or popup covering the hero
- [ ] Images have loaded (no grey boxes)

If something covers the page, take the screenshot by hand instead: open the site
in Chrome, dismiss the popup, `Cmd + Opt + I` → `Cmd + Shift + P` →
"Capture full size screenshot", and save it over the same file.

## Step 4 — Check the findings against their real site

Every finding must be true of the site in the screenshot. A wrong claim in front
of a lawyer or a dentist loses the deal. Run these against **their** URL:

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
| Load time | [PageSpeed Insights](https://pagespeed.web.dev/), mobile tab, "Speed Index" or "Largest Contentful Paint" | You have the number from today |
| Mobile | Open the site in Chrome DevTools at 390px wide | Text is tiny or the page scrolls sideways |
| Ways to enquire | The `tel:`, `sms:` and `<form` checks above | There really is no form / call / text path |
| Last update | Footer year, blog dates, copyright | The evidence is visible on the site |
| Visitors on mobile | Their analytics, if they gave access | You actually have their data — otherwise drop it |

If a standard finding doesn't hold, replace it with one that does (no SSL, no
reviews shown, no practice-area pages, broken links, slow hero video, etc.).
Always four findings.

## Step 5 — Add the lead

Append to `data/leads.json`:

```json
{
  "slug": "guy-muller-law-61876e7e",
  "contact": "Guy Muller",
  "company": "Guy Muller Law",
  "domain": "guymullerlaw.com",
  "before": { "kind": "image", "src": "/shots/guy-muller-law-61876e7e-before.png" },
  "after": { "kind": "live", "url": "https://guymullerlaw.vercel.app/" },
  "headline": "You argue cases for a living. <em>The website argues nothing.</em>",
  "lede": "Two or three sentences on why we rebuilt it and what's specific to them.",
  "findings": [
    { "metric": "8.4s", "label": "Load time on 4G", "detail": "One or two sentences, specific to their site." }
  ],
  "turnaround": "three weeks",
  "calLink": "https://cal.com/brandsquare/15min"
}
```

| Field | Notes |
|---|---|
| `domain` | Shown under the frame. No `https://`, no trailing slash. |
| `before` | Always `image` pointing at the screenshot from Step 3. |
| `after` | Always `live` pointing at our `.vercel.app` URL, with trailing slash. |
| `headline` | Wrap the second clause in `<em>` — it renders muted. Keep it under ~12 words. |
| `turnaround` | Reads inside "Finished properly it's **three weeks**". |

## Step 6 — Check it locally

```bash
npm run typecheck
npm run dev
```

Open http://localhost:3000, click the lead, and check:

- [ ] Left shows their site, right shows our rebuild, both lined up at the top
- [ ] Dragging the divider and the slider both work
- [ ] "Phone" button shows our rebuild's mobile layout
- [ ] Header says "Prepared for {contact} at {company}"
- [ ] Headline, lede and all four findings read correctly
- [ ] "Book 15 minutes" opens the right booking link

## Step 7 — Commit, push, deploy

```bash
git add data/leads.json public/shots/
git commit -m "Add preview: Guy Muller Law"
git push
```

The preview goes live with the next deploy. Then open the production link
(`https://<preview-domain>/preview/<slug>`) on your phone and desktop before
sending it.

> Deployment isn't connected yet. Once this repo is linked to a Vercel project,
> every push to `main` deploys automatically — update this step with the domain.

## Step 8 — Send it and follow up

- Send the full `/preview/<slug>` link to the contact personally — email or WhatsApp.
- Opening the page calls `/api/track`. Until that's wired to Supabase, opens show
  up only in the Vercel runtime logs: search for `[preview opened]` and the slug.
- Follow up within the hour of the first open.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Right side is blank | Our rebuild is blocking iframes — see Step 1. |
| Left side is a broken image | Screenshot filename doesn't match `before.src`, or it wasn't committed. |
| `Chrome not found` when capturing | `CHROME_PATH="/path/to/chrome" npm run capture -- …` |
| Capture times out | The site is slow or blocks headless browsers — take it by hand (Step 3). |
| `/` shows 404 in production | Expected. The lead list only exists under `npm run dev`. |
| Preview link 404s in production | Slug typo, or the deploy with the new lead hasn't finished. |
