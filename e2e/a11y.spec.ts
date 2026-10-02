import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import pg from "pg";
import { createLead, signIn } from "./helpers";

const ADMIN_PAGES = ["/admin", "/admin/leads", "/admin/library", "/admin/admins", "/admin/activity", "/admin/previews/new", "/admin/change-password"];

test("login page has no WCAG A/AA violations", async ({ page }) => {
  await page.goto("/admin/login");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
});

test("the public 404 has no WCAG A/AA violations", async ({ page }) => {
  await page.goto("/web/no-such-lead");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
});

test("every tab of a lead has no WCAG A/AA violations", async ({ page }) => {
  await signIn(page);
  const company = `A11y Tabs ${Date.now()}`;
  const { id } = await createLead(page, { company, currentUrl: "http://localhost:9/", rebuildUrl: "http://localhost:9/" });
  const found: string[] = [];
  for (const tab of ["lead", "links", "content", "analytics"]) {
    await page.goto(`/admin/previews/${id}?tab=${tab}`);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    for (const v of results.violations) found.push(`${tab} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`);
  }
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  await c.query(`delete from previews where id = $1`, [id]);
  await c.end();
  expect(found).toEqual([]);
});

test("admin pages have no WCAG A/AA violations", async ({ page }) => {
  await signIn(page);
  const found: string[] = [];
  for (const path of ADMIN_PAGES) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    for (const v of results.violations) found.push(`${path} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`);
  }
  expect(found).toEqual([]);
});
