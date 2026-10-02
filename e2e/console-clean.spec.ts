import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { signIn } from "./helpers";

// Our own pages should load without console errors, warnings or failed requests to our own origin.
// (Third-party frames, such as the lead's site or Cal.com, log their own noise and are out of our hands.)

test("the portal and the prospect page load without console noise from our own code", async ({ page }) => {
  const origin = new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3100").origin;
  const base = `http://localhost:${process.env.E2E_PORT ?? 3100}`;
  const noise: string[] = [];
  page.on("console", (m) => {
    const url = m.location().url;
    if (["error", "warning"].includes(m.type()) && (url.startsWith(base) || url === "" || url.startsWith(origin))) noise.push(`${m.type()}: ${m.text().slice(0, 140)}`);
  });
  page.on("pageerror", (e) => noise.push(`pageerror: ${e.message.slice(0, 140)}`));
  page.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400 && !r.url().includes("/api/auth/") && !r.url().includes("favicon")) noise.push(`${r.status()} ${r.url().replace(base, "")}`);
  });

  const slug = `console${Date.now()}`;
  const id = randomUUID();
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  await c.query(
    `insert into previews (id, slug, company, "contactName", "currentUrl", "rebuildUrl", headline, status, "publishedAt", "createdAt", "updatedAt")
     values ($1, $2, 'Console Co', 'Pat', 'http://localhost:9/', 'http://localhost:9/', 'Headline', 'PUBLISHED', now(), now(), now())`,
    [id, slug],
  );
  try {
    await signIn(page);
    for (const path of ["/admin", "/admin/leads", "/admin/library", "/admin/admins", "/admin/activity", "/admin/previews/new", `/admin/previews/${id}?tab=lead`, `/admin/previews/${id}?tab=analytics`, `/admin/view/${id}`]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
    }
    await page.goto(`/web/${slug}`);
    await page.waitForLoadState("networkidle");
  } finally {
    await c.query(`delete from previews where id = $1`, [id]);
    await c.end();
  }
  // A frame that cannot load (the leads' placeholder sites point at a closed local port) is expected to log; ignore those.
  const ours = noise.filter((line) => !/localhost:9|ERR_CONNECTION_REFUSED|Failed to load resource: net::ERR_/.test(line));
  expect(ours).toEqual([]);
});
