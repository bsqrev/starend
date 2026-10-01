/**
 * Adds the first preview (Guy Muller Law) as a DRAFT. Safe to re-run: an
 * existing slug is left untouched.
 *
 *   pnpm db:seed
 *
 * The findings (src/lib/data/guymuller-audit.json, which also seeds the library's Findings category) were measured on guymullerlaw.com on 2026-10-02:
 * headless Chrome at 390px (slow 4G, 4x CPU slowdown) and 1440px, all 43 pages in the sitemap
 * fetched and checked, response headers and the page source read. Points are editorial: problems
 * cost 1 to 7, strengths earn 1 to 3. The headline and lede still need rewriting before this is
 * published (the copy on the current site is strong, so "argues nothing" isn't true); see docs/NEW-PREVIEW.md.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import pg from "pg";

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Set DATABASE_URL (or DIRECT_URL) in .env first.");
  process.exit(1);
}

const guyMuller = {
  slug: "guymullerlaw",
  company: "Guy Muller Law",
  contactName: "Guy Muller",
  currentUrl: "https://guymullerlaw.com/",
  rebuildUrl: "https://guymullerlaw.vercel.app/",
  headline: "You argue cases for a living. <em>The website argues nothing.</em>",
  lede: "We rebuilt your homepage over a weekend, unasked, because the gap was too wide to ignore. It isn't a stock template. It uses your practice areas, your jurisdiction, your actual intake flow. Here's what we found while we were in there.",
  // The scored audit, measured 2 Oct 2026: see the header comment.
  findings: JSON.parse(readFileSync(new URL("../src/lib/data/guymuller-audit.json", import.meta.url), "utf8")).map(({ topic: _topic, ...finding }) => finding),
};

const db = new pg.Client({ connectionString });
await db.connect();
try {
  const result = await db.query(
    `insert into previews (id, slug, company, "contactName", "currentUrl", "rebuildUrl", headline, lede, findings, "createdAt", "updatedAt")
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, now(), now())
     on conflict (slug) do nothing`,
    [
      randomUUID(),
      guyMuller.slug,
      guyMuller.company,
      guyMuller.contactName,
      guyMuller.currentUrl,
      guyMuller.rebuildUrl,
      guyMuller.headline,
      guyMuller.lede,
      JSON.stringify(guyMuller.findings),
    ],
  );
  console.log(result.rowCount ? `Seeded draft /web/${guyMuller.slug}` : `/web/${guyMuller.slug} already exists, left unchanged`);
} finally {
  await db.end();
}
