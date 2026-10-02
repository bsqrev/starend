# Evacor design system
@design-system/evacor/CLAUDE.md

The file above is vendored from bsqagency/evacor-design-system and supersedes any older design-system copy in this repo.

# CLAUDE.md

Brandsquare's redesign-preview portal. Read README.md and docs/ARCHITECTURE.md first.

## Commands

```bash
pnpm dev | pnpm typecheck | pnpm lint | pnpm test | pnpm build
pnpm db:migrate          # after editing prisma/schema.prisma; commit the migration folder
pnpm admin:create <email> [name]
```

pnpm only; don't add a package-lock.json.

## Rules

- **Databases:** only the local Postgres in `.env` without asking. Never connect to,
  migrate, or seed a Supabase or other hosted database without explicit approval.
- **Deploys:** going live is pre-approved. When the user asks to ship, push straight to `main`
  (Vercel deploys it from there) or, if needed, deploy with the Vercel CLI to production. No PR and
  no merge step. Use the `revenuedepartment` scope (or whichever scope the user names), never
  `brandsquare-systems` or `bsqagency` for this project. Run `pnpm typecheck && pnpm lint && pnpm test && pnpm build`
  first and stop if anything fails. Pushing live does not extend to databases: the database rule
  above still applies.
- **GitHub:** the repo is `thekhaledfarhad/starend` (renamed from `redesign-preview`). Commit and push
  directly to `main` when the user wants a change live; no PR needed. Never force-push `main`.
- **Auth:** every admin page and server action calls `requireAdmin()` first.
  Middleware is only a cookie-presence redirect.
- **Findings, scorecard and pitch copy** must come from measurements of the lead's real
  site (and our rebuild, measured the same day). Never invent numbers.
- **Library sample entries** (`sample: true`) render only in the admin draft view, never on
  `/web/<slug>`. Keep that filter in `visibleLibrary()`; don't publish filler to prospects.
- **Styling:** the whole product uses the Evacor design system (v2.15.0), vendored and read-only:
  `src/app/evacor-tokens.css`, `src/components/suite-chrome/`, `src/components/evacor-ui/`,
  `src/components/suite-colors/`, `design-system/evacor/`. Never edit them; change the design
  system (`bsqagency/evacor-design-system`) and re-sync. Tailwind is v4 (CSS-first, no
  `tailwind.config.ts`); `src/app/globals.css` imports the adapters. The admin portal draws inside
  `SuiteShell` as an own-brand Brandsquare product (own mark, own Better Auth sign-in, no suite data,
  no app switcher); the favicons stay Brandsquare's. The prospect page keeps its own layout and
  sections but is drawn in the Brand theme with the same tokens and components (`src/app/web/layout.tsx`
  forces it). No `ev-*` or `bsq-*` Tailwind palettes, no literal colours, no shadows, radius 3px.
- **Page sections** are fixed and ordered in `src/lib/sections.ts`. A new section needs a key
  there (tracking validates against it) and a `data-section` block on the page.
- **Copy:** no em dashes and no arrow characters in UI text or docs.
- **New tables:** add `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` in the same migration
  (Supabase exposes the public schema through its Data API otherwise).
- **Tests:** `scripts/tests/*.test.ts`, compiled by `tsc` (async tests allowed). Files they import must use
  relative imports only. `guards.test.ts` fails if an admin page or server action lacks `requireAdmin()` or
  `requireSession()`, or if an API route is added without being listed there; `secrets.test.ts` fails on
  secret-looking content in tracked files. `pnpm lint` allows zero warnings.
- **Sensitive actions** (anything that publishes, deletes, changes access or settings) call
  `audit(session.user, "<action>", ...)` from `src/lib/audit.server.ts` after succeeding; add the label in
  `src/lib/audit.ts`. Server actions validate ids and enums with `src/lib/validation/action-input.ts`.
- **Public endpoints** must be rate limited (`src/lib/rate-limit.server.ts`) and validated with zod. The exceptions are `/api/health` (no input, cached) and `/api/cron/retention` (secret). Server-side
  fetches of admin-supplied URLs go through `guardedFetch` (`src/lib/safe-fetch.ts`), never bare `fetch`.
- **Personal data** (visit IP, location, user agent) is anonymised after 90 days and deleted after 24 months by
  `/api/cron/retention`. A new column that holds personal data must be added to `src/lib/retention.server.ts`.
- **Logging:** use `log` from `src/lib/log.ts` (JSON lines, secrets redacted), not `console`.
- **Migrations are additive** (new tables, columns, indexes) so a code rollback never needs a database rollback.
  Operations, env vars, rollback: `docs/OPERATIONS.md`.

## Local environment and testing

- **What it is:** a private admin portal (`/admin`) where Brandsquare admins publish side-by-side
  redesign pitches for prospects, who open them at `/web/<slug>`. Next.js 15 App Router, React 19,
  Prisma 7 on Postgres, Better Auth (email and password, no sign-up), Tailwind 4, Evacor design system.
- **No Postgres, pnpm or Docker on a fresh machine?** `corepack enable --install-directory ~/.local/bin pnpm`,
  and run Postgres with the `embedded-postgres` npm package (any local Postgres on `localhost:5432` works).
  Then `cp .env.example .env`, set `DATABASE_URL`, `BETTER_AUTH_SECRET` (`openssl rand -base64 32`),
  `pnpm db:deploy`.
- **Browser tests:** `pnpm test:e2e` (Playwright, desktop 1440 and Pixel 7). It starts its own dev server
  on port 3100, creates the e2e admin from `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD` in `.env`, and
  **refuses to run unless `DATABASE_URL` is a local database**. Run `npx playwright install chromium` once.
- **Unit tests** stay in `scripts/tests/*.test.ts` (relative imports only). Browser tests are in `e2e/`.
- **Audit work:** `AUDIT.md` is the checklist and findings list, `AUDIT_LOG.md` records every change and
  decision. One branch per finding (`fix/<id>-<name>`), a failing test first, merge to `main` locally only.
  This workflow never pushes or deploys; that needs an explicit request from the user.
- **Health:** `GET /api/health` (database ping, answer cached 5 s), for uptime monitors.
