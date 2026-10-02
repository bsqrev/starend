import { expect, test, type Page } from "@playwright/test";
import { createLead, signIn } from "./helpers";

/** The page must never be wider than the screen: no sideways scrolling, and sticky bars stay on screen. */
async function expectNoSidewaysScroll(page: Page, label: string) {
  const width = page.viewportSize()!.width;
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth, `${label} is ${scrollWidth}px wide in a ${width}px screen`).toBeLessThanOrEqual(width);
}

test("no admin page scrolls sideways", async ({ page }) => {
  await signIn(page);
  for (const path of ["/admin", "/admin/leads", "/admin/library", "/admin/admins", "/admin/activity", "/admin/previews/new"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expectNoSidewaysScroll(page, path);
  }
});

test("every tab of a lead fits the screen", async ({ page }) => {
  await signIn(page);
  const { id } = await createLead(page, { company: `Layout Co ${Date.now()}`, currentUrl: "http://localhost:9/", rebuildUrl: "http://localhost:9/" });
  for (const tab of ["lead", "links", "content", "analytics"]) {
    await page.goto(`/admin/previews/${id}?tab=${tab}`);
    await page.waitForLoadState("networkidle");
    await expectNoSidewaysScroll(page, `lead tab ${tab}`);
  }
});
