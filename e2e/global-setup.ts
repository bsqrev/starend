import { execFileSync } from "node:child_process";
import pg from "pg";
import { assertLocalDatabases } from "../src/lib/local-db";

/**
 * Makes sure the suite only ever talks to a local database (every connection string, not only DATABASE_URL), then creates the e2e admin
 * (with a password the admin "chose", so the change-password gate is out of the way).
 */
export default async function globalSetup() {
  assertLocalDatabases(process.env);
  const url = process.env.DATABASE_URL!;
  const email = process.env.E2E_ADMIN_EMAIL;
  const password = process.env.E2E_ADMIN_PASSWORD;
  if (!email || !password) throw new Error("Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD in .env");

  execFileSync("node", ["scripts/create-admin.mjs", email, "E2E Admin"], {
    env: { ...process.env, ADMIN_PASSWORD: password },
    stdio: "ignore",
  });
  const db = new pg.Client({ connectionString: url });
  await db.connect();
  try {
    await db.query(`update "user" set "mustChangePassword" = false where email = $1`, [email.toLowerCase()]);
  } finally {
    await db.end();
  }
}
