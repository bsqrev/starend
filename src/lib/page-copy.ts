// Every fixed piece of text on the prospect page, so none of it is stuck in code.
//
// Each entry has a default (what the page said before it could be edited). A lead stores only the
// entries it changed, as `Preview.copy`; everything else keeps following the default here.
//
// Texts may use {company}, {contact}, {first}, {domain} and {turnaround}; they are filled in per lead.
// Only relative imports: this file is also compiled into the plain-node test build.
import { z } from "zod";

type CopyDef = {
  group: CopyGroupId;
  label: string;
  text: string;
  /** Show a textarea instead of a single line. */
  multiline?: boolean;
  /** Clearing the field hides the text. Otherwise an empty field goes back to the default. */
  hideable?: boolean;
};

export const COPY_GROUPS = [
  { id: "hero", label: "Intro" },
  { id: "menu", label: "Page menu" },
  { id: "compare", label: "Side by side" },
  { id: "findings", label: "Findings" },
  { id: "rebuild", label: "Why the rebuild" },
  { id: "proof", label: "Proof" },
  { id: "offer", label: "What you get" },
  { id: "faq", label: "Questions" },
  { id: "cta", label: "Book a call" },
] as const;

export type CopyGroupId = (typeof COPY_GROUPS)[number]["id"];

export const COPY = {
  heroEyebrow: { group: "hero", label: "Line above the headline", text: "Prepared for {contact} · {company}" },
  heroPitchTitle: {
    group: "hero",
    label: "Pitch line",
    text: "30 sec,\nthat’s all any website gets to make a decision.",
    multiline: true,
    hideable: true,
  },
  heroPitchBody1: {
    group: "hero",
    label: "Pitch, first paragraph",
    text: "Whether it’s a potential client weighing up a call or someone simply passing through, that view is the only thing they take away.",
    multiline: true,
    hideable: true,
  },
  heroPitchBody2: {
    group: "hero",
    label: "Pitch, second paragraph",
    text: "I know the window is narrow. But I’m telling you, this specific one we built is worth every second of it.",
    multiline: true,
    hideable: true,
  },
  heroButton: { group: "hero", label: "Button", text: "Book 15 minutes" },
  heroSummary: { group: "hero", label: "Summary heading", text: "What we found" },
  heroSummaryLink: { group: "hero", label: "Summary link", text: "All findings" },
  heroMenuHeading: { group: "hero", label: "Menu heading (when there are no findings)", text: "On this page" },
  talkLabel: { group: "hero", label: "Talk card: heading", text: "Let's talk", hideable: true },
  talkName: { group: "hero", label: "Talk card: name", text: "Khaled Farhad" },
  talkRole: { group: "hero", label: "Talk card: job title", text: "Co-Founder, Brandsquare", hideable: true },
  talkBadge: { group: "hero", label: "Talk card: badge", text: "INTRO", hideable: true },
  talkHref: { group: "hero", label: "Talk card: link (booking anchor)", text: "#cta" },

  menuCompare: { group: "menu", label: "Side by side", text: "Side by side" },
  menuFindings: { group: "menu", label: "Findings", text: "Findings" },
  menuRebuild: { group: "menu", label: "The rebuild", text: "The rebuild" },
  menuProof: { group: "menu", label: "Proof", text: "Proof" },
  menuOffer: { group: "menu", label: "What you get", text: "What you get" },
  menuFaq: { group: "menu", label: "Questions", text: "Questions" },

  compareLabel: { group: "compare", label: "Slider label", text: "Compare" },
  compareFullPreview: { group: "compare", label: "Full preview button", text: "Full preview of the rebuild" },
  compareScrollBelow: { group: "compare", label: "Scroll button", text: "Scroll Below" },

  findingsEyebrow: { group: "findings", label: "Label above the title", text: "What we audited on {domain}" },
  findingsTitle: { group: "findings", label: "Title", text: "Where the current site" },
  findingsTitleMuted: { group: "findings", label: "Title, muted end", text: "loses people.", hideable: true },
  findingsIntroScored: {
    group: "findings",
    label: "Intro, with points",
    text: "We went through every page, on a phone and on a desktop. The counts are measured on the live site. The points are our judgement: a problem costs 1 to 7, a strength earns up to 3.",
    multiline: true,
    hideable: true,
  },
  findingsIntroPlain: {
    group: "findings",
    label: "Intro, without points",
    text: "We went through the site on a phone and on a desktop. Every figure here is measured on the live site.",
    multiline: true,
    hideable: true,
  },
  findingsAgainst: { group: "findings", label: "Total: against", text: "Against" },
  findingsFor: { group: "findings", label: "Total: for", text: "For" },
  findingsNet: { group: "findings", label: "Total: net", text: "Net" },
  findingsNetNote: { group: "findings", label: "Net note", text: "on this audit" },
  findingsProblem: { group: "findings", label: "Problem tag", text: "Problem" },
  findingsStrength: { group: "findings", label: "Strength tag", text: "Strength" },
  findingsFeedNote: { group: "findings", label: "Note under the list", text: "Scrolls on its own. Pause to read.", hideable: true },
  findingsPause: { group: "findings", label: "Pause button", text: "Pause" },
  findingsPlay: { group: "findings", label: "Play button", text: "Play" },

  rebuildEyebrow: { group: "rebuild", label: "Label above the title", text: "Why the rebuild" },
  rebuildTitle: { group: "rebuild", label: "Title", text: "Built on a different level." },
  rebuildTitleMuted: { group: "rebuild", label: "Title, muted end", text: "Inside and out.", hideable: true },
  rebuildIntro: {
    group: "rebuild",
    label: "Intro",
    text: "What you dragged through is the real thing: the same code that would go live. Here is what’s under it.",
    multiline: true,
    hideable: true,
  },
  rebuildToday: { group: "rebuild", label: "Their brand heading", text: "Today · {domain}" },
  rebuildOurs: { group: "rebuild", label: "Our brand heading", text: "The rebuild" },
  rebuildType: { group: "rebuild", label: "Typeface label", text: "Type:" },

  proofEyebrow: { group: "proof", label: "Label above the title", text: "Proof" },
  proofTitle: { group: "proof", label: "Title", text: "Work that already earns its keep" },
  proofTitleMuted: { group: "proof", label: "Title, muted end", text: "", hideable: true },
  proofLink: { group: "proof", label: "Case study link", text: "See the site" },

  offerEyebrow: { group: "offer", label: "Label above the title", text: "What you get" },
  offerTitle: { group: "offer", label: "Title", text: "Finished properly in {turnaround}." },
  offerTitleMuted: { group: "offer", label: "Title, muted end", text: "Not a template.", hideable: true },
  offerIncluded: { group: "offer", label: "Included heading", text: "Included" },
  offerProcess: { group: "offer", label: "Process heading", text: "How it works" },

  faqEyebrow: { group: "faq", label: "Label above the title", text: "Questions" },
  faqTitle: { group: "faq", label: "Title", text: "What people usually ask before a call" },
  faqTitleMuted: { group: "faq", label: "Title, muted end", text: "", hideable: true },

  ctaEyebrow: { group: "cta", label: "Label above the title", text: "Next step" },
  ctaTitle: { group: "cta", label: "Title", text: "Want the real thing, {first}?" },
  ctaBody: {
    group: "cta",
    label: "Paragraph",
    text: "What you dragged through is a working build, not a picture. Finished properly it’s {turnaround}, with copy, photography direction, and a site you can update yourself. Fifteen minutes on a call and we’ll walk you through the plan and the number.",
    multiline: true,
    hideable: true,
  },
  ctaSticky: { group: "cta", label: "Bar button on phones", text: "Book 15 minutes" },
} as const satisfies Record<string, CopyDef>;

export type CopyKey = keyof typeof COPY;
export const COPY_KEYS = Object.keys(COPY) as CopyKey[];

/** A lead's saved changes: only the keys it edited. */
export type CopyOverrides = Partial<Record<CopyKey, string>>;
/** Every key with the text to show. */
export type CopyValues = Record<CopyKey, string>;

export const copySchema = z.object(
  Object.fromEntries(COPY_KEYS.map((key) => [key, z.string().max(1000, "1000 characters max").optional()])) as Record<
    CopyKey,
    z.ZodOptional<z.ZodString>
  >,
);

const def = (key: CopyKey): CopyDef => COPY[key];

/** Reads what the database holds; anything that isn't an object of strings counts as no changes. */
export function parseCopy(value: unknown): CopyOverrides {
  const parsed = copySchema.safeParse(value);
  return parsed.success ? (parsed.data as CopyOverrides) : {};
}

/** The text for each key before tokens are filled in: the lead's edit, or the default. */
export function effectiveCopy(overrides: CopyOverrides): CopyValues {
  const out = {} as CopyValues;
  for (const key of COPY_KEYS) {
    const saved = overrides[key];
    const d = def(key);
    out[key] = saved === undefined || (saved === "" && !d.hideable) ? d.text : saved;
  }
  return out;
}

/** What a form saves: only the entries that differ from the default (a cleared hideable one is kept as ""). */
export function compactCopy(values: CopyOverrides): CopyOverrides {
  const out: CopyOverrides = {};
  for (const key of COPY_KEYS) {
    const value = values[key];
    if (value === undefined) continue;
    const d = def(key);
    const text = value.trim();
    if (text === "" && !d.hideable) continue;
    if (text === d.text) continue;
    out[key] = text;
  }
  return out;
}

export type CopyVars = { company: string; contact: string; domain: string; turnaround: string };

/** {first} is the contact's first word. Unknown {tokens} are left as typed. */
export function fillTokens(text: string, vars: CopyVars): string {
  const table: Record<string, string> = {
    company: vars.company,
    contact: vars.contact,
    first: vars.contact.trim().split(/\s+/)[0] ?? "",
    domain: vars.domain,
    turnaround: vars.turnaround,
  };
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in table ? table[name]! : whole));
}

/** What the page prints: the lead's edits over the defaults, with the lead's details filled in. */
export function resolveCopy(value: unknown, vars: CopyVars): CopyValues {
  const text = effectiveCopy(parseCopy(value));
  const out = {} as CopyValues;
  for (const key of COPY_KEYS) out[key] = fillTokens(text[key], vars);
  return out;
}
