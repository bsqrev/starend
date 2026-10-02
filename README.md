# Redesign Preview

Brandsquare's internal portal for pitching website rebuilds. An admin pastes two
links (the lead's current website and our rebuild on Vercel) and publishes a
page where the prospect drags a divider between the two, both sites live and
interactive, followed by findings, why the rebuild is better, proof,
the offer, FAQ and a booking link. Every visit is tracked: time per section, scroll depth,
where they stopped and what they clicked.

```
Admin portal     trybsq.com/admin            login required, admins only
Public preview   trybsq.com/web/<slug>       e.g. /web/guymullerlaw, published previews only
Bare domain      trybsq.com, trybsq.com/web  redirect to brandsquare.agency
```

There is no client login. Prospects only ever open their `/web/<slug>` link.

> **Status:** phase 1 (portal, publishing, open tracking) is live at
> **https://trybsq.com/admin**. Production setup: [docs/SETUP.md](docs/SETUP.md#production).

## Stack

The same stack as the other Brandsquare apps (erp.bsq.ltd, chat.bsq.ltd):

| | |
|---|---|
| Framework | Next.js 15 (App Router, `src/`), React 19, TypeScript |
| Database | Postgres via Prisma 7 + `@prisma/adapter-pg` (Supabase in production) |
| Auth | Better Auth, email + password, sign-up disabled |
| UI | Tailwind CSS 4, the Evacor design system v2.15 (vendored tokens, shell and components), lucide icons |
| Forms | react-hook-form + zod 4 |
| Tooling | pnpm 10, GitHub Actions, Vercel (`bom1`) |

## Quick start

```bash
pnpm install
cp .env.example .env        # then fill it in, see docs/SETUP.md
pnpm db:migrate
pnpm db:seed
pnpm admin:create you@trybsq.com "Your Name"
pnpm dev
```

Open http://localhost:3000/admin and sign in with the password the last command printed.
Full instructions: **[docs/SETUP.md](docs/SETUP.md)**.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Run the app locally |
| `pnpm build` | `prisma generate` + production build |
| `pnpm typecheck` / `pnpm lint` / `pnpm test` | Checks CI runs on every PR (lint allows no warnings) |
| `pnpm test:e2e` | Playwright browser tests, local database only |
| `pnpm db:migrate` | Apply migrations locally; create a new one after editing `prisma/schema.prisma` |
| `pnpm db:deploy` | Apply committed migrations to a deployed database |
| `pnpm db:seed` | Add the Guy Muller Law example as a draft |
| `pnpm admin:create <email> [name]` | Create an admin, or reset their password |
| `pnpm capture -- <name> <url>` | Full-page screenshot with local Chrome, for sites that block embedding |

## Layout

```
prisma/                 schema + migrations
scripts/                admin/seed/capture scripts, unit tests
src/app/admin/          portal: login, dashboard, create/edit, draft view, server actions
src/app/web/[slug]/     public preview page
src/app/api/            Better Auth handler, open tracking, health check, retention cron
e2e/                    Playwright browser tests
src/components/preview/ the prospect-facing page and the compare frame
src/components/admin/   portal components
src/components/ui/      design-system primitives
src/lib/                prisma, auth, validation, embed check, helpers
```

## Docs

- [docs/SETUP.md](docs/SETUP.md): local setup, environment, migrations, CI
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): routes, data model, auth, decisions
- [docs/OPERATIONS.md](docs/OPERATIONS.md): environment variables, health, retention, rate limits, releasing, rollback
- [docs/NEW-PREVIEW.md](docs/NEW-PREVIEW.md): the checklist for making and sending a preview
- [CLAUDE.md](CLAUDE.md): rules for AI coding agents working in this repo
