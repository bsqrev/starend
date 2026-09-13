# Setup

## Prerequisites

- **Node.js 22** (20.19+ works) — `.nvmrc` pins 22
- **pnpm 10** — `corepack enable` or `npm i -g pnpm`
- **PostgreSQL 17** running locally — `brew install postgresql@17 && brew services start postgresql@17`, or Postgres.app
- Google Chrome — only for `pnpm capture`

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
pnpm admin:create you@bsq.agency "Your Name"
```

It prints a **temporary** password once. Pass it to the person privately (not in a
shared chat). When they sign in they're sent to `/admin/change-password` and can't
use the portal until they choose their own password (12+ characters).

- **Forgotten password:** run the same command again. It issues a new temporary
  password, signs that admin out everywhere, and asks them to choose a new one.
- **Changing your own password:** "Change password" in the portal header.
- To set the temporary password yourself instead of a random one:
  `ADMIN_PASSWORD='at-least-12-characters' pnpm admin:create you@bsq.agency`.

## 5. Run

```bash
pnpm dev
```

- http://localhost:3000/admin — the portal (http://localhost:3000/ redirects to brandsquare.agency)
- http://localhost:3000/web/guymullerlaw — the seeded preview, once you publish it

## Changing the database schema

1. Edit `prisma/schema.prisma`.
2. `pnpm db:migrate --name short_description` — creates `prisma/migrations/<timestamp>_short_description/`.
3. Commit the schema **and** the migration folder together.

Teammates pick it up with `pnpm db:migrate` after pulling. Never edit a migration
that has already been merged — add a new one.

## Checks

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

GitHub Actions (`.github/workflows/test.yml`) runs all four on every pull request
into `main`, plus `pnpm db:deploy` against an empty Postgres to prove the migrations
apply cleanly.

Unit tests live in `scripts/tests/*.test.ts`. There is no test framework — each
suite exports `[name, fn]` pairs, `tsc` compiles them and `scripts/run-tests.ts`
runs them. Files under test must only use relative imports (no `@/`).

## Production (not set up yet)

The domain and production database are still open decisions. When they're made:

- **Database:** a Supabase Postgres. Set `DATABASE_URL` to the **transaction pooler**
  (port 6543) and `DIRECT_URL` to the session connection (port 5432). Run
  `pnpm db:deploy` before deploying a build that needs new migrations.
- **Vercel env vars:** everything in `.env.example`, with `NEXT_PUBLIC_APP_URL` and
  `BETTER_AUTH_URL` set to the real domain and a fresh `BETTER_AUTH_SECRET`.
- **Admins:** run `pnpm admin:create` once with production `DATABASE_URL`/`DIRECT_URL`.

## Troubleshooting

| Problem | Fix |
|---|---|
| `Can't reach database server` | Postgres isn't running: `brew services start postgresql@17` |
| `database "redesign_preview" does not exist` | `createdb redesign_preview` |
| Build fails with a Better Auth secret error | `BETTER_AUTH_SECRET` is missing from the environment |
| Signed in but bounced back to /admin/login | `BETTER_AUTH_URL` doesn't match the URL you're browsing |
| A preview side is blank | That site blocks iframes — the Embedding panel on the edit page says which |
