// The prospect page's fixed structure, in page order. The page renders these as
// `data-section` blocks and engagement tracking reports time and clicks per key.
// Only relative imports: this file is also compiled into the plain-node test build.

export const SECTION_KEYS = [
  "compare",
  "hero",
  "scorecard", // no longer on the page; kept so visits recorded earlier still read
  "findings",
  "rebuild",
  "proof",
  "offer",
  "faq",
  "cta",
  // The design's sections (the page as it is now). The keys above stay so older visits still read.
  "top",
  "audit",
  "plan",
  "process",
  "trusted",
] as const;

export type SectionKey = (typeof SECTION_KEYS)[number];

const LABELS: Record<SectionKey, string> = {
  hero: "Intro",
  compare: "Side-by-side",
  scorecard: "Scorecard",
  findings: "Findings",
  rebuild: "Why the rebuild",
  proof: "Proof",
  offer: "What you get",
  faq: "Questions",
  cta: "Book a call",
  top: "Intro",
  audit: "Findings",
  plan: "Your list",
  process: "Process",
  trusted: "Trusted",
};

export function isSectionKey(value: string): value is SectionKey {
  return (SECTION_KEYS as readonly string[]).includes(value);
}

export function sectionLabel(key: string): string {
  return isSectionKey(key) ? LABELS[key] : key;
}
