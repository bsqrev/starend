// Shared by the admin form (client) and the server actions. Only relative
// imports: this file is also compiled into the plain-node test build.
import { z } from "zod";
import { copySchema, effectiveCopy } from "../page-copy";
import { SLUG_MAX, SLUG_MIN, SLUG_PATTERN } from "../slug";

export const MAX_FINDINGS = 30;
/** Findings carry points: a problem costs 1 to 7, a strength earns 1 to 7 (we give praise sparingly). */
export const MAX_POINTS = 7;
export const MAX_BRAND_COLORS = 6;

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/** "#1F2937, #b58a13" becomes ["#1f2937", "#b58a13"]; null if any entry isn't #RRGGBB; empty gives []. */
export function parseColors(value: string): string[] | null {
  const parts = value
    .split(/[\s,]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.some((part) => !/^#[0-9a-f]{6}$/i.test(part))) return null;
  return parts.map((part) => part.toLowerCase());
}

const httpUrl = z.string().trim().refine(isHttpUrl, "Enter a full URL starting with https://");

const colorList = z
  .string()
  .trim()
  .max(120)
  .refine((v) => parseColors(v) !== null, "Hex colours like #1f2937, separated by commas")
  .refine((v) => (parseColors(v) ?? []).length <= MAX_BRAND_COLORS, `${MAX_BRAND_COLORS} colours max`);

/** Negative for a problem, positive for a strength; 0 shows no badge. */
export const pointsSchema = z.number("Whole number").int("Whole number").min(-MAX_POINTS, `${-MAX_POINTS} to ${MAX_POINTS}`).max(MAX_POINTS, `${-MAX_POINTS} to ${MAX_POINTS}`);

export const findingSchema = z.object({
  metric: z.string().trim().min(1, "Required").max(16, "16 characters max"),
  label: z.string().trim().min(1, "Required").max(60, "60 characters max"),
  detail: z.string().trim().min(1, "Required").max(320, "320 characters max"),
  points: pointsSchema,
});

/** Their palette and type next to the rebuild's. Colours are sampled from the live sites. */
export const brandSchema = z.object({
  theirColors: colorList,
  ourColors: colorList,
  theirFont: z.string().trim().max(60, "60 characters max"),
  ourFont: z.string().trim().max(60, "60 characters max"),
  note: z.string().trim().max(320, "320 characters max"),
});

export const previewInputSchema = z
  .object({
    company: z.string().trim().min(1, "Required").max(120),
    contactName: z.string().trim().min(1, "Required").max(120),
    /** A LeadCategory id, or "" for none. */
    categoryId: z.string().trim().max(64),
    notes: z.string().trim().max(2000, "2000 characters max"),
    slug: z
      .string()
      .trim()
      .min(SLUG_MIN, `At least ${SLUG_MIN} characters`)
      .max(SLUG_MAX, `${SLUG_MAX} characters max`)
      .regex(SLUG_PATTERN, "Lowercase letters and numbers, optionally separated by single hyphens"),
    currentUrl: httpUrl,
    rebuildUrl: httpUrl,
    beforeKind: z.enum(["LIVE", "IMAGE"]),
    beforeImageUrl: z.string().trim().max(2048),
    headline: z.string().trim().max(200, "200 characters max"),
    lede: z.string().trim().max(800, "800 characters max"),
    findings: z.array(findingSchema).max(MAX_FINDINGS, `${MAX_FINDINGS} findings max`),
    brand: brandSchema,
    turnaround: z.string().trim().min(1, "Required").max(60),
    /** Edits to the page's fixed text; see src/lib/page-copy.ts. */
    copy: copySchema,
  })
  .superRefine((value, ctx) => {
    if (value.beforeKind === "IMAGE" && !isHttpUrl(value.beforeImageUrl)) {
      ctx.addIssue({
        code: "custom",
        path: ["beforeImageUrl"],
        message: "Add the screenshot's URL, or switch the left side back to Live",
      });
    }
  });

export type Finding = z.infer<typeof findingSchema>;
export type BrandInput = z.infer<typeof brandSchema>;
export type PreviewInput = z.infer<typeof previewInputSchema>;

export const EMPTY_BRAND: BrandInput = { theirColors: "", ourColors: "", theirFont: "", ourFont: "", note: "" };

const expandedCopy = effectiveCopy({});

export const EMPTY_PREVIEW_INPUT: PreviewInput = {
  company: "",
  contactName: "",
  categoryId: "",
  notes: "",
  slug: "",
  currentUrl: "",
  rebuildUrl: "",
  beforeKind: "LIVE",
  beforeImageUrl: "",
  headline: "",
  lede: "",
  findings: [],
  brand: EMPTY_BRAND,
  turnaround: "three weeks",
  copy: expandedCopy,
};

/** Flattens zod issues into { "findings.0.metric": "Required" } for the form. */
export function fieldErrorsFrom(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
