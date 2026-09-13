# Making a new redesign preview

The checklist we follow every time we pitch a rebuild. One lead takes about
30 minutes once the rebuild itself is live on Vercel.

**Left side:** the lead's current website, loaded live (a screenshot only if
their site blocks embedding).
**Right side:** our rebuild on `<name>.vercel.app`, loaded live.

Both sides are fully interactive — the prospect can scroll, click and type on
each. Only the divider handle drags.

Worked example used throughout:

| | |
|---|---|
| Lead's current site | https://guymullerlaw.com/ |
| Our rebuild | https://guymullerlaw.vercel.app/ |
| Preview slug | `guy-muller-law-61876e7e` |
| Link we send | https://guymullerlaw-beforeafter.vercel.app |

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

## Step 1 — Check both sites can be embedded

Each live side is an iframe. A site that sends `X-Frame-Options` or a
`frame-ancestors` CSP shows up as a blank pane.

```bash
for u in https://guymullerlaw.com/ https://guymullerlaw.vercel.app/; do
  echo "== $u"; curl -sIL "$u" | grep -i -E "x-frame-options|content-security-policy"
done
```

Nothing printed under a URL = it can be embedded.

- **Our rebuild blocks it** → remove that header from the rebuild project. The
  right side must be live.
- **Their site blocks it** → use a screenshot for the left side (Step 3).

## Step 2 — Make the slug and pick the domain

Slug: company name plus a random suffix. Never use the bare company name.

```bash
echo "guy-muller-law-$(openssl rand -hex 4)"
```

Domain: `<lead>-beforeafter.vercel.app`. One word before `.vercel.app` only —
`guymullerlaw.beforeafter.vercel.app` is not possible. Check it's free:

```bash
curl -sI https://guymullerlaw-beforeafter.vercel.app/ | grep -i x-vercel-error
```

`DEPLOYMENT_NOT_FOUND` = free. Anything else = taken, pick another name.

Lowercase letters, numbers and hyphens only. Once a link has been sent, never
change its slug or domain — the old link stops working.

## Step 3 — Screenshot their site (only if it blocks embedding)

Skip this if Step 1 showed their site can be embedded.

```bash
npm run capture -- guy-muller-law-61876e7e https://guymullerlaw.com/
```

Saves `public/shots/<slug>-before.png` at 1440px wide. Open the file and check:

- [ ] The whole page is there, top to bottom
- [ ] No cookie banner, chat bubble or popup covering the hero
- [ ] Images have loaded (no grey boxes)

If something covers the page, take it by hand: open the site in Chrome, dismiss
the popup, `Cmd + Opt + I` → `Cmd + Shift + P` → "Capture full size screenshot",
and save it over the same file.

## Step 4 — Check the findings against their real site

Every finding must be true of their site today. A wrong claim in front of a
lawyer or a dentist loses the deal. Run these against **their** URL:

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
  "host": "guymullerlaw-beforeafter.vercel.app",
  "contact": "Guy Muller",
  "company": "Guy Muller Law",
  "domain": "guymullerlaw.com",
  "before": { "kind": "live", "url": "https://guymullerlaw.com/" },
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
| `host` | The domain from Step 2, no `https://`. Opening that domain shows this preview directly. Must match exactly. |
| `domain` | Shown under the frame. No `https://`, no trailing slash. |
| `before` | `live` with their URL. Only if Step 1 said it's blocked: `{ "kind": "image", "src": "/shots/<slug>-before.png" }`. |
| `after` | Always `live` pointing at our `.vercel.app` URL, with trailing slash. |
| `headline` | Wrap the second clause in `<em>` — it renders muted. Keep it under ~12 words. |
| `turnaround` | Reads inside "Finished properly it's **three weeks**". |

## Step 6 — Check it locally

```bash
npm run typecheck
npm run dev
```

Open http://localhost:3000, click the lead, and check:

- [ ] Left shows their site, right shows our rebuild
- [ ] Both sides scroll and respond to clicks; dragging the handle and the slider move the divider
- [ ] Text is sharp on both sides, in Desktop and in Phone view
- [ ] Header says "Prepared for {contact} at {company}"
- [ ] Headline, lede and all four findings read correctly
- [ ] "Book 15 minutes" opens the right booking link

Then commit:

```bash
git add data/leads.json public/shots/
git commit -m "Add preview: Guy Muller Law"
git push
```

## Step 7 — Deploy to Vercel (bsqagency)

**Always deploy to the Brandsquare Agency scope: https://vercel.com/bsqagency.**
Never to Brandsquare Systems or Brandsquare Limited.

Each lead gets its own Vercel project named after its domain, so the project's
default URL *is* the link we send:

| Lead | Vercel project | Link |
|---|---|---|
| Guy Muller Law | `guymullerlaw-beforeafter` | https://guymullerlaw-beforeafter.vercel.app |

Every project deploys the same repo; the `host` field decides which preview
shows at each domain's root. Existing leads don't need redeploying when you add
a new one.

**From the terminal** — log in to the Vercel account that owns bsqagency first
(`vercel teams ls` must list `bsqagency`):

```bash
vercel login
vercel link --yes --project guymullerlaw-beforeafter --scope bsqagency
vercel deploy --prod --scope bsqagency
rm -rf .vercel   # so the next lead doesn't deploy into this project
```

**Or ask Claude** — "deploy `<lead>` to bsqagency as `<lead>-beforeafter`". It
uses the Vercel connector, which is signed in to bsqagency.

After it's live, check:

```bash
curl -sI https://guymullerlaw-beforeafter.vercel.app/ | grep -i -E "^HTTP|x-matched-path"
```

You want `HTTP/2 200` and `x-matched-path: /preview/<slug>`. Then open the link
on your phone and desktop before sending.

## Step 8 — Send it and follow up

- Send the domain link (`https://<lead>-beforeafter.vercel.app`) to the contact
  personally — email or WhatsApp.
- Opening the page calls `/api/track`. Until that's wired to Supabase, opens show
  up only in the project's Vercel runtime logs: search for `[preview opened]`.
- Follow up within the hour of the first open.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| A side is blank | That site blocks iframes — see Step 1. For their site, switch to a screenshot. |
| Left side is a broken image | Screenshot filename doesn't match `before.src`, or it wasn't committed. |
| Domain shows 404 at `/` | `host` in `leads.json` doesn't exactly match the domain, or the deploy with the new lead hasn't finished. |
| `vercel` says scope `bsqagency` doesn't exist | You're logged in to the wrong Vercel account — `vercel logout`, then `vercel login` with the bsqagency one. |
| Asked to sign in to Vercel when opening the link | You opened a deployment URL (`…-bsqagency.vercel.app`) instead of the `<lead>-beforeafter.vercel.app` domain. |
| `Chrome not found` when capturing | `CHROME_PATH="/path/to/chrome" npm run capture -- …` |
| Capture times out | The site is slow or blocks headless browsers — take it by hand (Step 3). |
| `/` shows 404 on a deployment URL | Expected. The lead list only exists under `npm run dev`. |
