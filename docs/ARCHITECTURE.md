# Architecture

## What it is

One Next.js app with two audiences:

| Audience | Routes | Access |
|---|---|---|
| Brandsquare admins | `/admin`, `/admin/login`, `/admin/previews/new`, `/admin/previews/[id]` (`?tab=engagement`), `/admin/view/[id]`, `/admin/library`, `/admin/admins`, `/admin/change-password` | Better Auth session |
| Prospects | `/web/[slug]` | Anyone with the link, published previews only |

`/` and `/web` redirect to `https://brandsquare.agency` (`ROOT_REDIRECT_URL`): the bare domain belongs to
the agency site, and this app only owns `/web/*` and `/admin/*`. Other paths return
404. There is no page that lists previews publicly, and every response is `noindex`.

## Request flow

```
Admin creates a preview ──► server action validates (zod) ──► embed check on both URLs
                                                          └─► Preview row (DRAFT)
Admin publishes          ──► status = PUBLISHED
Prospect opens /web/slug ──► page reads the row + the pitch library at request time
                          └─► <Tracker> posts /api/track start ──► PreviewVisit row
                              then a beat every 10s and on hide ──► totals + PreviewEvent rows
Admin dashboard          ──► previews sorted by interest (hot/warm/cold), visits, time, last seen
```

Previews are stored in the database and rendered on request, so publishing a new
lead never needs a deploy.

## Data model

`prisma/schema.prisma`

- **Preview** — one per lead. `slug` (unique, public URL), `company`, `contactName`,
  `currentUrl` (their site, left), `rebuildUrl` (our Vercel build, right),
  `beforeKind` LIVE | IMAGE with `beforeImageUrl`, embed-check results,
  `headline`, `lede`, `scorecard` (JSON `{ label, theirs, ours, better }[]`) with
  `scorecardNote`, `findings` (JSON `{ metric, label, detail }[]`), `brand` (JSON
  `{ theirColors, ourColors, theirFont, ourFont, note }`), `turnaround`, `calLink`,
  `status` DRAFT | PUBLISHED, `publishedAt`, `createdBy`.
- **PreviewVisit** — one page load of a published preview (a reload in the same tab within
  30 minutes continues it): anonymous `visitorId` from localStorage, `startedAt`,
  `lastSeenAt`, `activeMs`, `maxScroll`, `lastSection` (where they stopped), `sectionMs`
  (active ms per section), `device`, `referer` (`document.referrer`), user agent.
- **PreviewEvent** — what happened during a visit: `section_view`, `click`, `cta`,
  `compare_drag`, `compare_view`, `site_interact`, `faq_open`, with section and label.
- **PitchLibrary** — one row (`id = "default"`), `content` JSON validated by
  `src/lib/validation/library.ts`: pillars, case studies, testimonials, included, process,
  guarantee, FAQ. Until saved, pages use the sample entries in `src/lib/library-defaults.ts`.
- **PreviewView** — legacy one-row-per-open table. Its rows were copied into
  `preview_visits` by the migration that added visits; nothing writes to it now.
- **User / Session / Account / Verification** — Better Auth's tables.

## Auth

- Better Auth, email + password (`src/lib/auth.ts`). `disableSignUp: true`, a
  403 on `/api/auth/sign-up/email`, and a `user.create.before` hook that throws —
  three layers so no account can be created through the app.
- Admins are created with `pnpm admin:create`, which writes the user and a hashed
  credential directly. **Every user is an admin**; there are no roles.
- The password it issues is temporary: it sets `User.mustChangePassword`, and
  `requireAdmin()` redirects to `/admin/change-password` until the admin picks
  their own. That page and its action use `requireSession()` instead. Changing the
  password revokes every other session and clears the flag.
- Any admin can reset another admin's password from **Admins** (`/admin/admins`).
  The action hashes a new temporary password with Better Auth's hasher, sets the
  flag and deletes that admin's sessions in one transaction, and returns the
  password once for the UI to show; it's never logged. Admins can't reset their own
  there — they use Change password.
- `src/middleware.ts` only checks that a session cookie exists and redirects to
  the login page. **Authorization is `requireAdmin()`** (`src/lib/auth-guard.ts`),
  called at the top of every admin page and every server action.

## The preview page

`src/components/preview/preview-page.tsx` renders both `/web/[slug]` and the
admin draft view, from a plain `PreviewModel` (`src/lib/preview-model.ts`). The structure
is fixed; admins only change content. Sections, in order (`src/lib/sections.ts`), each
hidden while it has nothing to show:

| Key | Section | Content from |
|---|---|---|
| `hero` | Intro, with the three biggest scorecard wins | Preview |
| `compare` | Side by side | Preview |
| `scorecard` | Their site vs the rebuild, with bars and change | Preview |
| `findings` | Where the current site loses people | Preview |
| `rebuild` | Why the rebuild: pillars, then brand palette and type | Library + Preview |
| `proof` | Case studies and testimonials | Library |
| `offer` | Included, process, guarantee | Library + Preview turnaround |
| `faq` | Questions | Library |
| `cta` | Book a call (plus a sticky bar on phones) | Preview |

Library entries with `sample: true` are filler: `visibleLibrary()` keeps them in the admin
draft view (tagged SAMPLE) and drops them from public pages.

`compare.tsx`:

- Both sides are iframes (or the left is a screenshot). The right layer is
  clipped with `clip-path`, which also clips hit-testing, so clicks left of the
  divider reach the left site and clicks right of it reach ours.
- Only the divider handle drags. Iframes get `pointer-events: none` while dragging.
- Live sites never scale **up** (that blurs): desktop renders at 1440px, 1:1 when
  the frame is wide enough and scaled down otherwise; phone renders at 430px, true
  size, centred.

## Engagement tracking

`src/components/preview/tracker.tsx`, mounted only on `/web/[slug]`:

- **Active time** ticks each second while the tab is visible and focused and the visitor
  scrolled, moved or typed in the last 60s — or focused one of the live-site iframes in the
  last 5 minutes (activity inside a cross-origin iframe is invisible, so focus stands in).
- **Section** is the `[data-section]` block with the most pixels on screen; active time is
  credited to it, its first appearance logs `section_view`, and the last one reported is
  where the visitor stopped.
- **Clicks** on links and buttons are logged with their `data-track` name and section;
  `data-cta` marks booking links and sends immediately. Components report other events with
  `track()` (`src/components/preview/track.ts`).
- **Beats** carry cumulative totals, so a lost or repeated beat is harmless. The route caps
  active time at the visit's real age and only writes totals that don't go backwards. The
  last beat goes out with `sendBeacon` on page hide.
- Signed-in admins get no visit. No IP address is stored.

Interest (`heatOf`, `src/lib/engagement.ts`): **hot** = clicked a booking link, or came back
with 2+ minutes in total, or 3+ minutes in one go; **warm** = clicked into a live site, 45s+,
or scrolled 60%+; **cold** = opened and left. The reason is shown next to the badge.

## Embed check

`src/lib/embed-check.ts` decides from response headers whether a site can be
framed from `NEXT_PUBLIC_APP_URL`: CSP `frame-ancestors` first, then
`X-Frame-Options`. It runs on create, when either URL changes, and on "Re-check".
The result is shown on the edit page; it doesn't block saving.

## Security notes

- Headlines allow `<em>` only: everything is escaped, then bare `<em>`/`</em>` are
  restored (`src/lib/headline.ts`).
- URLs must be `http(s)`, validated server-side with the same zod schema the form uses.
- `/admin/*` sends `X-Frame-Options: DENY`.
- Opens by a signed-in admin aren't counted.
- Row-level security is enabled on every table with no policies. On Supabase this
  closes the Data API (anon/authenticated keys) to all tables; Prisma connects as the
  table owner, which RLS doesn't restrict. New tables need `ENABLE ROW LEVEL SECURITY`
  in their migration.

## Decisions

| Decision | Why |
|---|---|
| Database rows instead of `leads.json` + per-lead Vercel projects | Publishing without a deploy; the earlier approach hit Vercel permission blocks and needed a project per lead |
| Slug defaults to the lead's name (`guymullerlaw`), editable | Readable links. Trade-off: guessable. Mitigated by drafts being unreachable, no public index, and `noindex` |
| Tailwind 3 + Evacor tokens for the portal, `bsq-*` tokens for the preview page | Portal matches the other internal apps; the pitch page uses the public Brandsquare look from careers.bsq.agency |
| Fixed page structure, content-only editing | A proven order is faster to fill and harder to break than a per-lead page builder |
| Shared library as one JSON row | Edited as one form, read in one query; it is agency-wide, not per lead |
| Sample flag on library entries instead of empty sections | The page can be designed and reviewed with filler without any of it reaching a prospect |
| Own visit tracking instead of an analytics product | Per-lead timelines tied to the preview row, no third-party script or cookie banner on the pitch page |
| No test framework | Same convention as erp.bsq.ltd and chat.bsq.ltd |

## Production

- **Domain** — `bsq.agency` (Cloudflare DNS: A `76.76.21.21`, DNS only, plus a
  `_vercel` TXT verification record). Previews at `bsq.agency/web/<slug>`, portal at
  `bsq.agency/admin`, bare `bsq.agency` redirects to `brandsquare.agency`. The domain
  itself stays in the Brandsquare Systems Vercel team, whose projects use its subdomains.
- **Hosting** — Vercel project `redesign-preview` in the bsqagency team.
- **Database** — Supabase project "Sales Funnel" (cjairrkqluzvquyledqo, ap-northeast-1).

## Open decisions

- **Vercel plan** — bsqagency is on the Hobby plan, which Vercel limits to
  non-commercial use, and it blocks deploys from commit authors outside the team.

## Roadmap

1. **Done (phase 1):** login, dashboard, create/edit/publish, public page, open tracking, embed check.
   **Done (phase 1.5):** sales-funnel page (scorecard, brand, pillars, proof, offer, FAQ), pitch library, engagement tracking and interest levels.
2. Screenshot fallback: capture and store a screenshot automatically when a lead's site blocks embedding.
3. First-open and hot-lead alerts (email or Slack).
4. Suggested findings and scorecard rows from automated checks (PageSpeed Insights API on both sites, forms, tap targets) — always reviewed by an admin before publishing.
