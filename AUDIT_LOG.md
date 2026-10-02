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
