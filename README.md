# Redesign Preview

A personalised before/after page sent to prospects: their current website on the
left, our proposed rebuild on the right, split by a draggable divider. One URL
per lead, tracked when opened.

```
/preview/guy-muller-law-61876e7e
```

**Making a new preview? Follow [docs/NEW-PREVIEW.md](docs/NEW-PREVIEW.md)** — the
step-by-step checklist, from screenshot to sending the link.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Vercel

## Running it

```bash
npm install
npm run dev
```

Open `http://localhost:3000` for the index of leads. The index only exists in
development — in production `/` is a 404, so nobody can browse the prospect list.

## Adding a lead

1. Pick a slug: the company name plus a random suffix. The URL is the only thing
   keeping the page private, so never use the bare company name.

   ```bash
   echo "acme-dental-$(openssl rand -hex 4)"
   ```

2. Capture their current site (see below).

3. Append an object to `data/leads.json`:

   ```json
   {
     "slug": "acme-dental-3f9a1c02",
     "contact": "Farhana Rahman",
     "company": "Acme Dental",
     "domain": "acmedental.com.bd",
     "before": { "kind": "image", "src": "/shots/acme-dental-3f9a1c02-before.png" },
     "after":  { "kind": "live",  "url": "https://acme-dental.vercel.app/" },
     "headline": "You fix smiles. <em>The website doesn't show one.</em>",
     "lede": "...",
     "findings": [{ "metric": "8.4s", "label": "Load time on 4G", "detail": "..." }],
     "turnaround": "three weeks",
     "calLink": "https://cal.com/brandsquare/15min"
   }
   ```

The page is generated at build time, so a new lead ships with the next deploy.

## Choosing `image` vs `live` for each side

| | `image` | `live` |
|---|---|---|
| How | Full-page screenshot | Site loaded in an iframe |
| Works for | Any site | Only sites that allow framing |
| Scrolling | Both sides scroll together | Fixed to the fold |

**Use `live` for our rebuild** — we control the headers, and a real working page
is more persuasive than a picture.

**Use `image` for their current site.** Most sites behind Cloudflare, Wordfence
or similar send `X-Frame-Options: SAMEORIGIN`, which silently blocks embedding
and leaves a blank pane. A screenshot also freezes the evidence: if they patch
the site or it goes down mid-pitch, the comparison still holds.

Check before assuming:

```bash
curl -sI https://theirsite.com/ | grep -i -E "x-frame-options|content-security-policy"
```

Nothing returned means framing is allowed.

### Capturing a screenshot

```bash
npm run capture -- acme-dental-3f9a1c02 https://acmedental.com.bd/
```

This opens the site in headless Chrome at 1440px wide, scrolls it so lazy images
load, and saves `public/shots/<slug>-before.png`. It uses the Chrome installed on
your machine; set `CHROME_PATH` if it can't find it. Pass a third argument to
change the width — matching widths matter more than matching heights.

Check the image before sending: cookie banners and chat widgets end up in the shot.

## Tracking opens

`components/TrackOpen.tsx` posts to `/api/track` on mount. Right now the route
logs to the console; point it at a Supabase table to make it useful. Knowing
*when* a prospect opened the link is the whole reason this beats a PDF —
follow up within the hour.

## Writing the findings

Four findings, each a real problem on their actual site. Generic points read as
a mailshot and cost you the credibility the rest of the page buys. Load time,
mobile layout, missing enquiry paths and stale content are the reliable four for
small business sites, but check each one before claiming it.
