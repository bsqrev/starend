import { expect, test } from "@playwright/test";
import pg from "pg";

test("every table has row-level security enabled (Supabase exposes the public schema otherwise)", async () => {
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    const { rows } = await db.query(
      `select c.relname as table from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity order by 1`,
    );
    expect(rows.map((r) => r.table)).toEqual([]);
  } finally {
    await db.end();
  }
});
