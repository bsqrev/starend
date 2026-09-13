# CLAUDE.md

Brandsquare's redesign-preview portal. Read README.md and docs/ARCHITECTURE.md first.

## Commands

```bash
pnpm dev | pnpm typecheck | pnpm lint | pnpm test | pnpm build
pnpm db:migrate          # after editing prisma/schema.prisma; commit the migration folder
pnpm admin:create <email> [name]
```

pnpm only — don't add a package-lock.json.

## Rules

- **Databases:** only the local Postgres in `.env` without asking. Never connect to,
  migrate, or seed a Supabase or other hosted database without explicit approval.
- **Deploys:** don't deploy. When asked to, use the Vercel scope the user names —
  never `brandsquare-systems` for this project.
- **GitHub:** the repo is `thekhaledfarhad/redesign-preview`. Work on a branch and open a PR.
- **Auth:** every admin page and server action calls `requireAdmin()` first.
  Middleware is only a cookie-presence redirect.
- **Findings and pitch copy** must come from measurements of the lead's real site.
  Never invent numbers.
- **Styling:** the portal uses `ev-*` tokens (Evacor v1.3, weights ≤ 500, 3–8px radii).
  The prospect-facing page uses `paper/ink/moss/gold/dust/rule`. Don't mix them.
- **New tables:** add `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` in the same migration
  (Supabase exposes the public schema through its Data API otherwise).
- **Tests:** `scripts/tests/*.test.ts`, compiled by `tsc`. Files they import must use
  relative imports only.
