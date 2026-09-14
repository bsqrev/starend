# Architecture

## What it is

One Next.js app with two audiences:

| Audience | Routes | Access |
|---|---|---|
| Brandsquare admins | `/admin`, `/admin/login`, `/admin/previews/new`, `/admin/previews/[id]`, `/admin/view/[id]`, `/admin/admins`, `/admin/change-password` | Better Auth session |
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
  `headline`, `lede`, `findings` (JSON array of `{ metric, label, detail }`),
  `turnaround`, `calLink`, `status` DRAFT | PUBLISHED, `publishedAt`, `createdBy`.
- **PreviewView**: one row per open of a published preview: time, referer, user agent.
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
| Divider and Desktop/Phone | settled divider position, mode switches | DIVIDER_MOVE, VIEWPORT_SWITCH |
| Exact clicks on **our** rebuild | `public/embed/track.js` on the rebuild posts each click to the preview page, which accepts it only from the rebuild's origin and frame | SITE_CLICK with position, page size, path, element label and link |

Browsers don't let a page see inside another origin's iframe, so clicks on the
**lead's own site** can't be located, only that they clicked into it. The snippet
never reads typed values. Events are validated with zod (`src/lib/analytics.ts`),
capped at 500 per visit, and only accepted for 24 hours after the visit opened.

`/admin` is the dashboard (7/30 days/all time); each lead's page has its own
analytics with a click map (desktop clicks drawn over the rebuild at 1440px).
The embed check also records whether the rebuild's HTML includes the snippet.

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
| Tailwind 3 + Evacor tokens for the portal, separate `paper/ink` palette for the preview page | Portal matches the other internal apps; the pitch page keeps its own design |
| No test framework | Same convention as erp.bsq.ltd and chat.bsq.ltd |

## Production

- **Domain**: `bsq.agency` (Cloudflare DNS: A `76.76.21.21`, DNS only, plus a
  `_vercel` TXT verification record). Previews at `bsq.agency/web/<slug>`, portal at
  `bsq.agency/admin`, bare `bsq.agency` redirects to `brandsquare.agency`. The domain
  itself stays in the Brandsquare Systems Vercel team, whose projects use its subdomains.
- **Hosting**: Vercel project `redesign-preview` in the bsqagency team.
- **Database**: Supabase project "Sales Funnel" (cjairrkqluzvquyledqo, ap-northeast-1).

## Open decisions

- **Vercel plan**: bsqagency is on the Hobby plan, which Vercel limits to
  non-commercial use, and it blocks deploys from commit authors outside the team.

## Roadmap

1. **Done (phase 1):** login, dashboard, create/edit/publish, public page, open tracking, embed check.
2. Screenshot fallback: capture and store a screenshot automatically when a lead's site blocks embedding.
3. First-open alerts (email or Slack).
4. Suggested findings from automated checks (Lighthouse, forms, tap targets), always reviewed by an admin before publishing.
