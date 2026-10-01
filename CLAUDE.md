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
- **Tests:** `scripts/tests/*.test.ts`, compiled by `tsc`. Files they import must use
  relative imports only.
