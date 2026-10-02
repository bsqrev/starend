# Audit log

Every change and every decision, newest last. Format: date, id, what and why.

## 2026-10-02 setup

- Decision: pnpm is not installed on this machine and `corepack enable` needs root, so pnpm 10.33 was enabled into `~/.local/bin`. Nothing in the repo changed for this.
- Decision: no Postgres on the machine and no Homebrew or Docker. A real Postgres 18 runs through the `embedded-postgres` npm package from `~/.local/starend-pg` (outside the repo), on localhost:5432, database `redesign_preview`. Satisfies the rule "only the local Postgres, never a hosted database".
- `.env` created locally (gitignored) with a generated `BETTER_AUTH_SECRET` and local-only e2e admin credentials. No real keys. `IPINFO_TOKEN` left unset: the network lookup is simply off.
- Baseline before any change: `pnpm typecheck`, `lint` (2 warnings in vendored code, 1 in app code), `test` (83 passed) and `build` all green; all 9 migrations apply to an empty database.
- Added Playwright (`@playwright/test`, `@axe-core/playwright`), `playwright.config.ts` (desktop 1440 and Pixel 7 projects, own dev server on port 3100) and `e2e/global-setup.ts`, which refuses to run unless `DATABASE_URL` is local.
- Decision: the e2e suite lives in `e2e/` beside the unit tests in `scripts/tests/`. The existing hand-rolled unit runner stays; it matches the other Brandsquare apps.
- Decision: no pushes and no deploys at any point (task rule). CLAUDE.md allows pushing to `main` when asked to ship; this run was not asked to ship, so everything stays local.

## 2026-10-02 F-12

- Cause: the design system's `--t-meta` (#7e7e7e) on the form save bar's raised surface measures 4.41:1 (AA needs 4.5:1). Fix: the save bar status text uses `--t-muted` (#919191) instead. The vendored token is untouched.
- Upstream recommendation for `bsqagency/evacor-design-system`: lighten `--t-meta` in the dark and brand themes by a few percent so it passes on `--raised` too.
- Test: `e2e/a11y.spec.ts` (axe WCAG 2 A/AA on login and every admin page, desktop and mobile). Failed before, passes now.
- Reviewer pass: one-line class change, no behaviour change; text still reads clearly in the screenshot.

## 2026-10-02 F-01

- Added `GET /api/health` (`src/app/api/health/route.ts`): `SELECT 1` with a 5s timeout, 200 `{ok,db}` or 503, `no-store`, no internals in the body. Not behind the admin middleware (matcher is /admin only). Test: `e2e/health.spec.ts`.
- Reviewer pass: endpoint is unauthenticated by design, returns no version or error text; the error is logged server side only.

## 2026-10-02 F-02

- Added `error.tsx` (root and portal, shared `ErrorState`), `global-error.tsx`, `not-found.tsx` (root and portal) built from the design system's `SuiteEmpty`. The error text is never shown, only Next's digest, which matches the server log line.
- Verified the boundary once by hand with a temporary throw in the library page: shell and nav stayed, "Something went wrong" and Try again showed, the message did not leak. The temporary throw was removed. Tests for the not-found pages are in `e2e/errors.spec.ts`.
- Decision: the admin not-found test does not assert the HTTP status, because the portal streams behind `loading.tsx` and Next has already sent 200. The public `/web/<slug>` 404 is asserted and is a real 404.
- Reviewer pass: copy has no em dashes; no literal colours; the public 404 reveals nothing about which slugs exist.

## 2026-10-02 F-16

- Added `src/app/admin/(portal)/loading.tsx` with the design system's `Skeleton`, announced as a status region. Shipped with F-02.

## 2026-10-02 F-07

- Added `src/lib/log.ts` (one JSON line per event, secrets redacted by key name, errors flattened, circular and huge values tamed) with 4 unit tests (`scripts/tests/log.test.ts`), written first and failing for the missing module.
- Added `src/instrumentation.ts` `onRequestError`: every unhandled render, route or server-action error logs method, path (no query string), route, type and the digest shown on the error screen. No headers, cookies or bodies. Verified live with a temporary throw; the log line carried the digest.
- Health and Prisma pool errors now use the logger. Decision: no third-party error tracker (Sentry etc.) because that needs an account and a DSN; listed in the final report as an optional add-on, and Vercel log drains read these JSON lines as is.
- Reviewer pass: the redaction regex also hides keys containing "session"; acceptable over-redaction.

## 2026-10-02 F-04

- New `src/lib/safe-fetch.ts`: `guardedFetch` resolves the host and refuses private, loopback, link-local, CGNAT, multicast and reserved addresses (IPv4, IPv6 and IPv4-mapped), internal hostnames (`localhost`, `.local`, `.internal`, single-label names) and non-http schemes. Redirects are followed by hand, with the check repeated on every hop (max 5), so a public page cannot bounce the server to `169.254.169.254`. `readCapped` stops reading the snippet check after 2 MB instead of buffering a whole page.
- 10 unit tests (`scripts/tests/safe-fetch.test.ts`, written first and failing on the missing module) plus `e2e/embed-check.spec.ts` (a lead pointing at the metadata address shows "Not checked: that address is on a private network").
- Decision: saving a lead with such a URL is still allowed (admin-only input, and a Vercel rebuild is public anyway); only the server-side fetch is refused. `EMBED_CHECK_ALLOW_PRIVATE=true` lets local development check a rebuild running on localhost; it is ignored when `NODE_ENV=production`.
- Test runner (`scripts/run-tests.ts`) now awaits async tests. No test was weakened.
- Known limit: DNS can change between the check and the connection (rebinding). Only an admin can trigger the request and the body is never returned, so the residual risk is low; documented in the code.

## 2026-10-02 F-03

- New table `rateLimit` (migration `20261002124855_rate_limit`, RLS enabled in the same migration), shared by Better Auth's database-backed limiter and by our own counters (keys prefixed `app:`).
- Sign-in and change-password: 5 per minute per client address (Better Auth `rateLimit` config, storage `database` because serverless instances share no memory). Everything else Better Auth serves: 100 per minute.
- `POST /api/track` (creates a visit row): 60 per 10 minutes per client address, checked before anything else. `/api/track/ping`, `event` and `events`: 120 per minute per visit id (a real page sends about 30). Over the limit: 429 with `Retry-After`. One atomic upsert per check. If the limiter's database call fails, the request is allowed and a warning is logged (tracking must not go down with the limiter).
- Tests: `scripts/tests/rate-limit.test.ts` (5 unit tests; one of my own assertions was wrong about window alignment and was corrected, the code was right) and `e2e/rate-limit.spec.ts` (visit start throttled but not before 30 calls, other addresses unaffected, 5 wrong passwords throttled, right password from another address works). Each e2e test uses its own pretend address via `x-forwarded-for`, so runs do not share a window.
- Reviewer pass: the client address is trusted from `x-forwarded-for`; that is correct on Vercel (the platform sets it) but means anyone fronting this app with a proxy that passes the header through unchanged can be spoofed. Documented in docs/OPERATIONS.md (F-14). Office networks share one address: 60 visits per 10 minutes is far above normal use.
- Old counter rows are removed by the retention job (F-06).

## 2026-10-02 F-03 follow-up

- Regression I caused and caught: after F-03 merged, one mobile e2e sign-in failed. Browser requests carry no \`x-forwarded-for\`, Better Auth then files them all under one all-zero address, and 5 sign-ins a minute across the whole suite tripped the limit. The merge had happened because my local check script did not stop on an e2e failure; it does now. Fix: each e2e sign-in sets its own pretend client address (\`e2e/helpers.ts\`). Full suite 22 of 22 green.
- Residual risk noted for docs/OPERATIONS.md: a deployment where the host sends no client address puts every sign-in in one shared bucket (5 a minute in total). Vercel always sets the header.

## 2026-10-02 F-05

- New table `audit_log` (migration `20261002125245_audit_log`, RLS in the same migration). `src/lib/audit.ts` holds the action labels, `src/lib/audit.server.ts` writes one row after each successful action: lead created, edited, published, unpublished, deleted, embedding re-checked; category created, renamed, deleted; library saved; admin password reset; password changed; signed in (a Better Auth `session.create.after` hook, so it also covers any other path that signs someone in) and signed out. Each row has the actor's email as a snapshot (no foreign key, so it survives a deleted admin or lead), the target, a short note (a lead's name, never page content) and the client address.
- A write failure is logged as an error and never blocks or undoes the action.
- Admins read it at **Activity** (`/admin/activity`, newest 200, behind `requireAdmin()`). Replaced the one `console.info` for password resets; the temporary password is never recorded.
- Tests: `e2e/audit.spec.ts` (create, publish, delete leave three rows with the actor; sign-ins recorded; page needs a session). Activity added to the axe and layout suites.
- Found while testing on a phone: the `DataTable` scroll area was not keyboard-focusable (axe `scrollable-region-focusable`). Fixed for every table in the portal: the wrapper is a focusable, named region.
- Decision: audit rows are kept 12 months (F-06 purges older ones). Admin client addresses are stored in them; this is a security record and the retention period is documented.

## 2026-10-02 F-23

- Found by the mobile persona: Pixel 7 emulation reported a 591px layout in a 412px screen on `/admin/previews/<id>?tab=content`. Cause: the Findings panel's action slot (vendored `SuitePanel`, sized to its content) held a fixed 420px picker beside the Add finding button. Fix in app code only: the pair sits in a wrapping row capped at the viewport width (`preview-form.tsx`).
- Test: `e2e/layout.spec.ts` (no admin page and no lead tab is wider than the screen, desktop and Pixel 7). Failed before, passes after. Reviewer pass: re-ran the audit flow on mobile, where the Save changes button now clicks normally.

## 2026-10-02 F-06

- Policy (all configurable, defaults shown): visits older than 90 days lose IP, city, region, network, visitor id, user agent and referrer (country and device stay, so the dashboard's counts survive); visits and their events older than 24 months are deleted; audit trail entries older than 12 months are deleted; rate-limit counters older than 2 days, expired sessions and expired verification rows are deleted.
- `src/lib/retention.ts` (pure, 5 unit tests written first), `src/lib/retention.server.ts`, `GET /api/cron/retention` (Bearer `CRON_SECRET`, timing-safe compare, fails closed when the secret is unset) and a daily Vercel cron in `vercel.json`. A cron entry only takes effect at the next deploy, which this run does not do.
- `e2e/retention.spec.ts` seeds a recent, a 120-day and an 800-day visit plus an old counter and audit row, runs the job over HTTP and checks each outcome, then cleans up. The job is idempotent.
- Deleting a lead already cascades to its visits and events (schema `onDelete: Cascade`).
- Left open as F-24: whether prospects need a privacy notice or consent. That is a legal call about the business, not a code change. Recommendation: add a short privacy line and link under the page's footer area (what is measured, why, how long, contact for erasure), and take advice on whether B2B outreach can rely on legitimate interest in the target markets. Erasure on request is documented in docs/OPERATIONS.md (F-14).

## 2026-10-02 F-17

- `scripts/tests/guards.test.ts` reads the source: every admin page and layout, and every exported server action in every `"use server"` file, must call `requireAdmin()` or `requireSession()` (for actions, within the first lines); the list of API routes is pinned so a new route fails the test until someone reviews it here; the cron route must be fail-closed and every tracking route rate limited. Mutation check done by hand: removing the guard from `deleteCategory` made the test fail, restoring it made it pass.
- `e2e/auth.spec.ts`: signed out, 9 admin routes redirect to sign-in; wrong password shows a clear message; sign-up returns 403; first-time admin (temporary password) is held on /admin/change-password until it is changed, with a mismatch caught, then lands on the dashboard; sign out really ends the session. All on desktop and phone.
- No code change was needed: this finding was a missing regression net, not a hole.

## 2026-10-02 F-18

- `e2e/database.spec.ts` fails if any table in the `public` schema lacks row-level security. It passes today, including the new `rateLimit` and `audit_log` tables. No code change was needed.

## 2026-10-02 F-15

- Migration `hot_query_indexes`: `preview_views(openedAt)` and `preview_events(createdAt)`. The dashboard's 7 and 30 day windows and the retention job filter on time alone, and the existing composite indexes lead with `previewId`. Test: `e2e/database.spec.ts` asserts both indexes by reading `pg_indexes`; it failed before the migration.
- Also (F-22 review): the Leads list no longer loads every column of every lead (page copy, findings, brand JSON); it selects the six it shows.

## 2026-10-02 F-22

- Reviewed every Prisma call in `src/`: the dashboard, lead page and heat calculation use grouped aggregates (`groupBy`, `aggregate`, `distinct`) in a fixed number of queries per page, never a query per lead or per visit, so there is no N+1. Only finding was the Leads list over-fetching (fixed under F-15).

## 2026-10-02 F-09

- `next.config.ts` now sends on every path: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera, microphone, geolocation, payment, usb off) and HSTS (1 year, without `includeSubDomains` because other Brandsquare hosts share the apex). Existing admin `X-Frame-Options: DENY` and `frame-ancestors 'none'` and the `noindex` headers stay. Test: `e2e/headers.spec.ts` (failed first, then passed after a dev-server restart, since `next.config.ts` is read at start).
- Decision: no full Content-Security-Policy. The prospect page frames the lead's own site and ours, loads Cal.com and Next injects inline scripts, so a CSP strict enough to matter would need nonces and a per-lead `frame-src`; the risk it would cut (script injection) is already closed by escaping (`headline.ts`), zod validation and no user-controlled HTML. Listed under remaining risks.

## 2026-10-02 F-10

- New `src/lib/validation/action-input.ts` (`idSchema`, `statusSchema`) with 3 unit tests written first (module missing, then green). Every server action that takes an id or a status now validates it after `requireAdmin()` and before touching the database, and answers "That request wasn’t valid" instead of a Prisma error. Form payloads were already zod-validated. The auth guard test still passes, so the guard stays first.
- The F-09 commit rides on this branch (cut from it); both merged together after one full run.

## 2026-10-02 F-13

- `pnpm lint` is now `next lint --max-warnings 0`, so a warning fails CI. The vendored design-system folders are in `.eslintrc.json` `ignorePatterns` (read-only, their two `<img>` warnings are not ours to fix). Removed the unused `Status` import in `preview-page.tsx`. `<html>` carries `data-scroll-behavior="smooth"` to settle Next's warning about the design system's `scroll-behavior: smooth`. Lint failed on the unused import before the fix.

## 2026-10-02 F-11

- `pnpm audit` before: 19 advisories (11 high, 8 moderate); production-only: 8 (4 high). After: **0 in production dependencies, 2 high in dev tooling**: `extract-zip` via `puppeteer-core` (used only by `pnpm capture`) has no patched release anywhere. No critical advisories at any point.
- Fix: `overrides` in `pnpm-workspace.yaml` pin the transitive packages to their first patched release (postcss 8.4.31 inside Next to 8.5.x, mysql2, deepmerge-ts 7 to 8, fast-uri, ip-address, basic-ftp, brace-expansion). `brace-expansion` got exact targets (1.1.21, 5.0.12) because a bare `>=` pulled the 5.x major into minimatch 3. Each line has a note to drop it once the parent ships the fix.
- Verified after the install: unit tests, production build, `prisma generate` and the full browser suite (it runs against the same build). No test changed.
- A scheduled `pnpm audit --prod --audit-level=high` now runs in CI (F-08).

## 2026-10-02 F-19

- `scripts/tests/secrets.test.ts` scans every tracked file (not the lockfile or images) for private key blocks, Stripe, Anthropic/OpenAI, AWS, GitHub, Slack and Google keys, JWTs, database URLs with a password and a non-local host, and non-placeholder values assigned to `BETTER_AUTH_SECRET`, `CRON_SECRET` or `IPINFO_TOKEN`; it also asserts `.env.example` is the only tracked env file. It runs in `pnpm test`, so CI runs it.
- It caught something real on its first run: the Playwright config's cron secret was a non-placeholder looking value. It is a test constant, but the rule is right, so it is now `e2e-placeholder-cron-secret`. Mutation check by hand: a tracked file with a fake Stripe key failed the test.
- One-off scan of the whole git history (all branches) for the same patterns: nothing found.
- Correction to the F-11 entry: the browser suite runs against the dev server, not the production build. The production build is checked separately in the same run.

## 2026-10-02 F-20

- Reviewed every outbound call: the embed check (10s timeout, now through `guardedFetch`), the optional ipinfo lookup (2s, off unless a token is set, failure just leaves the network blank), the database pool (8s to connect). Cal.com loads in the visitor's browser, not on our server. Found one gap: no bound on a running query, and `DATABASE_POOL_MAX=abc` became `NaN`.
- New `src/lib/db-config.ts` (`poolConfig`, 3 unit tests): `query_timeout` 20s (client-side on purpose: a server `statement_timeout` is a startup parameter Supabase's transaction pooler rejects), pool size must be an integer from 1 to 20 or it falls back to 2.
- Decision: no automatic retries. Every external call is either admin-triggered (the admin can press Re-check) or best-effort (ipinfo), and a blind retry on a write could double-record a visit. Retrying reads would hide a database problem the health check and log should surface instead.

## 2026-10-02 F-08

- `.github/workflows/test.yml` now also runs `pnpm audit --prod --audit-level=high`, installs Chromium and runs `pnpm test:e2e` (the throwaway CI Postgres, a CI-only e2e account), and uploads `.e2e-results` traces when something fails. The secret scan and auth-guard checks already run inside `pnpm test`. Timeout raised to 25 minutes.
- YAML parsed with Ruby (steps and env keys listed); every step's command was run locally in the same order in this audit. The workflow itself can only run on GitHub, so the first real run happens when this is pushed. Recommended: watch that first run.

## 2026-10-02 F-14

- New `docs/OPERATIONS.md`: environment variable table (required or not, what each does), health check, log events and how to find an error by its digest, what is stored about visitors and for how long, erasure on request, rate limits and their trust assumption, release steps, rollback (code, migrations, data, secrets, cron), admin accounts, dependency policy. `SETUP.md`, `ARCHITECTURE.md`, `README.md` and `CLAUDE.md` updated for everything added in this audit (browser tests, new tables, Activity page, health, cron, rules for new actions and endpoints).
- Cleaned the six em-dash and arrow characters in `docs/NEW-PREVIEW.md`, which broke the repo's own copy rule. Arrows in code comments were left (the rule is for UI text and docs).

## 2026-10-02 F-25

- Found by Lighthouse on the production build and confirmed with axe: the EXISTING and REBUILD captions over the compare box were #7f7f7f on #131817 (4.47:1, AA needs 4.5:1). They now use the design system's `text-t-muted` (#919191). Test: `e2e/public-page.spec.ts` runs axe WCAG A/AA on the prospect page (desktop and phone); failed before, passes after.

## 2026-10-02 F-26

- Lighthouse (production build, mobile) on the prospect page: performance 87, LCP 4.0 s, and a best-practices failure for third-party cookies, all from `app.cal.com` loading its script, frame and fonts when the page opens. `BookingCalendar` now mounts the Cal embed only when the section is within 800px of the viewport (IntersectionObserver; mounts at once where it is unavailable).
- Test: `e2e/public-page.spec.ts` records requests to `cal.com`: none before the visitor is near the section, some after scrolling to it. It failed before (80 requests on page open).
- Reviewer pass: compared the booking section after scrolling, old code and new, in the same headless run: identical (the Cal frame is present, visible, 571px high in both; its contents do not render in this headless browser either way, so the booking UI itself could not be exercised here). The mobile Book button's `#cta` anchor scrolls to the section, which triggers the same observer.
- Also in the new spec: the prospect page fits the screen and shows its headline, and opening it records a visit. See the Lighthouse results in AUDIT.md (F-21).

## 2026-10-02 F-21

- Lighthouse 13 (mobile profile = simulated slow 4G, 4x CPU) on the production build. Prospect page /web/<slug>: performance 91 to 95, accessibility 100, best practices 100 after F-25 and F-26 (87 / 97 / 77 before); desktop 99 to 100. Sign-in page: 92 mobile, 100 desktop. Admin pages (authenticated): mobile 87 to 91, desktop 99 to 100. SEO scores 54 to 60 on purpose: every page is `noindex`.
- The two admin pages under 90 on the throttled mobile profile (Library 87, Leads 89) are limited by a text paint waiting on the web font inside the vendored shell, on an internal tool used on desktop; not worth deviating from the design system. Recorded as a known limit, not an open finding.
- Bundle: shared first-load JS 103 kB; heaviest admin route 234 kB (lead editor). Images: the app ships no content images (only the favicon and mark); the prospect page's screenshots are admin-supplied URLs.

## 2026-10-02 F-27

- Reviewer-mode read of every form found: all eight call sites (lead form, library form, change password, status controls, categories, embed re-check, admin reset, sign-in) awaited a server action inside `startTransition` with no `catch`, so a thrown error (database timeout, dropped connection) went to the error boundary and replaced the page, and with it everything typed.
- New `src/lib/attempt.ts` (`attempt`, 3 unit tests written first): a thrown error becomes `{ok:false, error}` with a plain message (internals never shown); Next's own redirect and not-found signals are re-thrown, not swallowed. Used at all eight sites; the sign-in form also survives a failed network call.
- Test: `e2e/action-failure.spec.ts` drops every server-action POST (route abort), clicks Save, and expects the clear message, no error page and the typed text kept; then goes back online and the same click saves. Confirmed failing with the old form code (reverted just that file), passing with the fix, desktop and phone.
- Second-pass flow coverage added in the same branch (all passing, no bugs found): `e2e/admin-flows.spec.ts` (bad links explained, duplicate link refused, edit survives reload and shows in Leads, publish refused without a headline then live then unpublished with the public URL going 200 and back to 404, categories add and delete keep the lead, library save, admin password reset shown once and forces a new password), `e2e/analytics.spec.ts` (a real prospect visit appears on the dashboard and Analytics tab with no page errors), `e2e/mobile-nav.spec.ts` (phone drawer).

## 2026-10-02 F-28

- `docs/SETUP.md` now clones `thekhaledfarhad/starend` (the repo was renamed; CLAUDE.md already said so).

## 2026-10-02 test quality note

- My first version of the library save test asserted \`/saved/i\`, which the idle save bar text ("All changes saved") also satisfies, and read the field before the form had filled in, so it saved a blank title once and left an edited pillar in the local library (the blank was rejected by validation, the edit was not). Caught when the full run failed. The test now waits for the form, asserts the exact success sentence, restores the original and checks it after a reload. The local library row was deleted so it falls back to the defaults. Lesson applied to the other new specs: assertions name the exact message.

## 2026-10-02 F-29

- Found in reviewer mode: renaming the `rateLimit` table locally made **every sign-in answer 500** (Better Auth's database limiter throws), while tracking failed open. That means deploying the code before applying the migration, or a database hiccup in that table, locks every admin out.
- Fix: Better Auth now uses `rateLimit.customStorage.consume`, backed by the same fail-open counter as the tracking limits (`overLimit`). Behaviour when the table works is unchanged (the 5 per minute sign-in limit and the 429 tests pass); when it does not, sign-in works and a `rate_limit.unavailable` warning is logged.
- Test: `e2e/limiter-outage.spec.ts` renames the table, expects sign-in 200 and tracking to reach its lookup, and restores the table in a `finally`. Failed before (500), passes after. Docs updated; the Better Auth pruning of expired rows no longer applies, the retention job already purges them.

## 2026-10-02 housekeeping

- The F-29 merge also carries the third-pass test additions that were in the working tree (axe on the change-password page, the public 404 and every lead tab; the Analytics spec also asserts no sideways scroll with real data). All pass; they changed no product code.

## 2026-10-02 F-30

- Reviewer finding, reproduced: `new URL("http://[::ffff:169.254.169.254]/").hostname` is `[::ffff:a9fe:a9fe]` (hex groups), which the F-04 code did not unwrap, so mapped, NAT64 (`64:ff9b::/96`), 6to4 (`2002::/16`) and IPv4-compatible forms of loopback and link-local addresses were treated as public. My own tests only used the dotted form the parser never produces.
- Fix: `isNonPublicIp` now parses IPv6 into eight groups (handles `::` and a dotted tail), unwraps the embedded IPv4 from mapped, compatible, NAT64 and 6to4 addresses and re-checks it, and blocks unique-local, link-local, multicast, Teredo and the documentation range. Anything unparseable is non-public.
- Tests added first (failing): the hex forms directly, the same forms through `guardedFetch` and the real URL parser, and public IPv6 and public mapped addresses still passing. 125 unit tests pass.

## 2026-10-02 F-31

- Reviewer finding, reproduced: `/api/track/ping`, `event` and `events` upserted a counter row keyed by the caller-supplied visit id before looking the visit up, so a flood of random ids created one row per request (and each of those routes only did reads before F-03). Also `requestIp` keyed IPv6 clients by the full address (rotating the host part dodged the 60 per 10 minutes visit limit) and gave up, rather than trying `x-real-ip`, when `x-forwarded-for` carried a port or zone.
- Fix: the three calls are now limited per client address (`limitCalls`, 600 a minute, room for a busy office), never per visit id; `requestIp` strips ports, brackets and zones, falls back to `x-real-ip`, and reduces IPv6 to its /64. 3 new unit tests (failing first) and an e2e test that fires pings and batches with six made-up visit ids and finds no counter row containing them: failed against the old code (stashed to confirm), passes now. OPERATIONS.md table updated.
- Not changed, noted in OPERATIONS.md: Better Auth reads the client address itself (it treats a multi-value `x-forwarded-for` as untrusted) while ours reads the first entry. On Vercel the header is single-valued, so they agree.

## 2026-10-02 F-32

- Reviewer finding, verified in the code: `e2e/global-setup.ts` only checked `DATABASE_URL`, while `scripts/create-admin.mjs` (run by the setup and two specs) and `seed.mjs` prefer `DIRECT_URL`. A `.env` with a local `DATABASE_URL` and a hosted `DIRECT_URL` would have created the known e2e admin password in the hosted database, against the project's database rule.
- New `src/lib/local-db.ts` (`assertLocalDatabases`, 3 unit tests, written first) checks both `DATABASE_URL` and `DIRECT_URL`; the setup uses it. Run live with a hosted `DIRECT_URL`: it refuses ("DIRECT_URL is not a local database"); with a local `.env` the suite runs.
- Accepted and noted: `e2e/retention.spec.ts` runs the real retention job, which also applies to any other old rows in the local database. The guard keeps that to a developer's own machine, where rows older than 24 months do not exist for a project this young.

## 2026-10-02 F-33

- Reviewer finding, verified: `changePassword` calls `auth.api.changePassword` directly, which skips Better Auth's HTTP-level rate limit (my OPERATIONS.md claimed 5 a minute for change password, true only for the HTTP endpoint). A stolen session could guess the current password at full speed.
- Fix: the action counts attempts per account (not per caller-chosen value) with the shared fail-open limiter, 5 a minute, and answers "Too many attempts. Wait a minute and try again." The guard test still passes (the session check stays first).
- Test: `e2e/auth.spec.ts` makes wrong-password attempts through the form until the throttle message appears; failed before (nine incorrect answers, never throttled), passes after.

## 2026-10-02 F-34

- Reviewer finding, verified: the `session.create.after` hook did `prisma.user.findUnique` outside `audit()`'s try/catch, so a database failure right after the session row was written would turn a successful sign-in into a 500.
- Fix: the hook body moved to `src/lib/sign-in-audit.ts` (`auditSignIn`, injected dependencies, 3 unit tests written first), with the lookup and the write both inside a try/catch. An unknown user records nothing.

## 2026-10-02 F-35

- Reviewer findings, verified: retention ran one `deleteMany` or `updateMany` per table (a large backlog against the 20 s client-side query timeout and no function `maxDuration`), and a missing or mistyped `CRON_SECRET` returned 401 with no log line, so retention could quietly never run.
- Fix: `drain` (pure, 2 unit tests written first) repeats a batch until it reports zero or a time budget is spent; the job selects up to 2000 ids and deletes or anonymises that batch, for visits, anonymisation, audit rows and counters, within a 45 s budget (route `maxDuration = 60`). If the budget runs out the result says `complete: false` and the next day's run continues. A 401 now logs `retention.unauthorised` with whether a secret is configured (never its value).
- Test: `e2e/retention.spec.ts` runs the dev server with `RETENTION_BATCH=2` and seeds five anonymise-able and five deletable visits (several batches each); it checks every one was handled and `complete` is true.
- Accepted: pg's client-side `query_timeout` does not cancel a statement already running on the server; with batches of 2000 indexed-by-time rows that is not a practical concern.

## 2026-10-02 F-36

- Reviewer finding, verified: the guard test was a regex over `export async function`, so it skipped arrow-function exports, counted a guard written in a comment or string, accepted a guard anywhere in a 4-line window, and silently skipped any signature containing `()`.
- Rewritten as a small parser inside the test: comments and strings are stripped, the parameter list is bracket-balanced, the return type and `=>` are skipped, and the **first statement** of every exported async function, arrow function and default export in a server-action file, and of every admin page and layout, must be `await requireAdmin()` or `requireSession()` (optionally assigned). It also asserts it found exactly 12 actions, so a parser that quietly stops matching fails loudly. One test checks the checker (8 cases: guard in a comment, in a string, second, an unguarded arrow export, a default parameter with `()`, a typed destructured page signature).
- Mutation checks done by hand: an unguarded arrow-function action added to `actions.ts` fails; moving the guard second in `saveLibrary` fails; both reverted.

## 2026-10-02 F-37

- Reviewer findings, verified, fixed together because each is a few lines: (1) the pnpm overrides used open `>=` ranges and two jumped a major (`deepmerge-ts` 7 to 8 is intended, but `fast-uri` 3 to 4.2.1 was not); all six are now caret-capped (`^8.0.0`, `^3.1.8` and so on), resolved to deepmerge-ts 8.0.2 and fast-uri 3.1.8, `pnpm audit --prod` still clean. (2) `checkSnippet` returned on a non-200 without reading or cancelling the body; it now cancels it. (3) `/api/health` is public and ran a database query per call, with a timer it never cleared; the answer is now shared for 5 seconds per instance and in-flight calls share one query (`src/lib/cached.ts`, 3 unit tests written first: reuse and expiry, shared in-flight call, failures not cached), and the timeout is cleared in a `finally`.
- Not changed, noted: `CREATE INDEX` without `CONCURRENTLY` in the earlier index migration locks writes while it builds; Prisma migrations run in a transaction so `CONCURRENTLY` is not available there, and at this table size the lock lasts milliseconds. For a much larger table, create the indexes by hand first.

## 2026-10-02 F-38

- Reviewer finding, verified: the form message after a failed server call said "Nothing was lost on this page", but a dropped response can mean the action did commit, and a retry then creates a duplicate or says "link already used".
- New text: "Couldn’t reach the server, so we can’t be sure this was saved. Your edits are still on this page. Reload to check before trying again." The unit test now fails if the message promises nothing was saved, and requires "can’t be sure"; it failed with the old wording first.

## 2026-10-02 F-39

- Docs corrected after review: OPERATIONS.md now states that retention's anonymising removes the visitor id the returning-visitor signal needs (heat only sees returns inside 90 days), and that applying production migrations needs explicit approval first (it said to run them without that caveat, against the CLAUDE.md database rule); CLAUDE.md's truncated "Health:" line is complete and the public-endpoint rule names its two exceptions (health, cron). The change-password rate-limit table row was corrected under F-33.

## 2026-10-02 F-40

- e2e hygiene from the review: the port is no longer hardcoded (`APP_ORIGIN` from `E2E_PORT`, relative URLs where possible); cleanups no longer use broad patterns like `Dup Co%` (each test removes exactly its own rows by its own timestamp, or by id); a `globalTeardown` removes the drafts the specs create through the form (all with contact name "Test Contact") and also refuses a non-local database. The suite runs against `next dev`, as already noted; the production build is checked by `pnpm build` and by the Lighthouse run.

## 2026-10-02 F-38 follow-up

- The full run after F-38 caught \`e2e/action-failure.spec.ts\` still asserting the old message text (\"Couldn’t reach the server.\"). I had run only the unit tests after changing the wording. The spec now asserts the new sentence. Lesson: a change to user-facing text gets the browser suite, not only the unit suite.

## 2026-10-02 flaky test fixed

- \`e2e/rate-limit.spec.ts\` failed once in the full run ("another client address is not affected" got a 429): the pretend client addresses came from a pool of 250 and limits last ten minutes, so repeated runs collided. Every spec now takes a fresh address from \`uniqueClientIp()\` (documentation-range IPv6, 32 random bits in the /64 the limiter keys on). The product behaved correctly; the test was the problem.

## 2026-10-02 F-41

- Second independent review, verified: after F-31 the audit trail called `requestIp`, which now returns the /64 for IPv6, so an admin on `2001:db8:aaaa:bbbb:1:2:3:4` was logged as `2001:db8:aaaa:bbbb` (not an address), and an IPv4-mapped client as `0:0:0:0`.
- Fix: `rate-limit.ts` now has one parser (`parseClient`) giving both the address (for records) and the bucket (for limits); `clientAddress` feeds the audit trail, `requestIp` feeds limits. IPv4-mapped IPv6 becomes its IPv4 for both. The sign-in row also reads the request's address instead of Better Auth's shortened session copy. Tests: unit (failing first on the missing export) and `e2e/audit.spec.ts` (a sign-in and a lead creation from a full IPv6 address are stored whole).

## 2026-10-02 F-43

- Second independent review, verified: (a) Better Auth runs its limiter before route matching with the key `<address>|<path>`, so each made-up `/api/auth/<x>` created a counter row (the same amplification F-31 closed for tracking); (b) IPv4 had several spellings (`010.1.1.1` and `10.1.1.1` were separate buckets); (c) IPv4-mapped IPv6 collapsed into the single bucket `0:0:0:0`.
- Fix: (a) `authLimiterWho` keeps the per-path counter only for the two paths with their own rule (sign-in, change password) and folds every other path into one `<address>|*` counter, with the address part capped; (b) an IPv4 address is accepted only in canonical form (no leading zeros, octets 0 to 255), else the next header is tried; (c) mapped addresses are their IPv4. Unit tests written first; `e2e/rate-limit.spec.ts` requests six made-up auth paths and finds no row containing them, and the tracking test now also asserts the positive: a `track-calls` row exists for the client's /64.
- Still noted in OPERATIONS.md: Better Auth ignores a multi-value `x-forwarded-for` unless trusted proxies are configured, while ours takes the first entry; identical on Vercel.

## 2026-10-02 F-42

- Second independent review, verified in `pg-connection-string`: a `?host=` or `?hostaddr=` query parameter overrides the host of the URL, so `postgresql://u@localhost/db?host=db.x.supabase.co` passed my guard and connected to the hosted database. `isLocalDatabaseUrl` now returns false for any URL carrying a `host` or `hostaddr` parameter (any case). Unit test written first (failed), plus a check that ordinary query parameters such as `schema` still pass.
- Also: `reuseExistingServer` is now `false`. A dev server someone else had started on the test port could be pointed at another database than the one the guard checked, and would also make the retention test pass vacuously (batch size not applied). Verified by hand: with a server on the port Playwright refuses to start; with the port free it runs.

## 2026-10-02 F-44

- Second independent review, verified: (a) `BATCH` counted visits, but deleting a visit cascades to up to 2000 events, so one batch could be millions of rows and run into the 20 s query timeout, after which the same rows would be picked every day; (b) the budget floor of 1 s let each later step still run a full batch after the 45 s was spent; (c) the delete steps could use the whole budget and leave anonymising one batch a day (a privacy backlog); (d) `RETENTION_BATCH=2.5` made every run throw.
- Fix: `batchSize` (whole number from 1, capped at 5000, default 500) and visit-delete batches a fifth of that; `shareOf` gives each step at most its cap (15 s anonymise, 15 s delete, 5 s each for audit and counters) of what is left, and `drain` does not start at all when no time is left; anonymising now runs before deleting. 3 unit tests written first (failing on missing exports); the batching e2e still passes (visit delete batch of 1 under `RETENTION_BATCH=2`).
- Accepted: a step that needs more than its share carries on the next day (`complete: false` is logged and returned).

## 2026-10-02 F-45

- Second independent review, all verified: the guard parser (a) let an expression-bodied arrow (`export const f = async (x) => dangerous(x);`) borrow the next function's body and be reported guarded, (b) never examined `= async x =>`, `= async function`, `export default async () =>`, `export { f }` or `export const f = wrap(...)`, so the count of 12 could not notice them, (c) missed a file with a comment before `"use server"` or an inline directive, (d) stripped block comments before strings so a string containing `/*` could swallow code, and (e) two route assertions were satisfied by an import line alone.
- Rewrite: `scripts/tests/guard-parser.ts` is a one-pass scanner (comments, strings and template literals handled together), reads expression bodies as the body, covers all those export forms, and **fails on any export in an action file it does not understand**; `isActionFile` handles leading comments and inline directives; the route checks match `await overLimit(`/`await limitCalls(` and the cron route's `if (!secret) return false`, on stripped code. 5 test groups check the checker itself (accepted forms, every rejected form from the review, unrecognised exports, directive detection). Mutation checks by hand: an unguarded expression-bodied arrow and an `export { hidden }` in `actions.ts` both fail the test; reverted.
- Also: a failed user lookup in the sign-in audit now reaches an `onError` hook (logged as `audit.signin_lookup_failed`) instead of vanishing (unit test first); the console-clean spec no longer ignores every `/api/auth/` response.

## 2026-10-02 F-46

- Third independent review (no P0), items verified: an inline `"use server"` action inside a page or component was classified but never checked; action files outside `src/app` and `route` handlers under `src/app/admin` were never visited; a second declarator in one `export const` and a scanner that loses sync (a regex literal, a nested template) could hide an export while the count of 12 still passed; admin pages could use the weaker `requireSession` (no temporary-password gate); the limiter assertions could be satisfied by a call whose answer is ignored.
- Fix, all inside the test code: the set of files containing a server-action directive anywhere in `src/` is pinned to the four reviewed files (so an inline or relocated action fails until reviewed); no `route` file may exist under `src/app/admin`; page globs include `.ts`, `.js` and `.jsx`; pages must use `requireAdmin` (only `change-password/page.tsx` may use `requireSession`) and only `signOutAction` and `changePassword` may among actions; a second declarator in one export is an unrecognised form; the scanner compares its export count with a plain line count and reports `scanner lost sync`; the route assertion requires `const x = await limiter(...); if (x...) return`. Two more self-test groups.
- Mutation checks by hand, each failed the test and was reverted: an inline action in a page, a page using `requireSession`, a route file under `src/app/admin`, an ignored limiter answer, plus the earlier unguarded arrow and `export { hidden }`.

## 2026-10-02 F-47

- Third independent review, verified: (a) Playwright starts the web server before it runs the global setup, so the local-database check ran after Next was already up; the check is now the first statement of `playwright.config.ts` (verified: with a hosted `DIRECT_URL` it refuses before anything starts); (b) `OWN_RULE_PATHS` and Better Auth's `customRules` had to be kept in step by hand; both now come from one `AUTH_RULES` constant, with a unit test; (c) retention could overshoot its budget on a slow database and ran the session and verification deletes unbounded; they now run only if time is left (else `complete: false`); (d) `RETENTION_BATCH` was undocumented and its default had changed; it is in `.env.example` and OPERATIONS.md (default 500, cap 5000, visits a fifth of that); (e) three assertions tightened: made-up auth paths must also leave the shared `<address>|*` counter (not merely no marker row), the tracking test allows a one-minute window boundary (1 or 2 rows), the audit test lowercases the e2e email as the setup stores it.
- Not changed, with reasons: the shared `<address>|*` counter also serves Better Auth's other paths (get-session, sign-out) under the default 100 a minute, which is intended; Better Auth's built-in 3 a minute `/request-password-reset` rule would share it, but password reset is not enabled in this app. Spoofed `x-forwarded-for` values off Vercel still get their own rows; noted in OPERATIONS.md. The stricter console-clean check is kept: every failed response from our own origin is a defect.

## 2026-10-02 final

- Closed the audit: no finding open; F-24 is NEEDS HUMAN (a legal decision). AUDIT.md now has the final state, the NEEDS HUMAN list and the accepted risks. STATUS: PRODUCTION READY is written at the top of AUDIT.md. Nothing was pushed or deployed (task rule; CLAUDE.md allows pushing to main only when asked to ship).
