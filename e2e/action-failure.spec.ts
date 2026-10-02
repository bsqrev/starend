import { expect, test } from "@playwright/test";
import { createLead, signIn } from "./helpers";

test("when saving fails to reach the server the form stays, with its edits and a clear message", async ({ page }) => {
  await signIn(page);
  const { id } = await createLead(page, { company: `Offline Co ${Date.now()}`, currentUrl: "http://localhost:9/", rebuildUrl: "http://localhost:9/" });
  await page.goto(`/admin/previews/${id}?tab=lead`);
  await page.locator("#notes").fill("Typed while the connection dropped");

  // A server action is a POST carrying a Next-Action header: drop those on the floor.
  await page.route("**/*", (route) => (route.request().headers()["next-action"] ? route.abort("failed") : route.continue()));
  await page.getByRole("button", { name: "Save changes" }).click();

  await expect(page.getByText(/Couldn’t reach the server, so we can’t be sure this was saved/)).toBeVisible();
  await expect(page.getByText("Something went wrong")).toHaveCount(0);
  await expect(page.locator("#notes")).toHaveValue("Typed while the connection dropped");

  // Back online: the same click now works.
  await page.unroute("**/*");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
});
