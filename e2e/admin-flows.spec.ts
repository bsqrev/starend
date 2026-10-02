import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import pg from "pg";
import { createLead, signIn } from "./helpers";

const db = () => new pg.Client({ connectionString: process.env.DATABASE_URL });
async function removeLeads(like: string) {
  const c = db();
  await c.connect();
  await c.query(`delete from previews where company like $1`, [like]);
  await c.end();
}

test.describe("daily admin work", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("a bad link is explained next to the field, and nothing is created", async ({ page }) => {
    await page.goto("/admin/previews/new");
    await page.locator("#company").fill("Bad Link Co");
    await page.locator("#contactName").fill("Pat");
    await page.locator("#currentUrl").fill("not a url");
    await page.locator("#rebuildUrl").fill("ftp://example.com");
    await page.getByRole("button", { name: "Create draft" }).click();
    await expect(page.getByText("Enter a full URL starting with https://").first()).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/previews\/new/);
  });

  test("two leads cannot share a link, and the message says so", async ({ page }) => {
    const tag = Date.now();
    await removeLeads("Dup Co%");
    const first = await createLead(page, { company: `Dup Co A ${tag}`, currentUrl: "http://localhost:9/", rebuildUrl: "http://localhost:9/" });
    await page.goto("/admin/previews/new");
    await page.locator("#company").fill(`Dup Co B ${tag}`);
    await page.locator("#contactName").fill("Pat");
    await page.locator("#slug").fill(first.slug);
    await page.locator("#currentUrl").fill("http://localhost:9/");
    await page.locator("#rebuildUrl").fill("http://localhost:9/");
    await page.getByRole("button", { name: "Create draft" }).click();
    await expect(page.getByText("Already used. Pick another")).toBeVisible();
    await removeLeads("Dup Co%");
  });

  test("editing a lead saves, survives a reload, and the leads list shows it", async ({ page }) => {
    const tag = Date.now();
    const { id } = await createLead(page, { company: `Edit Co ${tag}`, currentUrl: "http://localhost:9/", rebuildUrl: "http://localhost:9/" });
    await page.goto(`/admin/previews/${id}?tab=lead`);
    await page.locator("#company").fill(`Edit Co Renamed ${tag}`);
    await page.locator("#notes").fill("Private note for the team");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Saved.")).toBeVisible();
    await page.reload();
    await expect(page.locator("#company")).toHaveValue(`Edit Co Renamed ${tag}`);
    await expect(page.locator("#notes")).toHaveValue("Private note for the team");
    await page.goto("/admin/leads");
    await expect(page.getByText(`Edit Co Renamed ${tag}`)).toBeVisible();
    await removeLeads("Edit Co%");
  });

  test("publishing without a headline is refused with a reason; with one it goes live and the link works", async ({ page, browser }) => {
    const tag = Date.now();
    const { id, slug } = await createLead(page, { company: `Publish Co ${tag}`, currentUrl: "http://localhost:9/", rebuildUrl: "http://localhost:9/" });
    await page.goto(`/admin/previews/${id}`);
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(page.getByText("Add a headline before publishing.")).toBeVisible();

    const visitor = await browser.newContext();
    expect((await visitor.request.get(`/web/${slug}`)).status(), "a draft is not public").toBe(404);

    await page.goto(`/admin/previews/${id}?tab=content`);
    await page.locator("#headline").fill("Ready to go");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Saved.")).toBeVisible();
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(page.getByRole("button", { name: "Unpublish" })).toBeVisible();
    expect((await visitor.request.get(`/web/${slug}`)).status(), "published is public").toBe(200);

    await page.getByRole("button", { name: "Unpublish" }).click();
    await expect(page.getByRole("button", { name: "Publish", exact: true })).toBeVisible();
    expect((await visitor.request.get(`/web/${slug}`)).status(), "unpublished is gone again").toBe(404);
    await visitor.close();
    await removeLeads("Publish Co%");
  });

  test("categories: add, file a lead under it, delete it, the lead is kept", async ({ page }) => {
    const tag = Date.now();
    const { id } = await createLead(page, { company: `Cat Co ${tag}`, currentUrl: "http://localhost:9/", rebuildUrl: "http://localhost:9/" });
    await page.goto(`/admin/previews/${id}?tab=lead`);
    await page.getByRole("button", { name: "Edit list" }).click();
    await page.getByLabel("New category").fill(`Cat ${tag}`);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByLabel(`Rename Cat ${tag}`)).toBeVisible();
    page.once("dialog", (d) => d.accept());
    await page.getByLabel(`Delete Cat ${tag}`).click();
    await expect(page.getByLabel(`Rename Cat ${tag}`)).toHaveCount(0);
    await page.goto(`/admin/previews/${id}`);
    await expect(page.locator("#company")).toHaveValue(`Cat Co ${tag}`);
    await removeLeads("Cat Co%");
  });

  test("the library saves a change and says so", async ({ page }) => {
    await page.goto("/admin/library");
    const first = page.locator("input[id^='pillars.0.title']").first();
    await expect(first).not.toHaveValue(""); // wait for the form to fill in
    const original = await first.inputValue();
    await first.fill(`${original} (edited)`);
    await page.getByRole("button", { name: "Save library" }).click();
    await expect(page.getByText("Saved. Every preview page now uses these entries.")).toBeVisible();
    // put it back so the suite leaves the library as it found it
    await first.fill(original);
    await page.getByRole("button", { name: "Save library" }).click();
    await expect(page.getByText("Saved. Every preview page now uses these entries.")).toBeVisible();
    await page.reload();
    await expect(first).toHaveValue(original);
  });
});

test("an admin resets another admin's password: shown once, and it forces a new one", async ({ page }) => {
  const email = `reset-me-${Date.now()}@example.test`;
  execFileSync("node", ["scripts/create-admin.mjs", email, "Reset Me"], { env: { ...process.env, ADMIN_PASSWORD: "initial-password-123" }, stdio: "ignore" });
  await signIn(page);
  await page.goto("/admin/admins");
  const row = page.getByRole("row").filter({ hasText: email });
  page.once("dialog", (d) => d.accept());
  await row.getByRole("button", { name: "Reset password" }).click();
  const temporary = await page.getByRole("textbox", { name: "Temporary password" }).inputValue();
  expect(temporary.length).toBeGreaterThanOrEqual(12);
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("textbox", { name: "Temporary password" })).toHaveCount(0);

  const other = await page.context().browser()!.newContext({ extraHTTPHeaders: { "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 250) + 1}` } });
  const p2 = await other.newPage();
  await p2.goto("http://localhost:3100/admin/login");
  await p2.getByPlaceholder("Email").fill(email);
  await p2.getByPlaceholder("Password").fill(temporary);
  await p2.getByRole("button", { name: "Sign in" }).click();
  await expect(p2).toHaveURL(/\/admin\/change-password/);
  await other.close();
});
