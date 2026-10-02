import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

const ROUTES = [
  "/admin",
  "/admin/leads",
  "/admin/library",
  "/admin/admins",
  "/admin/activity",
  "/admin/previews/new",
  "/admin/previews/some-id",
  "/admin/view/some-id",
  "/admin/change-password",
];

test("signed out, every admin route sends you to the sign-in page", async ({ page }) => {
  for (const route of ROUTES) {
    await page.goto(route);
    await expect(page, route).toHaveURL(/\/admin\/login/);
  }
});

test("a wrong password gets a clear message, not a crash", async ({ page }) => {
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 250) + 1}` });
  await page.goto("/admin/login");
  await page.getByPlaceholder("Email").fill(process.env.E2E_ADMIN_EMAIL!);
  await page.getByPlaceholder("Password").fill("definitely-not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Wrong email or password.")).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/login/);
});

test("sign-up is closed", async ({ request }) => {
  const res = await request.post("/api/auth/sign-up/email", {
    headers: { origin: "http://localhost:3100" },
    data: { email: "intruder@example.test", password: "a-long-enough-password", name: "Intruder" },
  });
  expect(res.status()).toBe(403);
});

test("first-time admin: a temporary password must be replaced before anything else", async ({ page }) => {
  const email = `first-time-${Date.now()}@example.test`;
  const temporary = "temporary-password-123";
  execFileSync("node", ["scripts/create-admin.mjs", email, "First Timer"], { env: { ...process.env, ADMIN_PASSWORD: temporary }, stdio: "ignore" });

  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 250) + 1}` });
  await page.goto("/admin/login");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password").fill(temporary);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/change-password/);

  // The portal stays shut until the password is changed.
  await page.goto("/admin/leads");
  await expect(page).toHaveURL(/\/admin\/change-password/);

  // Mismatched confirmation is caught before anything is sent.
  await page.getByLabel("Current password").fill(temporary);
  await page.getByLabel("New password", { exact: true }).fill("a-brand-new-password-1");
  await page.getByLabel("Confirm new password").fill("something-else-entirely-2");
  await page.getByRole("button", { name: /change password|save|update/i }).click();
  await expect(page.getByText("Doesn't match the new password")).toBeVisible();

  await page.getByLabel("Confirm new password").fill("a-brand-new-password-1");
  await page.getByRole("button", { name: /change password|save|update/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByText(/Good (morning|afternoon|evening)/)).toBeVisible();
});

test("sign out ends the session", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: /^Account: / }).click();
  await page.getByRole("menuitem", { name: /sign out/i }).click();
  await expect(page).toHaveURL(/\/admin\/login/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
});

test("guessing the current password through the change-password form is throttled", async ({ page }) => {
  const email = `guesser-${Date.now()}@example.test`;
  execFileSync("node", ["scripts/create-admin.mjs", email, "Guesser"], { env: { ...process.env, ADMIN_PASSWORD: "temporary-password-123" }, stdio: "ignore" });
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 250) + 1}` });
  await page.goto("/admin/login");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password").fill("temporary-password-123");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/change-password/);

  let throttled = false;
  for (let i = 0; i < 9 && !throttled; i++) {
    await page.getByLabel("Current password").fill(`wrong-guess-${i}-xxxxxxxx`);
    await page.getByLabel("New password", { exact: true }).fill("a-brand-new-password-1");
    await page.getByLabel("Confirm new password").fill("a-brand-new-password-1");
    await page.getByRole("button", { name: /change password|save|update/i }).click();
    await expect(page.getByText(/incorrect|too many/i).first()).toBeVisible();
    throttled = await page.getByText(/too many attempts/i).first().isVisible();
  }
  expect(throttled, "a sixth guess inside a minute is refused").toBe(true);
});
