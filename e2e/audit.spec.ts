import { expect, test } from "@playwright/test";
import pg from "pg";
import { createLead, signIn, uniqueClientIp } from "./helpers";

test("publishing and deleting a lead leave an audit trail an admin can read", async ({ page }) => {
  await signIn(page);
  const company = `Audit Trail Co ${Date.now()}`;
  const { id } = await createLead(page, { company, currentUrl: "http://localhost:9/", rebuildUrl: "http://localhost:9/" });

  await page.goto(`/admin/previews/${id}?tab=content`);
  await page.locator("#headline").fill("A headline so it can be published");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByRole("button", { name: "Unpublish" })).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete lead" }).click();
  await expect(page).toHaveURL(/\/admin\/leads$/);

  await page.goto("/admin/activity");
  const rows = page.getByRole("row").filter({ hasText: company });
  await expect(rows.filter({ hasText: "Lead created" })).toHaveCount(1);
  await expect(rows.filter({ hasText: "Lead published" })).toHaveCount(1);
  await expect(rows.filter({ hasText: "Lead deleted" })).toHaveCount(1);
  await expect(rows.first()).toContainText(process.env.E2E_ADMIN_EMAIL!);
});

test("sign-ins are recorded too", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/activity");
  await expect(page.getByRole("row").filter({ hasText: "Signed in" }).first()).toBeVisible();
});

test("the activity page needs a session", async ({ page }) => {
  await page.goto("/admin/activity");
  await expect(page).toHaveURL(/\/admin\/login/);
});

test("the audit trail keeps the admin's full address, not the /64 the limiter counts", async ({ page }) => {
  const address = `2001:db8:${Math.floor(Math.random() * 0xffff).toString(16)}:${Math.floor(Math.random() * 0xffff).toString(16)}:1:2:3:4`;
  await signIn(page, address);
  const company = `Audit Address ${Date.now()}`;
  const { id } = await createLead(page, { company, currentUrl: "http://localhost:9/", rebuildUrl: "http://localhost:9/" });
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    const signedIn = await c.query(`select "ipAddress" from audit_log where "actorEmail" = $1 and action = 'auth.signed_in' order by "createdAt" desc limit 1`, [process.env.E2E_ADMIN_EMAIL!.toLowerCase()]);
    const created = await c.query(`select "ipAddress" from audit_log where "targetId" = $1 and action = 'lead.created'`, [id]);
    expect(signedIn.rows[0]?.ipAddress).toBe(address);
    expect(created.rows[0]?.ipAddress).toBe(address);
  } finally {
    await c.end();
  }
}); 
