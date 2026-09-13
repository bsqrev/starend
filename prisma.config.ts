import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrations need a session-level connection (advisory locks, prepared
// statements). Supabase's transaction pooler on port 6543 supports neither, so
// the CLI uses DIRECT_URL, or the same pooler host on session port 5432.
// The runtime client (src/lib/prisma.ts) keeps using DATABASE_URL.
function migrationUrl() {
  const explicit = process.env["DIRECT_URL"];
  if (explicit) return explicit;
  return process.env["DATABASE_URL"]?.replace(":6543", ":5432");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: migrationUrl() },
});
