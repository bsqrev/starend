import pg from "pg";
import { assertLocalDatabases } from "../src/lib/local-db";

/** Removes the drafts the specs create through the form (all with the contact name "Test Contact"), and nothing else. */
export default async function globalTeardown() {
  assertLocalDatabases(process.env);
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    await db.query(`delete from previews where "contactName" = 'Test Contact'`);
  } finally {
    await db.end();
  }
}
