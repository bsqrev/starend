import { expect, type Page } from "@playwright/test";

/** Where the suite's own dev server listens (playwright.config.ts). */
export const APP_ORIGIN = `http://localhost:${process.env.E2E_PORT ?? 3100}`;

/**
 * A pretend client address no other test or earlier run has used: limits are counted per address for up to ten
 * minutes, so reusing one from a small pool made tests collide. IPv6 in the documentation range (2001:db8::/32),
 * 32 random bits in the /64 the limiter keys on.
 */
export function uniqueClientIp(): string {
  const group = () => Math.floor(Math.random() * 0xffff).toString(16);
  return `2001:db8:${group()}:${group()}::1`;
}

export async function signIn(page: Page, clientIp: string = uniqueClientIp()) {
  // Better Auth throttles sign-in per client address (5 a minute). Without a header every browser test would
  // share one bucket, so each sign-in gets its own pretend address, as separate people would on a real host.
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": clientIp });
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
