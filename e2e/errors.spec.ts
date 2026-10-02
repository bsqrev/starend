import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("an unknown public link is a calm 404, not the framework default", async ({ page }) => {
  const res = await page.goto("/web/no-such-lead");
  expect(res?.status()).toBe(404);
  await expect(page.getByText("This page isn’t available")).toBeVisible();
  await expect(page.getByText("This page could not be found.")).toHaveCount(0);
});

test("an unknown admin lead stays inside the portal shell", async ({ page }) => {
  await signIn(page);
  // No status assertion: the portal streams behind loading.tsx, so the status line is sent before the lookup finishes.
  await page.goto("/admin/previews/does-not-exist");
  await expect(page.getByText("This page isn’t available")).toBeVisible();
  await expect(page.getByRole("link", { name: "Leads" }).first()).toBeVisible();
});
