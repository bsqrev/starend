// Shared by the admin form (client) and the server actions. Only relative
// imports: this file is also compiled into the plain-node test build.
import { z } from "zod";
import { SLUG_MAX, SLUG_MIN, SLUG_PATTERN } from "../slug";

export const MAX_FINDINGS = 6;

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

const httpUrl = z.string().trim().refine(isHttpUrl, "Enter a full URL starting with https://");

export const findingSchema = z.object({
  metric: z.string().trim().min(1, "Required").max(16, "16 characters max"),
  label: z.string().trim().min(1, "Required").max(60, "60 characters max"),
  detail: z.string().trim().min(1, "Required").max(320, "320 characters max"),
});

export const previewInputSchema = z
  .object({
    company: z.string().trim().min(1, "Required").max(120),
    contactName: z.string().trim().min(1, "Required").max(120),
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
    turnaround: z.string().trim().min(1, "Required").max(60),
    calLink: httpUrl,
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
export type PreviewInput = z.infer<typeof previewInputSchema>;

export const EMPTY_PREVIEW_INPUT: PreviewInput = {
  company: "",
  contactName: "",
  slug: "",
  currentUrl: "",
  rebuildUrl: "",
  beforeKind: "LIVE",
  beforeImageUrl: "",
  headline: "",
  lede: "",
  findings: [],
  turnaround: "three weeks",
  calLink: "https://cal.com/brandsquare/15min",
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
