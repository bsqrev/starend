# Setup

## Prerequisites

- **Node.js 22** (20.19+ works): `.nvmrc` pins 22
- **pnpm 10**: `corepack enable` or `npm i -g pnpm`
- **PostgreSQL 17** running locally: `brew install postgresql@17 && brew services start postgresql@17`, or Postgres.app
- Google Chrome: only for `pnpm capture`

Each developer runs their **own local database**. The schema is shared through the
migration files in `prisma/migrations`; data (previews, admins, opens) is not.

## 1. Install

```bash
gh repo clone thekhaledfarhad/redesign-preview
cd redesign-preview
pnpm install
```

`pnpm install` also runs `prisma generate`.

## 2. Environment

```bash
cp .env.example .env
createdb redesign_preview
```

Fill in `.env`:

| Variable | Local value |
|---|---|
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` |
| `DATABASE_URL` | `postgresql://<your-mac-username>@localhost:5432/redesign_preview` |
| `DIRECT_URL` | leave empty locally |
| `CRON_SECRET` | any value locally; see OPERATIONS.md |
| `BETTER_AUTH_SECRET` | output of `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | `http://localhost:3000` |

`.env` is gitignored. Never commit it, and never point a local `.env` at a shared or
production database without agreeing it with the team first.

## 3. Database

```bash
pnpm db:migrate      # creates the tables
pnpm db:seed         # optional: Guy Muller Law as a draft
```

## 4. Your admin login

Sign-up is disabled in the app. Create your account from the terminal:

```bash
pnpm admin:create you@trybsq.com "Your Name"
```

It prints a **temporary** password once. Pass it to the person privately (not in a
shared chat). When they sign in they're sent to `/admin/change-password` and can't
use the portal until they choose their own password (12+ characters).

- **Forgotten password:** another admin opens **Admins** in the portal and clicks
  **Reset password**. It shows a new temporary password once, signs that admin out
  everywhere, and asks them to choose a new one. (Running `pnpm admin:create` again
  for that email does the same from the terminal.)
- **Changing your own password:** "Change password" in the portal header.
- To set the temporary password yourself instead of a random one:
  `ADMIN_PASSWORD='at-least-12-characters' pnpm admin:create you@trybsq.com`.

## 5. Run

```bash
pnpm dev
```

- http://localhost:3000/admin: the portal (http://localhost:3000/ redirects to brandsquare.agency)
- http://localhost:3000/web/guymullerlaw: the seeded preview, once you publish it

## Changing the database schema

1. Edit `prisma/schema.prisma`.
2. `pnpm db:migrate --name short_description`: creates `prisma/migrations/<timestamp>_short_description/`.
3. Commit the schema **and** the migration folder together.

Teammates pick it up with `pnpm db:migrate` after pulling. Never edit a migration
that has already been merged. Add a new one.

## Browser tests

```bash
npx playwright install chromium   # once
pnpm test:e2e
```

Playwright starts its own dev server on port 3100, creates a test admin from `E2E_ADMIN_EMAIL` and
`E2E_ADMIN_PASSWORD` in `.env` (add any local-only values, never a real account), and **refuses to run unless
`DATABASE_URL` is a local database**. It covers sign-in, the first-time password change, creating, publishing and
deleting a lead, the audit trail, rate limits, retention, response headers, WCAG A/AA scans (axe) and
no-sideways-scroll on desktop (1440) and phone (Pixel 7).

## Checks

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

GitHub Actions (`.github/workflows/test.yml`) runs all four on every pull request
into `main`, plus `pnpm db:deploy` against an empty Postgres to prove the migrations
apply cleanly, `pnpm audit --prod --audit-level=high` and the Playwright suite.

Unit tests live in `scripts/tests/*.test.ts`. There is no unit test framework; each
suite exports `[name, fn]` pairs (async allowed), `tsc` compiles them and `scripts/run-tests.ts`
runs them. They include source-level checks (every admin page and action is guarded, no secrets in tracked files). Files under test must only use relative imports (no `@/`).

## Production

| | |
|---|---|
| URL | https://trybsq.com/admin (previews at `/web/<slug>`) |
| Vercel | project `starend`, team Revenue Department (`revenuedepartment`) |
| Database | Supabase "Sales Funnel" (cjairrkqluzvquyledqo) |
| Env vars | `DATABASE_URL` (transaction pooler, 6543), `DIRECT_URL` (session, 5432), `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` = `https://trybsq.com` |

**Deploying:** push to `main` on GitHub (`thekhaledfarhad/starend`); Vercel deploys it. Changing an env
var on Vercel needs a redeploy to take effect (`NEXT_PUBLIC_*` values are baked in at build time).

**Migrations and admin accounts** use the production connection strings. Pull them,
use them, then delete the file; it contains the database password:

```bash
vercel link --project starend --scope revenuedepartment
vercel env pull .env.vercel.local --environment=production --scope revenuedepartment
node --env-file=.env.vercel.local node_modules/prisma/build/index.js migrate deploy
node --env-file=.env.vercel.local scripts/create-admin.mjs someone@trybsq.com
rm .env.vercel.local
```

Run migrations **before** merging a PR that depends on them.

Operations (environment table, health check, retention, rate limits, rollback): [OPERATIONS.md](OPERATIONS.md).

## Troubleshooting

| Problem | Fix |
|---|---|
| `Can't reach database server` | Postgres isn't running: `brew services start postgresql@17` |
| `database "redesign_preview" does not exist` | `createdb redesign_preview` |
| Build fails with a Better Auth secret error | `BETTER_AUTH_SECRET` is missing from the environment |
| Signed in but bounced back to /admin/login | `BETTER_AUTH_URL` doesn't match the URL you're browsing |
| A preview side is blank | That site blocks iframes. The Embedding panel on the edit page says which |
