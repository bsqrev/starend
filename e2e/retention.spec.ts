import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import pg from "pg";

const SECRET = "e2e-placeholder-cron-secret";

test("the retention job refuses callers without the secret", async ({ request }) => {
  expect((await request.get("/api/cron/retention")).status()).toBe(401);
  expect((await request.get("/api/cron/retention", { headers: { authorization: "Bearer wrong" } })).status()).toBe(401);
});

test("old visits lose their personal details, very old ones go, recent ones are untouched", async ({ request }) => {
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  const slug = `retention${Date.now()}`;
  const previewId = randomUUID();
  const ids = { recent: randomUUID(), old: randomUUID(), ancient: randomUUID() };
  try {
    await db.query(
      `insert into previews (id, slug, company, "contactName", "currentUrl", "rebuildUrl", "createdAt", "updatedAt") values ($1, $2, 'Retention Co', 'T', 'https://a.test', 'https://b.test', now(), now())`,
      [previewId, slug],
    );
    for (const [name, days] of [["recent", 5], ["old", 120], ["ancient", 800]] as const) {
      await db.query(
        `insert into preview_views (id, "previewId", "openedAt", "ipAddress", city, network, "visitorId", "userAgent", referer, country, device)
         values ($1, $2, now() - ($3 || ' days')::interval, '203.0.113.5', 'Berlin', 'Acme GmbH', 'visitor-abc', 'UA', 'https://ref.test', 'DE', 'desktop')`,
        [ids[name], previewId, String(days)],
      );
    }
    // More rows than one batch (the dev server runs with RETENTION_BATCH=2), so the batching loop has to go round again.
    for (let i = 0; i < 5; i++) {
      for (const days of [120, 800]) {
        await db.query(
          `insert into preview_views (id, "previewId", "openedAt", "ipAddress", "visitorId") values ($1, $2, now() - ($3 || ' days')::interval, '203.0.113.9', 'bulk')`,
          [randomUUID(), previewId, String(days)],
        );
      }
    }
    await db.query(`insert into "rateLimit" (id, key, count, "lastRequest") values ($1, $2, 3, $3)`, [randomUUID(), `app:test:${slug}`, Date.now() - 5 * 86_400_000]);
    await db.query(`insert into audit_log (id, "createdAt", "actorEmail", action) values ($1, now() - interval '400 days', 'old@example.test', 'auth.signed_in')`, [randomUUID()]);

    const res = await request.get("/api/cron/retention", { headers: { authorization: `Bearer ${SECRET}` } });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.visitsDeleted).toBeGreaterThanOrEqual(1);
    expect(body.visitsAnonymised).toBeGreaterThanOrEqual(1);

    const rows = (await db.query(`select id, "ipAddress", city, network, "visitorId", "userAgent", referer, country, device from preview_views where "previewId" = $1`, [previewId])).rows;
    const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
    expect(byId[ids.ancient]).toBeUndefined();
    expect(byId[ids.old]).toMatchObject({ ipAddress: null, city: null, network: null, visitorId: null, userAgent: null, referer: null, country: "DE", device: "desktop" });
    expect(rows.filter((r) => r.visitorId === "bulk"), "all five old bulk visits were anonymised and all five ancient ones deleted").toEqual([]);
    expect(body.complete).toBe(true);
    expect(byId[ids.recent]).toMatchObject({ ipAddress: "203.0.113.5", city: "Berlin", visitorId: "visitor-abc" });

    expect((await db.query(`select 1 from "rateLimit" where key = $1`, [`app:test:${slug}`])).rowCount).toBe(0);
    expect((await db.query(`select 1 from audit_log where "actorEmail" = 'old@example.test'`)).rowCount).toBe(0);
  } finally {
    await db.query(`delete from previews where id = $1`, [previewId]);
    await db.end();
  }
});
