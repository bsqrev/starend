/**
 * Adds the first preview (Guy Muller Law) as a DRAFT. Safe to re-run: an
 * existing slug is left untouched.
 *
 *   pnpm db:seed
 *
 * The findings were measured on guymullerlaw.com on 2026-09-14 (Lighthouse 12.8
 * mobile, headless-Chrome audit of all 40 pages). The headline and lede still
 * need rewriting before this is published — see docs/NEW-PREVIEW.md.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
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
  lede: "We rebuilt your homepage over a weekend, unasked, because the gap was too wide to ignore. It isn't a stock template — it uses your practice areas, your jurisdiction, your actual intake flow. Here's what we found while we were in there.",
  findings: [
    {
      metric: "1 of 40",
      label: "Pages where someone can write in",
      detail:
        "Only the contact page has a form. The homepage, all ten practice areas and the oilfield guide offer call or text only — anyone who can't talk right now has to go find that one page.",
    },
    {
      metric: "17",
      label: "Phone screens to scroll the homepage",
      detail:
        "On a standard 390px phone the homepage runs seventeen screens long. The call and text bar stays pinned, but the case for hiring you is spread across a very long scroll.",
    },
    {
      metric: "31 of 78",
      label: "Phone tap targets under 40px",
      detail:
        "Including the 23×26px menu button and a 20px-tall phone link. Apple and Google recommend roughly 44–48px so a thumb doesn't miss.",
    },
    {
      metric: "2.7s",
      label: "Main content on a mid-range phone",
      detail:
        "Google's Lighthouse mobile test puts your largest content at 2.7 seconds, past its 2.5-second 'good' mark. Most of the 240 KB page is web fonts across five typefaces.",
    },
  ],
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
  console.log(result.rowCount ? `Seeded draft /web/${guyMuller.slug}` : `/web/${guyMuller.slug} already exists — left unchanged`);
} finally {
  await db.end();
}
