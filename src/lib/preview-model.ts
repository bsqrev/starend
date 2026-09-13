import type { Preview } from "@prisma/client";
import { z } from "zod";
import { renderHeadline } from "./headline";
import { findingSchema, type Finding, type PreviewInput } from "./validation/preview";

export type Side = { kind: "live"; url: string } | { kind: "image"; src: string };

/** Everything the public preview page needs, with no database types. */
export type PreviewModel = {
  slug: string;
  company: string;
  contactName: string;
  domain: string;
  before: Side;
  after: Side;
  headlineHtml: string;
  lede: string;
  findings: Finding[];
  turnaround: string;
  calLink: string;
};

export function displayDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function parseFindings(value: unknown): Finding[] {
  const parsed = z.array(findingSchema).safeParse(value);
  return parsed.success ? parsed.data : [];
}

export function toPreviewModel(p: Preview): PreviewModel {
  return {
    slug: p.slug,
    company: p.company,
    contactName: p.contactName,
    domain: displayDomain(p.currentUrl),
    before:
      p.beforeKind === "IMAGE" && p.beforeImageUrl
        ? { kind: "image", src: p.beforeImageUrl }
        : { kind: "live", url: p.currentUrl },
    after: { kind: "live", url: p.rebuildUrl },
    headlineHtml: renderHeadline(p.headline),
    lede: p.lede,
    findings: parseFindings(p.findings),
    turnaround: p.turnaround,
    calLink: p.calLink,
  };
}

export function toFormValues(p: Preview): PreviewInput {
  return {
    company: p.company,
    contactName: p.contactName,
    slug: p.slug,
    currentUrl: p.currentUrl,
    rebuildUrl: p.rebuildUrl,
    beforeKind: p.beforeKind,
    beforeImageUrl: p.beforeImageUrl ?? "",
    headline: p.headline,
    lede: p.lede,
    findings: parseFindings(p.findings),
    turnaround: p.turnaround,
    calLink: p.calLink,
  };
}
