import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("on a phone the menu opens, navigates and closes", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "the drawer only exists below 1200px");
  await signIn(page);
  await page.getByRole("button", { name: /menu|navigation|open/i }).first().click();
  await page.getByRole("link", { name: "Leads" }).first().click();
  await expect(page).toHaveURL(/\/admin\/leads$/);
  // the drawer closed itself: the page content is reachable without dismissing anything
  await expect(page.getByRole("heading", { name: "All leads" }).or(page.getByText("All leads")).first()).toBeVisible();
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(page.viewportSize()!.width);
});
