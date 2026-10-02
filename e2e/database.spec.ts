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

test("the dashboard's and the retention job's date-range queries have an index to use", async () => {
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    const { rows } = await db.query(`select tablename, indexdef from pg_indexes where schemaname = 'public'`);
    const hasLeading = (table: string, column: string) =>
      rows.some((r) => r.tablename === table && new RegExp(`\\("${column}"[,)]`).test(r.indexdef));
    expect(hasLeading("preview_views", "openedAt"), "preview_views(openedAt)").toBe(true);
    expect(hasLeading("preview_events", "createdAt"), "preview_events(createdAt)").toBe(true);
  } finally {
    await db.end();
  }
});
