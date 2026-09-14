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
- **Deploys:** don't deploy. When asked to, use the Vercel scope the user names,
  never `brandsquare-systems` for this project.
- **GitHub:** the repo is `thekhaledfarhad/starend` (renamed from `redesign-preview`). Work on a branch and open a PR.
- **Auth:** every admin page and server action calls `requireAdmin()` first.
  Middleware is only a cookie-presence redirect.
- **Findings, scorecard and pitch copy** must come from measurements of the lead's real
  site (and our rebuild, measured the same day). Never invent numbers.
- **Library sample entries** (`sample: true`) render only in the admin draft view, never on
  `/web/<slug>`. Keep that filter in `visibleLibrary()`; don't publish filler to prospects.
- **Styling:** the portal uses `ev-*` tokens (Evacor v1.3, weights ≤ 500, 3–8px radii).
  The prospect-facing page uses `bsq-*` tokens: the careers.bsq.agency system (near-black,
  mint `#7ae7cf` accent, glass cards, Inter Display). Don't mix them.
- **Page sections** are fixed and ordered in `src/lib/sections.ts`. A new section needs a key
  there (tracking validates against it) and a `data-section` block on the page.
- **Copy:** no em dashes and no arrow characters in UI text or docs.
- **New tables:** add `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` in the same migration
  (Supabase exposes the public schema through its Data API otherwise).
- **Tests:** `scripts/tests/*.test.ts`, compiled by `tsc`. Files they import must use
  relative imports only.
