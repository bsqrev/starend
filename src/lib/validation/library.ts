// The shared pitch library: the audit findings catalogue, the rebuild's pillars, proof, the offer and FAQ.
// Stored once. All of it but the findings is shown on every preview page; findings are a catalogue
// to copy from when writing a lead's audit, and never render on a page themselves.
//
// Every entry has `sample`. Sample entries are filler: they render in the admin's
// draft view (tagged SAMPLE) so the page can be designed around them, and never
// on a public /web/<slug> page. Untick it once the entry is real.
//
// Only relative imports: compiled into the plain-node test build.
import { z } from "zod";
import { isHttpUrl, pointsSchema } from "./preview";

const sample = z.boolean();
const optionalUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((v) => v === "" || isHttpUrl(v), "Enter a full URL starting with https://, or leave it empty");

export const PILLAR_ICONS = ["speed", "robust", "ux", "brand", "seo", "mobile"] as const;
export type PillarIcon = (typeof PILLAR_ICONS)[number];

/** The topics a library finding is filed under. The order is the order they show in the admin. */
export const FINDING_TOPICS = ["conversion", "trust", "mobile", "speed", "search", "accessibility", "security", "content"] as const;
export type FindingTopic = (typeof FINDING_TOPICS)[number];

export const FINDING_TOPIC_LABELS: Record<FindingTopic, string> = {
  conversion: "Conversion",
  trust: "Trust and proof",
  mobile: "Mobile",
  speed: "Speed",
  search: "Search",
  accessibility: "Accessibility",
  security: "Security",
  content: "Content",
};

/** The same shape as a lead's finding, filed under a topic. Copy one into a lead, then replace its numbers with what you measured. */
export const libraryFindingSchema = z.object({
  topic: z.enum(FINDING_TOPICS),
  metric: z.string().trim().min(1, "Required").max(16, "16 characters max"),
  label: z.string().trim().min(1, "Required").max(60, "60 characters max"),
  detail: z.string().trim().min(1, "Required").max(320, "320 characters max"),
  points: pointsSchema,
  sample,
});

export const testimonialSchema = z.object({
  quote: z.string().trim().min(1, "Required").max(600, "600 characters max"),
  name: z.string().trim().min(1, "Required").max(80, "80 characters max"),
  role: z.string().trim().max(120, "120 characters max"),
  sample,
});

export const caseStudySchema = z.object({
  client: z.string().trim().min(1, "Required").max(80, "80 characters max"),
  industry: z.string().trim().max(60, "60 characters max"),
  summary: z.string().trim().min(1, "Required").max(400, "400 characters max"),
  results: z
    .array(
      z.object({
        metric: z.string().trim().min(1, "Required").max(16, "16 characters max"),
        label: z.string().trim().min(1, "Required").max(60, "60 characters max"),
      }),
    )
    .max(3, "3 results max"),
  url: optionalUrl,
  sample,
});

export const pillarSchema = z.object({
  icon: z.enum(PILLAR_ICONS),
  title: z.string().trim().min(1, "Required").max(60, "60 characters max"),
  body: z.string().trim().min(1, "Required").max(320, "320 characters max"),
  sample,
});

export const includedSchema = z.object({
  title: z.string().trim().min(1, "Required").max(80, "80 characters max"),
  body: z.string().trim().max(240, "240 characters max"),
  sample,
});

export const processStepSchema = z.object({
  title: z.string().trim().min(1, "Required").max(60, "60 characters max"),
  duration: z.string().trim().max(40, "40 characters max"),
  body: z.string().trim().max(320, "320 characters max"),
  sample,
});

export const faqSchema = z.object({
  question: z.string().trim().min(1, "Required").max(160, "160 characters max"),
  answer: z.string().trim().min(1, "Required").max(800, "800 characters max"),
  sample,
});

/** An empty title hides the guarantee. */
export const guaranteeSchema = z.object({
  title: z.string().trim().max(80, "80 characters max"),
  body: z.string().trim().max(400, "400 characters max"),
  sample,
});

export const LIBRARY_LIMITS = {
  findings: 60,
  testimonials: 12,
  caseStudies: 6,
  pillars: 6,
  included: 12,
  process: 8,
  faqs: 12,
} as const;

export const libraryInputSchema = z.object({
  findings: z.array(libraryFindingSchema).max(LIBRARY_LIMITS.findings),
  testimonials: z.array(testimonialSchema).max(LIBRARY_LIMITS.testimonials),
  caseStudies: z.array(caseStudySchema).max(LIBRARY_LIMITS.caseStudies),
  pillars: z.array(pillarSchema).max(LIBRARY_LIMITS.pillars),
  included: z.array(includedSchema).max(LIBRARY_LIMITS.included),
  process: z.array(processStepSchema).max(LIBRARY_LIMITS.process),
  faqs: z.array(faqSchema).max(LIBRARY_LIMITS.faqs),
  guarantee: guaranteeSchema,
});

export type LibraryFinding = z.infer<typeof libraryFindingSchema>;
export type Testimonial = z.infer<typeof testimonialSchema>;
export type CaseStudy = z.infer<typeof caseStudySchema>;
export type Pillar = z.infer<typeof pillarSchema>;
export type Included = z.infer<typeof includedSchema>;
export type ProcessStep = z.infer<typeof processStepSchema>;
export type Faq = z.infer<typeof faqSchema>;
export type Guarantee = z.infer<typeof guaranteeSchema>;
export type LibraryInput = z.infer<typeof libraryInputSchema>;

type ListKey = keyof typeof LIBRARY_LIMITS;

/** What a page may show: everything for the admin's draft view, only real entries in public. */
export function visibleLibrary(library: LibraryInput, showSamples: boolean): LibraryInput {
  if (showSamples) return library;
  const real = <T extends { sample: boolean }>(items: T[]) => items.filter((item) => !item.sample);
  const lists = Object.fromEntries(
    (Object.keys(LIBRARY_LIMITS) as ListKey[]).map((key) => [key, real(library[key] as Array<{ sample: boolean }>)]),
  ) as Pick<LibraryInput, ListKey>;
  const guarantee = library.guarantee.sample ? { title: "", body: "", sample: true } : library.guarantee;
  // The findings catalogue is for writing audits; it is never shown on a page.
  return { ...lists, findings: [], guarantee };
}

/** Counts sample entries, for the admin's "N sample entries hidden on live pages" notice. */
export function countSamples(library: LibraryInput): number {
  const lists = (Object.keys(LIBRARY_LIMITS) as ListKey[]).reduce(
    (sum, key) => sum + (library[key] as Array<{ sample: boolean }>).filter((item) => item.sample).length,
    0,
  );
  return lists + (library.guarantee.sample && library.guarantee.title ? 1 : 0);
}
