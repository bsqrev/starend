# Operations

Everything needed to run, watch, recover and hand over the portal. Setup for a laptop is in
[SETUP.md](SETUP.md); how the code fits together is in [ARCHITECTURE.md](ARCHITECTURE.md).

## Environment variables

Set in Vercel (Production and Preview). `NEXT_PUBLIC_*` values are baked in at build time, so changing one
needs a redeploy. Never commit real values; `.env` is gitignored and CI uses placeholders.

| Variable | Required | What it is |
|---|---|---|
| `DATABASE_URL` | yes | Runtime Postgres connection. On Supabase this is the **transaction pooler** (port 6543) |
| `DIRECT_URL` | yes in production | Session connection (port 5432), used only by migrations and the admin script |
| `BETTER_AUTH_SECRET` | yes | Signs sessions. `openssl rand -base64 32`. Rotating it signs every admin out |
| `BETTER_AUTH_URL` | yes | The portal's own origin, `https://trybsq.com`. Must match the address in the browser |
| `NEXT_PUBLIC_APP_URL` | yes | Same origin. Public links are `<this>/web/<slug>`; the embed check uses it |
| `CRON_SECRET` | yes | Bearer secret Vercel Cron sends to `/api/cron/retention`. Unset means the job refuses to run |
| `ROOT_REDIRECT_URL` | no | Where `/` and `/web` go. Default `https://brandsquare.agency` |
| `IPINFO_TOKEN` | no | Adds the visitor's network name. Sends the visitor's IP to ipinfo.io, so leave empty to keep IPs on our side |
| `DATABASE_POOL_MAX` | no | Connections per function instance, 1 to 20, default 2 |
| `RETENTION_ANONYMISE_DAYS` | no | Default 90. Visits older than this lose IP, city, region, network, visitor id, user agent, referrer |
| `RETENTION_DELETE_DAYS` | no | Default 730. Visits and their events older than this are deleted |
| `RETENTION_AUDIT_DAYS` | no | Default 365. Audit trail entries older than this are deleted |
| `RETENTION_BATCH` | no | Rows per statement for the retention job, 1 to 5000, default 500 (visits are deleted a fifth of this at a time because their events go with them). The job works in 45 second budgets and reports `complete: false` when it has more to do; the next day continues |
| `EMBED_CHECK_ALLOW_PRIVATE` | no, dev only | `true` lets the embed check reach localhost. Ignored in production |

## Health and monitoring

- **`GET /api/health`** answers `200 {"ok":true,"db":true}` when the app can reach its database and `503` when
  it cannot. It is not cached and reveals nothing else. Point an uptime monitor at it (every minute).
- **Logs** are one JSON object per line (`level`, `event`, `time`, fields). Passwords, tokens and cookies are
  redacted by key name. Useful events: `request.error` (every unhandled error, with the `digest` an admin sees on
  the error screen), `health.database_failed`, `prisma.pool_error`, `audit.write_failed`, `rate_limit.unavailable`,
  `retention.ran`, `retention.failed`. Search Vercel logs for `"level":"error"`.
- **Error screens** show a reference (the digest). Search the logs for it to find the stack.
- There is no third-party error tracker. Adding one needs an account and a DSN; `src/instrumentation.ts` is the
  single place to forward errors from.

## What is stored about visitors, and for how long

A prospect who opens `/web/<slug>` creates a visit. It holds the IP address, country, region, city, network
(optional), browser, device, referrer, an anonymous id kept in the browser, time on page, scroll depth, and
interaction events (clicks, sections read, text copied from the page, questions opened). Typed form values are never recorded.

| Data | Kept | Then |
|---|---|---|
| Identifying fields on a visit (IP, city, region, network, visitor id, user agent, referrer) | 90 days | Set to empty. The rest of the visit stays, so counts, time on page and sections read still show on the dashboard. One effect: the returning-visitor signal in a lead's heat needs the visitor id, so it only sees returns inside the 90 days |
| The visit and its events | 24 months | Deleted |
| Audit trail | 12 months | Deleted |
| Rate-limit counters | 2 days | Deleted |
| Expired sessions and verification rows | at expiry | Deleted |

The job is `GET /api/cron/retention`, run daily at 03:17 UTC by the cron in `vercel.json` (a cron entry takes effect
at the next deploy). Run it by hand with the secret:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://trybsq.com/api/cron/retention
```

**Erasure on request.** To remove one person's data, find their visits by IP or visitor id and delete them
(events go with them). Run against the production database only with approval, as in CLAUDE.md:

```sql
DELETE FROM preview_views WHERE "ipAddress" = '<ip>' OR "visitorId" = '<id>';
```

**Open item:** the prospect page has no privacy notice or consent step. See `AUDIT.md` F-24; that is a legal
decision for the business, not a code change.

## Rate limits

| What | Limit | Key |
|---|---|---|
| Sign-in | 5 per minute | client address |
| Change password (HTTP endpoint and the portal's form) | 5 per minute | client address, and per account for the form |
| Everything else Better Auth serves | 100 per minute | client address |
| Starting a visit (`POST /api/track`) | 60 per 10 minutes | client address |
| Tracking calls after the start | 600 per minute | client address |

Over the limit answers `429` with `Retry-After`. Counters live in the `rateLimit` table, so every serverless
instance agrees. The client address is read from `x-forwarded-for`, which Vercel sets itself. Behind any other
proxy that passes the header through untouched a caller could spoof it, and with no header at all every request
shares one bucket (Better Auth, which reads the address itself, treats a multi-value header as untrusted and does the same). If the limiter's database call fails (a missed migration, an outage), every limiter fails open: sign-in and tracking
keep working and a `rate_limit.unavailable` warning is logged. Apply migrations before deploying anyway.

## Releasing

1. `pnpm typecheck && pnpm lint && pnpm test && pnpm build`, and `pnpm test:e2e` against a local database.
2. If the change has a migration, apply it to production **before** the code that needs it. That touches the production
   database, so it needs explicit approval first (CLAUDE.md): pull the production connection strings as shown in
   SETUP.md, run `migrate deploy`, delete the file. Migrations here only add
   (tables, columns, indexes), so the previous code keeps working against the new schema.
3. Push to `main`; Vercel builds and deploys it.
4. Check `GET /api/health`, sign in, open a published `/web/<slug>`, look at **Activity**.

## Rollback

- **Code:** in Vercel, open Deployments, pick the last good deployment and **Promote to Production** (or run
  `vercel rollback --scope revenuedepartment`). It takes effect in seconds and needs no rebuild. Then revert the
  bad commit on `main` so the next push does not redeploy it.
- **Migrations are additive, so a code rollback needs no database rollback.** A column or table the old code
  does not know is ignored. Never edit a migration that has been applied; fix forward with a new one. If a
  migration itself is the problem, restore from the Supabase backup (below) rather than hand-editing.
- **Data:** Supabase keeps daily backups (and point-in-time recovery on paid plans). Restore into a **new**
  project, check it, then point `DATABASE_URL` and `DIRECT_URL` at it. Do not restore over production unprompted.
- **Secrets:** to rotate `BETTER_AUTH_SECRET`, change it in Vercel and redeploy; admins sign in again.
  After a suspected leak also reset every admin's password from **Admins**.
- **Cron or retention misbehaving:** remove the `crons` entry from `vercel.json` and redeploy, or unset
  `CRON_SECRET` (the job then refuses to run). It only anonymises and deletes past-cutoff rows, so a bad run
  cannot touch recent data, but a too-short `RETENTION_*` value would; check them first.

## Admin accounts

Created from the terminal with `pnpm admin:create <email> [name]`; the password it prints is temporary and the
admin must change it at first sign-in. Every user is an admin. **Admins** lists them, resets their passwords,
and **Activity** shows who did what (sign-ins, publishing, deleting, password changes, library and category edits).

## Dependencies

CI fails on a high or critical advisory in production dependencies (`pnpm audit --prod --audit-level=high`).
Transitive fixes live as `overrides` in `pnpm-workspace.yaml`, each to be removed once its parent ships the fix.
`extract-zip` (through `puppeteer-core`, used only by `pnpm capture`) has an advisory with no patched release.
