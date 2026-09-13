-- Supabase exposes the public schema through its Data API (PostgREST) to anyone
-- holding the project's anon key. This app never uses that API — Prisma connects
-- to Postgres directly as the table owner, which RLS does not restrict. Enabling
-- RLS with no policies therefore closes the API to every table (password hashes
-- in "account", tokens in "session") without affecting the app.
ALTER TABLE "user" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "account" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "verification" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "previews" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "preview_views" ENABLE ROW LEVEL SECURITY;

-- Prisma's own bookkeeping table. It doesn't exist in the shadow database that
-- `prisma migrate dev` replays migrations into, hence the guard.
DO $$
BEGIN
  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
  END IF;
END
$$;
