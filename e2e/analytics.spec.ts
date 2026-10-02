import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { signIn } from "./helpers";

const db = () => new pg.Client({ connectionString: process.env.DATABASE_URL });
let slug = "";
let previewId = "";

test.beforeAll(async () => {
  slug = `analytics${Date.now()}`;
  previewId = randomUUID();
  const c = db();
  await c.connect();
  await c.query(
    `insert into previews (id, slug, company, "contactName", "currentUrl", "rebuildUrl", headline, lede, status, "publishedAt", "createdAt", "updatedAt")
     values ($1, $2, 'Analytics Co', 'Ann Alytics', 'http://localhost:9/', 'http://localhost:9/', 'Headline', 'Lede.', 'PUBLISHED', now(), now(), now())`,
    [previewId, slug],
  );
  await c.end();
});

test.afterAll(async () => {
  const c = db();
  await c.connect();
  await c.query(`delete from previews where id = $1`, [previewId]);
  await c.end();
});

test("a prospect's visit shows up in the dashboard and on the lead's Analytics tab without errors", async ({ browser, page }) => {
  // The prospect: opens the page, scrolls, opens the full preview area, lingers.
  const visitor = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 250) + 1}` } });
  const prospect = await visitor.newPage();
  await prospect.goto(`/web/${slug}`);
  await prospect.waitForLoadState("networkidle");
  await prospect.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await prospect.waitForTimeout(3500); // the tracker batches events every 2.5 seconds
  await visitor.close();

  const c = db();
  await c.connect();
  try {
    await expect
      .poll(async () => Number((await c.query(`select count(*) from preview_events where "previewId" = $1`, [previewId])).rows[0].count), { timeout: 15_000 })
      .toBeGreaterThan(0);
  } finally {
    await c.end();
  }

  // The admin looks at it.
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(e.message));
  await signIn(page);
  await page.goto("/admin");
  await expect(page.getByText("Analytics Co").first()).toBeVisible();
  await page.goto(`/admin/previews/${previewId}?tab=analytics`);
  await expect(page.getByRole("tabpanel")).toBeVisible();
  await expect(page.getByText(/visit/i).first()).toBeVisible();
  // with real data in the tables the page still fits the screen
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.goto("/admin");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(problems).toEqual([]);
});
