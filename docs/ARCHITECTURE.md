# Architecture

## What it is

One Next.js app with two audiences:

| Audience | Routes | Access |
|---|---|---|
| Brandsquare admins | `/admin`, `/admin/login`, `/admin/leads`, `/admin/library`, `/admin/previews/new`, `/admin/previews/[id]`, `/admin/view/[id]`, `/admin/admins`, `/admin/activity`, `/admin/change-password` | Better Auth session |
| Prospects | `/web/[slug]` | Anyone with the link, published previews only |

`/` and `/web` redirect to `https://brandsquare.agency` (`ROOT_REDIRECT_URL`): the bare domain belongs to
the agency site, and this app only owns `/web/*` and `/admin/*`. Other paths return
404. There is no page that lists previews publicly, and every response is `noindex`.

## Request flow

```
Admin creates a preview ──► server action validates (zod) ──► embed check on both URLs
                                                          └─► Preview row (DRAFT)
Admin publishes          ──► status = PUBLISHED
Prospect opens /web/slug ──► page reads the row at request time (no redeploy)
                          └─► TrackOpen posts /api/track ──► PreviewView row
Admin dashboard          ──► previews + open counts + last opened
```

Previews are stored in the database and rendered on request, so publishing a new
lead never needs a deploy.

## Data model

`prisma/schema.prisma`

- **Preview**: one per lead. `slug` (unique, public URL), `company`, `contactName`,
  `currentUrl` (their site, left), `rebuildUrl` (our Vercel build, right),
  `beforeKind` LIVE | IMAGE with `beforeImageUrl`, embed-check results,
  `headline`, `lede`, `notes` (private, never on the page), `categoryId` (a **LeadCategory**, optional), `copy` (JSON of this lead's edits to the page's fixed text, keyed by `src/lib/page-copy.ts`; a missing key uses the default),
  `findings` (JSON array of `{ metric, label, detail, points }`: `points` is a whole number from -7 to 7, negative for a problem and positive for a strength; rows saved before points existed read as 0 and show no badge), `brand` (JSON palette and type for both sites),
  `turnaround`, `status` DRAFT | PUBLISHED, `publishedAt`, `createdBy`.
- **LeadCategory**: a group (Healthcare, Real estate...) a lead can be filed under. Added, renamed and deleted from the lead's Lead tab; deleting one leaves its leads uncategorised.
  The old `scorecard`, `scorecardNote` and `calLink` columns stay in the table but are no longer read or written.
- **PreviewView**: one row per open of a published preview (a visit): time, referer, user agent,
  device, where from (`ipAddress`, `country`, `region`, `city`, `network`), `activeMs`, `maxScrollPct`, `lastSeenAt`, anonymous `visitorId`, `lastSection` (where
  they stopped) and `sectionMs` (visible time per section).
- **PreviewEvent**: what happened during a visit, one row per interaction; see Analytics.
- **PitchLibrary**: one row (`id = "default"`), `content` JSON validated by
  `src/lib/validation/library.ts`, in five admin categories: **Findings** (the audit catalogue, each filed under a
  topic and scored; a lead copies from it with *Add from library*, and it never renders on a page), **Why the
  rebuild** (pillars), **Proof** (case studies, testimonials), **Offer** (included, process, guarantee) and
  **Questions** (FAQ). A row saved before Findings existed reads as having none. Until saved, pages use
  `src/lib/library-defaults.ts`: the 28 audit findings, draft pillars, included and process (all `sample`), and
  nothing made up for testimonials, case studies, guarantee or FAQ.
- **AuditLog** (`audit_log`): who did what in the portal, written after each successful sensitive action by
  `src/lib/audit.server.ts` (lead created, edited, published, unpublished, deleted; categories; library; password
  reset and change; sign-in and sign-out). The actor is an email snapshot with no foreign key. Never holds secrets or page
  content. Read at **Activity**. Purged after 12 months.
- **RateLimit** (`rateLimit`): fixed-window counters for the tracking limits and, through `customStorage`, Better Auth's sign-in limiter. Both fail open if the table is unavailable.
- **User / Session / Account / Verification**: Better Auth's tables.

## Auth

- Better Auth, email + password (`src/lib/auth.ts`). `disableSignUp: true`, a
  403 on `/api/auth/sign-up/email`, and a `user.create.before` hook that throws:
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
  there; they use Change password.
- `src/middleware.ts` only checks that a session cookie exists and redirects to
  the login page. **Authorization is `requireAdmin()`** (`src/lib/auth-guard.ts`),
  called at the top of every admin page and every server action.

## The preview page

`src/components/preview/preview-page.tsx` renders both `/web/[slug]` and the
admin draft view, from a plain `PreviewModel` (`src/lib/preview-model.ts`).

`compare.tsx`:

- Both sides are iframes (or the left is a screenshot). The right layer is
  clipped with `clip-path`, which also clips hit-testing, so clicks left of the
  divider reach the left site and clicks right of it reach ours.
- Only the divider handle drags. Iframes get `pointer-events: none` while dragging.
- Live sites never scale **up** (that blurs): desktop renders at 1440px, 1:1 when
  the frame is wide enough and scaled down otherwise; phone renders at 430px, true
  size, centred.

## The page sections

The prospect page has a fixed structure (`src/lib/sections.ts`); admins only change content.
Each section is hidden while it has nothing to show:

| Key | Section | Content from |
|---|---|---|
| `compare` | Side by side, always the 1440px desktop layout (scaled down on smaller screens). Page scrolling is locked on load, so the wheel scrolls the site under the mouse. When the rebuild is live, scrolling below stays locked until the visitor has opened the full preview and closed it again; the full preview button glows gently until then, and the glow moves to a "Scroll Below" cue under the box once it unlocks (a click below the box, or that cue, hands the page scrolling over for the visit). Without a live rebuild there is no lock. Until the visitor pulls it, the divider keeps swinging left and right (paused while hovering the sites, off with reduced motion). "Full preview of the rebuild" opens the rebuild alone, like a Figma prototype, and takes the whole screen (browser full screen, so no tabs or address bar; Esc leaves it and returns to the page; where full screen is unavailable it fills the window). Its only control is a small, faint round glass close cross, always at the right on the 45 degree line from the top-right corner (equal distance from the top and right edges), with a very light dark patch behind it. It shows when the mouse goes to either the top-left or the top-right corner (never in the middle of the top edge; always shown on touch; Esc also closes). It sits well below the edge so it stays clear of the macOS menu bar that slides down in full screen | Lead |
| `hero` | Intro, with the first three findings | Lead |
| `findings` | The scored audit: a two-column block with the running totals (against, for, net) on the left and every finding as a list that scrolls on its own, one after another, on the right (`audit-feed.tsx`). Each row has its number, label, measured figure and detail, with the points large at the top right and a Problem or Strength pill. It moves only while on screen, pauses on hover or focus and with the Pause button (for touch), and with reduced motion becomes an ordinary scrollable box | Lead |
| `rebuild` | Why the rebuild: pillars, then brand palette and type | Library + lead |
| `proof` | Case studies and testimonials | Library |
| `offer` | Included, process, guarantee | Library + lead turnaround |
| `faq` | Questions | Library |
| `cta` | Book a call, plus a sticky bar on phones | Lead |

Library entries with `sample: true` are filler: `visibleLibrary()` keeps them in the admin draft
view (tagged SAMPLE) and drops them from public pages. The side-by-side box is the first thing on
the page (no header or heading above it), and there is no text below the final call to action. The page keeps its own layout and is drawn with the Evacor design system in the Brand theme
(see `CLAUDE.md`, Styling).

## Embed check

`src/lib/embed-check.ts` decides from response headers whether a site can be
framed from `NEXT_PUBLIC_APP_URL`: CSP `frame-ancestors` first, then
`X-Frame-Options`. It runs on create, when either URL changes, and on "Re-check".
The result is shown on the edit page; it doesn't block saving.

## Analytics

Every open of a published preview by someone who isn't a signed-in admin is a
**visit** (`PreviewView`). The page (`src/components/preview/tracker.tsx`) gets the
visit id from `POST /api/track` and then reports:

| What | How | Stored as |
|---|---|---|
| Time on page, scroll depth | `POST /api/track/ping` every 15s while visible and on leaving (sendBeacon) | `activeMs`, `maxScrollPct` on the visit |
| "Book 15 minutes" clicks | click handler on the CTA | `PreviewEvent` CTA_CLICK |
| Clicking into either site | focus moving into that iframe | SITE_INTERACTION with side BEFORE/AFTER |
| Divider | settled divider position | DIVIDER_MOVE (VIEWPORT_SWITCH is no longer sent: the side-by-side is desktop only) |
| Time per section, where they stopped | the `[data-section]` block with most pixels on screen, sampled each second while visible, sent with pings | `sectionMs`, `lastSection` on the visit; SECTION_VIEW the first time each section appears |
| FAQ | opening a question | FAQ_OPEN with the question |
| Full preview | opening the full preview of the rebuild | FULL_PREVIEW_OPEN |
| Where from | `POST /api/track` reads the IP and Vercel's `x-vercel-ip-*` headers when the visit opens (`src/lib/visitor-geo.ts`). Private and loopback IPs are dropped. With `IPINFO_TOKEN` set, the network operator is looked up after the response (`src/lib/ip-network.server.ts`) | `ipAddress`, `country`, `region`, `city`, `network` on the visit |
| Returning visitors | an anonymous id in the visitor's localStorage, sent when the visit opens | `visitorId` on the visit |
| Exact clicks on **our** rebuild | `public/embed/track.js` on the rebuild posts each click to the preview page, which accepts it only from the rebuild's origin and frame | SITE_CLICK with position, page size, path, element label and link |

Browsers don't let a page see inside another origin's iframe, so clicks on the
**lead's own site** can't be located, only that they clicked into it. The snippet
never reads typed values. Events are validated with zod (`src/lib/analytics.ts`),
capped at 2000 per visit, and only accepted for 24 hours after the visit opened.

### Micro-interactions

The small things a visitor does, to show what they care about and what is holding them back.
`PreviewTracker` queues events and sends them together every 2.5s (and when the visitor leaves or the
tab hides) to `POST /api/track/events`, each with how long ago it happened, so the timeline keeps its
real order. Booking clicks and calendar starts leave at once. The older `POST /api/track/event` still
works for a single event.

| Event | What it records | Where it comes from |
|---|---|---|
| SESSION_CONTEXT | Window and screen size, pixel ratio, touch, language, time zone, dark mode, reduced motion | Once per visit |
| TAB_AWAY | Left the tab and came back, and for how long (2s or more) | Page visibility |
| IDLE | A pause of 30s or more with the page open (not counted over the side-by-side or full preview, which are frames the page can't hear) | Mouse, key, touch and scroll activity |
| EXIT_INTENT | Mouse left through the top of the window, with the section they were in | Desktop only |
| SCROLL_DEPTH | First time past 25, 50, 75 and 100% | Page scroll |
| SCROLL_BACK | Scrolled back up 600px or more from the deepest point: re-reading | Page scroll |
| SECTION_REVISIT | Came back to a section they had left and stayed 2s | Section sampling |
| LINK_CLICK | A link or button on the page: label, link, kind (internal, external, mailto, tel, button), section | Delegated click listener; elements marked `data-track-skip` report themselves |
| RAGE_CLICK | Three or more mouse clicks within a second and 48px, on the page or on our rebuild | Click listener (keyboard clicks are ignored) |
| COMPARE_HOVER | Mouse resting on their site or on ours for 1.5s or more | Pointer enter and leave on each side's layer |
| FULL_PREVIEW_CLOSE | How long the full preview was open | Close handler |
| ITEM_DWELL | Reading (at least half on screen for 2s) or hovering (1s) one card, row or step, by `group` and `label` | Elements marked `data-item="group\|label"` |
| TEXT_SELECT, TEXT_COPY | The first 120 characters of text they selected or copied, on the page or on our rebuild. Never from an input | Selection and copy events |
| SHORTCUT | Find in page, save, bookmark or print | Ctrl or Cmd key shortcuts and `beforeprint` |
| FAQ_CLOSE | How long a FAQ answer was open (FAQ_OPEN is the start) | FAQ toggle |
| BOOKING_START | Clicked into the booking calendar | Focus moving into Cal's frame |
| REBUILD_SCROLL | How far down each page of our rebuild, in steps of 10% | `track.js` |
| REBUILD_PAGE | Which page of our rebuild they are on, including single-page navigation | `track.js` |
| REBUILD_HOVER | A link or button on our rebuild held for 0.8s without a click | `track.js` |
| REBUILD_FORM | A form field they started on (its label, never its value; password fields are ignored) and form submits | `track.js` |

`CTA_CLICK` now says which copy of the button it was (`intro`, `final`, `sticky`, `booking`) and
`DIVIDER_MOVE` whether it was a drag or the slider.

To make a new card readable in the dashboard, put `data-item="group|Label"` on it in `preview-page.tsx`
(add the group's label to `itemGroupLabel` and, if it belongs to a topic, to `TOPICS` in `analytics.ts`).

On a lead's page, **How to sell them** ranks six topics by the time spent in the matching sections
(the numbers, the rebuild itself, proof, what they get, questions, booking) plus full preview time,
names the top one, and gives an angle with its evidence. It says nothing under 15s in total. Beside it:
what they read, the questions they opened, text they copied, behaviour counts, what they did on our
rebuild, and **One visit, step by step**, a timeline of every recorded interaction for a chosen visit
(`?visit=<id>`). Starting to pick a time makes a lead hot; copying, searching, saving or printing makes it warm.

Typed values are never recorded: not on our page (there are no inputs), not in the Cal frame (another
origin), and not on the rebuild (`track.js` reports field labels only).

**Interest** (`heatOf` in `src/lib/analytics.ts`, all time per lead): **hot** = clicked Book,
or came back with 2+ minutes in total, or 3+ minutes on the page; **warm** = opened the full
preview, clicked into a site, 45s+, or scrolled 60%+; **cold** = opened and left. The reason is shown next to the badge,
and Leads and the dashboard sort hottest first.

`/admin` is the dashboard (7/30 days/all time); each lead's page has its own
analytics with a click map (desktop clicks drawn over the rebuild at 1440px).
The embed check also records whether the rebuild's HTML includes the snippet.

## Reliability and operations

- `GET /api/health` pings the database. `src/instrumentation.ts` logs every unhandled error as one JSON line;
  `error.tsx`, `global-error.tsx`, `not-found.tsx` and the portal's `loading.tsx` give every screen an error, empty
  and loading state.
- `GET /api/cron/retention` (Bearer `CRON_SECRET`, daily via `vercel.json`) anonymises and deletes old visitor data.
- The embed check goes through `src/lib/safe-fetch.ts`, which refuses private, loopback and link-local addresses on
  every redirect hop.
- Everything an operator needs, including environment variables, retention, rate limits and rollback, is in
  [OPERATIONS.md](OPERATIONS.md).

## Security notes

- Headlines allow `<em>` only: everything is escaped, then bare `<em>`/`</em>` are
  restored (`src/lib/headline.ts`).
- URLs must be `http(s)`, validated server-side with the same zod schema the form uses.
- `/admin/*` sends `X-Frame-Options: DENY`.
- Opens by a signed-in admin aren't counted.
- Rate limits on sign-in and tracking (`src/lib/rate-limit.server.ts`, Better Auth's `rateLimit`), baseline response headers in
  `next.config.ts`, runtime validation of every server action's arguments (`src/lib/validation/action-input.ts`), and
  tests that pin the auth guards, the list of API routes, row-level security and the absence of secrets in tracked files.
- Row-level security is enabled on every table with no policies. On Supabase this
  closes the Data API (anon/authenticated keys) to all tables; Prisma connects as the
  table owner, which RLS doesn't restrict. New tables need `ENABLE ROW LEVEL SECURITY`
  in their migration.

## Decisions

| Decision | Why |
|---|---|
| Database rows instead of `leads.json` + per-lead Vercel projects | Publishing without a deploy; the earlier approach hit Vercel permission blocks and needed a project per lead |
| Slug defaults to the lead's name (`guymullerlaw`), editable | Readable links. Trade-off: guessable. Mitigated by drafts being unreachable, no public index, and `noindex` |
| Tailwind 4 + the vendored Evacor design system for the portal and the preview page | One visual language across the portal, the pitch page and the other Brandsquare apps; the pitch page keeps its own layout |
| Hand-rolled unit runner plus Playwright | Unit tests (`scripts/tests`) stay in the convention of erp.bsq.ltd and chat.bsq.ltd; browser flows, accessibility and layout run in Playwright (`e2e/`) |

## Production

- **Domain**: `trybsq.com` (DNS at Cloudflare, domain registered at Spaceship; the apex is attached to the Vercel
  project as a production domain and `www.trybsq.com` redirects to it with a 308, so `www` needs a DNS record
  pointing at Vercel). Previews at `trybsq.com/web/<slug>`, portal at `trybsq.com/admin`, bare `trybsq.com`
  redirects to `brandsquare.agency`. It replaced `bsq.agency`, which no longer serves this app.
- **Hosting**: Vercel project `starend` in the Revenue Department team (`revenuedepartment`). Production env:
  `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL` = `https://trybsq.com`.
- **Database**: Supabase project "Sales Funnel" (cjairrkqluzvquyledqo, ap-northeast-1).

## Open decisions

- **Vercel plan**: the old bsqagency team was on the Hobby plan (non-commercial use only). Check the plan of
  the Revenue Department team.

## Roadmap

1. **Done (phase 1):** login, dashboard, create/edit/publish, public page, open tracking, embed check.
2. Screenshot fallback: capture and store a screenshot automatically when a lead's site blocks embedding.
3. First-open alerts (email or Slack).
4. Suggested findings from automated checks (Lighthouse, forms, tap targets), always reviewed by an admin before publishing.
