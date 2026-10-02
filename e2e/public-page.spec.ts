import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import pg from "pg";
import { uniqueClientIp } from "./helpers";

// A published lead inserted straight into the local database, so the prospect-facing page can be tested without the admin UI.
let slug = "";
let previewId = "";
const db = () => new pg.Client({ connectionString: process.env.DATABASE_URL });

test.beforeAll(async () => {
  slug = `publicpage${Date.now()}`;
  previewId = randomUUID();
  const c = db();
  await c.connect();
  await c.query(
    `insert into previews (id, slug, company, "contactName", "currentUrl", "rebuildUrl", headline, lede, status, "publishedAt", "createdAt", "updatedAt")
     values ($1, $2, 'Public Page Co', 'Pat Prospect', 'http://localhost:9/', 'http://localhost:9/', 'A headline <em>with emphasis</em>', 'A lede.', 'PUBLISHED', now(), now(), now())`,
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

const pretendClient = () => ({ "x-forwarded-for": uniqueClientIp() });

test("the prospect page has no WCAG A/AA violations", async ({ page }) => {
  await page.context().setExtraHTTPHeaders(pretendClient());
  await page.goto(`/web/${slug}`);
  await page.waitForLoadState("networkidle");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
});

test("the prospect page fits the screen and shows the headline", async ({ page }) => {
  await page.context().setExtraHTTPHeaders(pretendClient());
  await page.goto(`/web/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("A headline");
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("opening the page records a visit with its device", async ({ page }) => {
  await page.context().setExtraHTTPHeaders(pretendClient());
  await page.goto(`/web/${slug}`);
  const c = db();
  await c.connect();
  try {
    await expect
      .poll(async () => Number((await c.query(`select count(*) from preview_views where "previewId" = $1`, [previewId])).rows[0].count), { timeout: 10_000 })
      .toBeGreaterThanOrEqual(1);
    const row = (await c.query(`select device, country from preview_views where "previewId" = $1 order by "openedAt" desc limit 1`, [previewId])).rows[0];
    expect(["desktop", "phone", "tablet"]).toContain(row.device);
  } finally {
    await c.end();
  }
});

test("the booking calendar (a third party that sets cookies) loads only when the visitor reaches it", async ({ page }) => {
  await page.context().setExtraHTTPHeaders(pretendClient());
  const calRequests: string[] = [];
  page.on("request", (req) => {
    if (/cal\.com/.test(req.url())) calRequests.push(req.url());
  });
  await page.goto(`/web/${slug}`);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1500);
  expect(calRequests, "no Cal.com request before the booking section is near").toEqual([]);

  await page.locator("[data-section=cta]").scrollIntoViewIfNeeded();
  await expect.poll(() => calRequests.length, { timeout: 15_000 }).toBeGreaterThan(0);
});
