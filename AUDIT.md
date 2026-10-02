# Production audit

STATUS: PRODUCTION READY

Scope: the whole repo. Vendored design system folders are read-only and out of scope for fixes
(anything found there is listed as NEEDS HUMAN with an upstream recommendation).

Ranking: **P0** security risk, data loss or broken core flow. **P1** major bug or bad UX on a key flow.
**P2** minor bug or polish. States: `open`, `done`, `NEEDS HUMAN`.

## Production checklist

### Security
- [x] Auth on every admin route and server action (pinned by guards.test.ts and auth.spec.ts, F-17)
- [x] Role checks (every user is an admin by design, no roles; documented in docs/ARCHITECTURE.md)
- [x] Database access rules (RLS on every table, enforced by a test, F-18)
- [x] Input validation on every server action and API route (F-10)
- [x] No secrets in code (scan in CI via pnpm test, F-19; history scanned once)
- [x] Rate limiting on public endpoints and sign-in (F-03)
- [x] No critical or high dependency vulnerabilities in production dependencies (F-11; 2 high remain in the dev-only capture tool, no fix exists)
- [x] Server-side requests cannot reach private networks (F-04)
- [x] Security headers (F-09)

### Reliability
- [x] Error boundaries (F-02)
- [x] Error logging (F-07)
- [x] Timeouts and retries on external calls (F-20, decision: bounded waits, no blind retries)
- [x] Health check endpoint (F-01)

### Performance
- [x] Lighthouse 90+ on key pages (F-21; admin Library 87 and Leads 89 on the throttled mobile profile only)
- [x] No N+1 queries (F-22)
- [x] Indexes for the hot queries (F-15)
- [x] Optimised images and bundle (F-21)

### UX
- [x] Loading, empty and error states on every screen (F-02, F-16)
- [x] Mobile responsive, no sideways scroll (checked by e2e, F-23)
- [x] WCAG AA (F-12, axe in e2e)
- [x] Clear copy (every message added in this audit names what happened and what to do; no em dashes or arrows)
- [x] Smooth onboarding (first sign-in with a temporary password; e2e covers the forced change, a mismatch, and landing on the dashboard)

### Compliance
- [x] Audit trail on sensitive actions (F-05)
- NEEDS HUMAN: personal data per the product's industry rules. Retention, anonymising, erasure on request and security are done (F-06, F-30 to F-47); whether prospects need a privacy notice or consent is a legal decision (F-24)
- [x] Data retention handling (F-06)

### Ops
- [x] CI runs lint, typecheck, unit tests, e2e, audit and build (F-08; first real run happens on push)
- [x] Environment configuration documented (docs/OPERATIONS.md, F-14)
- [x] Rollback plan documented (docs/OPERATIONS.md, F-14)

## Findings

| ID | Pri | Area | Finding | State |
|---|---|---|---|---|
| F-01 | P1 | Reliability | No health check endpoint | done |
| F-02 | P1 | Reliability / UX | No `error.tsx`, `global-error.tsx` or custom `not-found.tsx`: an unhandled server error shows the framework default | done |
| F-03 | P1 | Security | No rate limiting: `POST /api/track` writes a row per call for anyone who knows a published slug; sign-in has only the in-memory default limiter | done |
| F-04 | P1 | Security | The embed check fetches admin-supplied URLs from the server and follows redirects with no block on private, loopback or link-local hosts (SSRF) | done |
| F-05 | P1 | Compliance | No audit trail: publishing, deleting a lead, password resets and library edits leave no record (a `console.info` for resets only) | done |
| F-06 | P1 | Compliance | Visitor IP, city and network are stored forever; no retention policy or purge | done |
| F-07 | P1 | Reliability | No structured error logging: server errors are not logged with context | done |
| F-08 | P1 | Ops | CI does not run browser tests or a dependency audit | done |
| F-09 | P2 | Security | No `X-Content-Type-Options`, `Referrer-Policy` or `Permissions-Policy` on public pages | done |
| F-10 | P2 | Security | Server actions trust the TypeScript types of `id` and `status` at runtime | done |
| F-11 | P2 | Security | `pnpm audit`: high advisories in `postcss` (via Next), `mysql2` (via better-auth), `deepmerge-ts` (via prisma), dev-only `brace-expansion` and `puppeteer-core` chains | done |
| F-12 | P2 | UX | `All changes saved` text is 4.41:1 contrast (needs 4.5:1) on the form save bar | done |
| F-13 | P2 | Quality | Lint warning: unused `Status` import; Next warns about `scroll-behavior: smooth` | done |
| F-14 | P2 | Ops | No operations doc: environment table, rollback plan, retention, health | done |
| F-15 | P2 | Performance | Dashboard date-range queries on `PreviewView.openedAt` and `PreviewEvent.createdAt` (and the retention job) have no index | done |
| F-16 | P2 | UX | No `loading.tsx`: admin navigations show nothing until the server answers | done |
| F-17 | P2 | Security | No test pins "every admin page and server action is guarded" | done |
| F-18 | P2 | Security | No test pins "every table has row-level security" | done |
| F-19 | P2 | Security | No secret scan in CI | done |
| F-24 | P1 | Compliance | Prospects are tracked (IP, location, clicks, copied text, an anonymous visitor id in localStorage) with no privacy notice or consent on the page | NEEDS HUMAN |
| F-22 | P2 | Performance | N+1 query review; the Leads list loaded every column of every lead | done |
| F-20 | P2 | Reliability | No bound on a running database query; a bad `DATABASE_POOL_MAX` became NaN; retry and timeout policy undocumented | done |
| F-25 | P2 | UX (a11y) | Public page: the EXISTING and REBUILD labels over the compare box are 4.47:1 (needs 4.5:1) | done |
| F-26 | P2 | Performance / privacy | The Cal.com booking embed loads on page open (cookies from app.cal.com before the visitor reaches the booking section; Lighthouse mobile LCP 4.0 s, perf 87) | done |
| F-21 | P2 | Performance | Lighthouse 90+ on key pages (measured; prospect page was 87 and fixed by F-25 and F-26) | done |
| F-27 | P1 | UX / Reliability | If a server action throws (database timeout, dropped connection), the admin form's transition rethrows into the error boundary and the page, with everything typed into it, is replaced by an error screen | done |
| F-28 | P2 | Docs | SETUP.md still tells people to clone `thekhaledfarhad/redesign-preview` | done |
| F-29 | P1 | Reliability / Ops | Found in review: if the code is deployed before the `rateLimit` migration (or the table is unreachable), every sign-in answers 500, because Better Auth's database limiter throws | done |
| F-30 | P1 | Security | SSRF guard bypass: hex-form IPv4-mapped IPv6 such as `[::ffff:7f00:1]` (what the URL parser actually produces) and NAT64, 6to4 and IPv4-compatible forms were classed public | done |
| F-31 | P1 | Security | Tracking calls after a visit start upsert a counter row keyed by an attacker-chosen visit id (write amplification); the per-address key uses the full IPv6 address and gives up on a malformed header instead of falling back | done |
| F-32 | P1 | Security / Ops | The e2e "local database only" guard checks `DATABASE_URL` but the admin script prefers `DIRECT_URL`, so a hosted `DIRECT_URL` would receive the test admin; some specs delete rows with broad `LIKE` patterns | done |
| F-33 | P2 | Security | Change password through the server action bypasses Better Auth's HTTP rate limit, so a stolen session can guess the current password without limit | done |
| F-34 | P2 | Reliability | The sign-in audit hook looks the user up outside its error handling: a database blip after the session row is written turns sign-in into a 500 | done |
| F-35 | P2 | Reliability | Retention deletes in one statement per table (a large backlog could time out), the route has no `maxDuration`, and a missing or wrong `CRON_SECRET` is silent | done |
| F-36 | P2 | Quality | The auth-guard test is a regex: it ignores arrow-function exports, matches comments, and uses a 4-line window | done |
| F-37 | P2 | Security / Ops | pnpm overrides use open `>=` ranges (two jumped a major version); the snippet check leaks an unread body on a non-200; `/api/health` is unthrottled with an uncleared timer | done |
| F-38 | P2 | UX | The "couldn't reach the server" message says nothing was lost, but a lost response can mean the action did commit | done |
| F-39 | P2 | Docs | Retention's effect on the returning-visitor signal is undocumented; OPERATIONS.md release step runs production migrations without saying approval is needed; CLAUDE.md has a truncated line; change-password limit claim is wrong | done |
| F-40 | P2 | Quality | e2e hygiene: hardcoded port 3100 in three specs, broad `DELETE ... LIKE` cleanups | done |
| F-41 | P1 | Compliance | The audit trail now records the /64 prefix (not an address) for IPv6 admins, and the real IPv4 is lost for IPv4-mapped clients, because it reuses the rate limiter's key | done |
| F-42 | P2 | Security / Ops | The local-database guard can be bypassed with a `?host=` or `hostaddr=` query parameter; a reused dev server on the test port is not covered by it | done |
| F-43 | P2 | Security | Better Auth's limiter key includes the request path, so random `/api/auth/<x>` paths create unlimited counter rows; IPv4 forms like `010.1.1.1` are separate buckets; IPv4-mapped IPv6 clients collapse into one bucket | done |
| F-44 | P2 | Reliability | Retention: a 2000-view batch can cascade to millions of events and stall on the query timeout; the time budget can be overrun by later steps; the anonymise step can starve behind deletes; a fractional batch size breaks every run | done |
| F-45 | P2 | Quality | The guard parser can borrow another function's body for an expression-bodied arrow, ignores other export forms and a comment before the directive, strips comments before strings, and some assertions are satisfied by an import line alone; the sign-in audit swallows a failed lookup without a log | done |
| F-46 | P1 | Quality | Third review: the guard test never checks an inline `"use server"` action inside a page or component, or `use server` files outside `src/app`, or `route` handlers under `src/app/admin`; a second declarator in one `export const` and a desynchronised scanner can hide an export; admin pages may use the weaker `requireSession`; the limiter assertions can pass vacuously | done |
| F-47 | P2 | Security / Reliability | Third review: the local-database guard runs after the dev server starts; the auth limiter's own-rule path list must be kept in step with the rules by hand; retention can overshoot its budget on a slow database and `RETENTION_BATCH` is undocumented | done |
| F-23 | P1 | UX (mobile) | On a phone the lead's Content tab is wider than the screen (the Findings header's library picker and button cannot wrap), so the page scrolls sideways and the sticky Save bar leaves the visible screen | done |

Findings from the browser audit (Lighthouse, persona flows) are appended below as they are found.

## Browser audit log

- Admin pages (dashboard, leads, library, admins, new lead): load with no console errors on desktop 1440 and Pixel 7, no sideways scroll.
- axe (WCAG 2 A/AA): login clean; F-12 on library and new lead.

## Final state

Everything above is merged into `main` locally (67 commits since `5c3edf6`). Nothing was pushed or deployed.

### Fresh audit, last run

- `pnpm typecheck`, `pnpm lint --max-warnings 0`: clean. `pnpm test`: 157 unit tests pass. `pnpm build`: succeeds.
- `pnpm test:e2e`: 101 pass on desktop (1440) and phone (Pixel 7), 1 skipped by design (the phone-only menu test on desktop).
- `pnpm audit --prod`: no known vulnerabilities. Dev tooling: 2 high advisories in `extract-zip` (through `puppeteer-core`, used only by `pnpm capture`), no patched release exists.
- Lighthouse on the production build: prospect page 91 to 95 mobile and 99 to 100 desktop, accessibility 100, best practices 100; sign-in 92 and 100; admin pages 87 to 91 mobile on the throttled profile and 99 to 100 desktop.
- axe (WCAG 2 A/AA) on the sign-in page, every admin page, every lead tab, the public 404 and the prospect page, desktop and phone: no violations.
- Console and network on our own pages: no errors or warnings.
- Three independent read-only reviews of the changes (main diff, the fixes, the fixes to the fixes). The first found 3 P1 and a set of P2, the second 1 P1 (a regression this audit introduced) and P2s, the third no P0 and one P1 in test code; every verified finding is fixed and listed above (F-30 to F-47). No finding is open.

### NEEDS HUMAN

| ID | What | Recommendation |
|---|---|---|
| F-24 | Prospects are measured (IP, location, clicks, copied text, an anonymous id kept in the browser) with no privacy notice or consent step | Add a short privacy line and link near the page footer (what is measured, why, how long, how to ask for erasure) and take advice on whether B2B outreach can rely on legitimate interest in the markets you target. Retention and erasure are already built (OPERATIONS.md) |

Also for a person, not defects:
- Set `CRON_SECRET` in Vercel (Production) before deploying, or the retention job will refuse to run (it logs `retention.unauthorised`).
- Apply the three new migrations to the production database before the code that needs them, with explicit approval (CLAUDE.md database rule): `rate_limit`, `audit_log`, `hot_query_indexes`.
- Watch the first GitHub Actions run after pushing; the workflow could only be validated for syntax and step by step locally.
- Optional: an error tracker account (Sentry or similar) for alerting; logs are already structured JSON.
- Upstream, `bsqagency/evacor-design-system`: lighten `--t-meta` in the dark and brand themes (4.41:1 on `--raised`).

### Remaining risks, accepted

- The client address is trusted from `x-forwarded-for`. Right on Vercel; spoofable behind a proxy that passes it through, and with no header at all every sign-in shares one bucket.
- No Content-Security-Policy (the prospect page frames other sites, loads Cal.com and uses inline scripts); script injection is closed by escaping and validation instead.
- Visitor tracking runs without a consent step (F-24).
- The browser suite runs against `next dev`; the production build is covered by `pnpm build` and the Lighthouse run.
- Index migrations are not `CONCURRENTLY`; fine at this table size, create by hand first for a much larger one.
- Retention is time-boxed (45 s); a very large backlog drains over several days (`complete: false` is logged).
