import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

const ADMIN_PAGES = ["/admin", "/admin/leads", "/admin/library", "/admin/admins", "/admin/activity", "/admin/previews/new"];

test("login page has no WCAG A/AA violations", async ({ page }) => {
  await page.goto("/admin/login");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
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
