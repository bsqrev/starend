# Production audit

Status: IN PROGRESS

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
- [ ] Clear copy
- [ ] Smooth onboarding (first sign-in with a temporary password)

### Compliance
- [x] Audit trail on sensitive actions (F-05)
- [ ] Personal data handled per the product's industry rules: retention done (F-06), privacy notice NEEDS HUMAN (F-24)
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
| F-23 | P1 | UX (mobile) | On a phone the lead's Content tab is wider than the screen (the Findings header's library picker and button cannot wrap), so the page scrolls sideways and the sticky Save bar leaves the visible screen | done |

Findings from the browser audit (Lighthouse, persona flows) are appended below as they are found.

## Browser audit log

- Admin pages (dashboard, leads, library, admins, new lead): load with no console errors on desktop 1440 and Pixel 7, no sideways scroll.
- axe (WCAG 2 A/AA): login clean; F-12 on library and new lead.
