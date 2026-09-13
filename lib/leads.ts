import leads from "@/data/leads.json";
import type { Lead } from "./types";

const all = leads as Lead[];

export function getLead(slug: string): Lead | undefined {
  return all.find((l) => l.slug === slug);
}

export function allLeads(): Lead[] {
  return all;
}

/**
 * Build a full-page screenshot URL without capturing anything by hand.
 * Requires SCREENSHOTONE_KEY. Use the result as a `before.src`.
 */
export function screenshotUrl(siteUrl: string, viewportWidth = 1440): string {
  const key = process.env.SCREENSHOTONE_KEY;
  if (!key) throw new Error("SCREENSHOTONE_KEY is not set");
  const params = new URLSearchParams({
    access_key: key,
    url: siteUrl,
    full_page: "true",
    viewport_width: String(viewportWidth),
    format: "png",
    block_cookie_banners: "true",
    cache: "true",
  });
  return `https://api.screenshotone.com/take?${params}`;
}
