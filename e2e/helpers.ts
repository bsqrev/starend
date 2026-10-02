import { expect, type Page } from "@playwright/test";

export async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page.getByPlaceholder("Email").fill(process.env.E2E_ADMIN_EMAIL!);
  await page.getByPlaceholder("Password").fill(process.env.E2E_ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
