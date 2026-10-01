import type { Preview } from "@prisma/client";
import { z } from "zod";
import { renderHeadline } from "./headline";
import { DEFAULT_LIBRARY } from "./library-defaults";
import { compareRow, type ScoreRowView } from "./scorecard";
import { libraryInputSchema, visibleLibrary, type LibraryInput } from "./validation/library";
import {
  brandSchema,
  EMPTY_BRAND,
  findingSchema,
  parseColors,
  scorecardRowSchema,
  type BrandInput,
  type Finding,
  type PreviewInput,
  type ScorecardRow,
} from "./validation/preview";

export type Side = { kind: "live"; url: string } | { kind: "image"; src: string };

export type ScoreRow = ScorecardRow & ScoreRowView;

export type BrandModel = {
  theirColors: string[];
  ourColors: string[];
  theirFont: string;
  ourFont: string;
  note: string;
};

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
  scorecard: ScoreRow[];
  scorecardNote: string;
  findings: Finding[];
  /** null when nothing was sampled from either site. */
  brand: BrandModel | null;
  turnaround: string;
  calLink: string;
  /** Library entries this render may show: sample entries only in the admin's draft view. */
  library: LibraryInput;
  showSamples: boolean;
};

export function displayDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Findings saved before points existed read as 0 points (no badge) instead of failing to parse. */
function parseFindings(value: unknown): Finding[] {
  const rows = Array.isArray(value)
    ? value.map((row) => (row && typeof row === "object" && !("points" in row) ? { ...row, points: 0 } : row))
    : value;
  const parsed = z.array(findingSchema).safeParse(rows);
  return parsed.success ? parsed.data : [];
}

function parseScorecard(value: unknown): ScorecardRow[] {
  const parsed = z.array(scorecardRowSchema).safeParse(value);
  return parsed.success ? parsed.data : [];
}

function parseBrand(value: unknown): BrandInput {
  const parsed = brandSchema.safeParse(value);
  return parsed.success ? parsed.data : EMPTY_BRAND;
}

/** The saved library, or the sample entries when it has never been saved or doesn't parse. */
export function parseLibrary(value: unknown): LibraryInput {
  // A library saved before the findings category existed has no `findings`: read it as an empty category.
  const saved = value && typeof value === "object" && !("findings" in value) ? { ...value, findings: [] } : value;
  const parsed = libraryInputSchema.safeParse(saved);
  return parsed.success ? parsed.data : DEFAULT_LIBRARY;
}

function toBrandModel(brand: BrandInput): BrandModel | null {
  const model = {
    theirColors: parseColors(brand.theirColors) ?? [],
    ourColors: parseColors(brand.ourColors) ?? [],
    theirFont: brand.theirFont,
    ourFont: brand.ourFont,
    note: brand.note,
  };
  const empty = !model.theirColors.length && !model.ourColors.length && !model.theirFont && !model.ourFont;
  return empty ? null : model;
}

export function toPreviewModel(p: Preview, library: LibraryInput, { showSamples }: { showSamples: boolean }): PreviewModel {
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
    scorecard: parseScorecard(p.scorecard).map((row) => ({ ...row, ...compareRow(row.theirs, row.ours, row.better) })),
    scorecardNote: p.scorecardNote,
    findings: parseFindings(p.findings),
    brand: toBrandModel(parseBrand(p.brand)),
    turnaround: p.turnaround,
    calLink: p.calLink,
    library: visibleLibrary(library, showSamples),
    showSamples,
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
    scorecard: parseScorecard(p.scorecard),
    scorecardNote: p.scorecardNote,
    findings: parseFindings(p.findings),
    brand: parseBrand(p.brand),
    turnaround: p.turnaround,
    calLink: p.calLink,
  };
}
