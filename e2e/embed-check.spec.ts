import { expect, test } from "@playwright/test";
import { createLead, signIn } from "./helpers";

test("the embed check will not fetch private addresses for an admin", async ({ page }) => {
  await signIn(page);
  const company = `Ssrf Probe ${Date.now()}`;
  const { id } = await createLead(page, {
    company,
    currentUrl: "http://169.254.169.254/latest/meta-data/",
    rebuildUrl: "http://localhost:9/",
  });
  await page.goto(`/admin/previews/${id}?tab=links`);
  await expect(page.getByText("Not checked: that address is on a private network").first()).toBeVisible();
});
