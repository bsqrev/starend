import { expect, type Page } from "@playwright/test";

export async function signIn(page: Page) {
  // Better Auth throttles sign-in per client address (5 a minute). Without a header every browser test would
  // share one bucket, so each sign-in gets its own pretend address, as separate people would on a real host.
  const ip = `198.51.100.${Math.floor(Math.random() * 250) + 1}`;
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": ip });
  await page.goto("/admin/login");
  await page.getByPlaceholder("Email").fill(process.env.E2E_ADMIN_EMAIL!);
  await page.getByPlaceholder("Password").fill(process.env.E2E_ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

/** Creates a draft lead through the form and returns its admin id and slug. */
export async function createLead(page: Page, opts: { company: string; currentUrl: string; rebuildUrl: string }) {
  await page.goto("/admin/previews/new");
  await page.locator("#company").fill(opts.company);
  await page.locator("#contactName").fill("Test Contact");
  await page.locator("#currentUrl").fill(opts.currentUrl);
  await page.locator("#rebuildUrl").fill(opts.rebuildUrl);
  const slug = await page.locator("#slug").inputValue();
  await page.getByRole("button", { name: "Create draft" }).click();
  await page.waitForURL(/\/admin\/previews\/(?!new)[^/?]+/, { timeout: 30_000 });
  const id = new URL(page.url()).pathname.split("/").pop()!;
  return { id, slug };
}
