// Shared by the tracking API routes, the preview page (client) and the admin
// dashboards. Only relative imports: this file is compiled into the plain-node
// test build.
import { z } from "zod";
import { SECTION_KEYS, sectionLabel, type SectionKey } from "./sections";

/** How often the preview page reports time on page while it's visible. */
export const HEARTBEAT_MS = 15_000;
/** Events stored per visit. Anything past this is dropped, so one tab can't flood the table. */
export const MAX_EVENTS_PER_VIEW = 2000;
/** Events accepted in one batch from /api/track/events. */
export const MAX_BATCH_EVENTS = 60;
/** A batched event may say it happened up to this long before the batch was sent. */
export const MAX_EVENT_AGE_MS = 120_000;
/** A visit stops accepting events and pings this long after it was opened. */
export const VIEW_TTL_MS = 24 * 60 * 60 * 1000;

export type Device = "phone" | "tablet" | "desktop";

export function deviceFromUserAgent(userAgent: string | null | undefined): Device {
  const ua = userAgent ?? "";
  if (/iPad|Tablet|PlayBook|Silk|Android(?!.*Mobile)/i.test(ua)) return "tablet";
  if (/Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua)) return "phone";
  return "desktop";
}

/** Trims and truncates instead of rejecting: long labels are normal, they just aren't worth storing whole. */
const text = (max: number) => z.string().max(4000).transform((value) => value.trim().slice(0, max));
const optionalText = (max: number) => text(max).nullable().optional().transform((value) => value || null);

const viewId = z.string().min(10).max(40).regex(/^[a-z0-9]+$/i);
const percent = z.number().min(0).max(100).transform((value) => Math.round(value));
const mode = z.enum(["desktop", "phone"]);
const px = (max: number) => z.number().min(0).max(max).transform((value) => Math.round(value));

const ms = (max = VIEW_TTL_MS) => z.number().min(0).max(max).transform((value) => Math.round(value));
const sectionOrNull = z.enum(SECTION_KEYS).nullable();
const count = (max: number) => z.number().min(0).max(max).transform((value) => Math.round(value));

/** What /embed/track.js posts from inside our rebuild. Never includes typed values. */
export const snippetClickSchema = z.object({
  source: z.literal("bsq-preview"),
  type: z.literal("click"),
  x: px(100_000),
  y: px(1_000_000),
  docWidth: px(100_000).refine((value) => value > 0),
  docHeight: px(1_000_000).refine((value) => value > 0),
  viewportWidth: px(100_000).refine((value) => value > 0),
  path: text(300),
  tag: optionalText(20),
  label: optionalText(80),
  href: optionalText(300),
});
export type SnippetClick = z.infer<typeof snippetClickSchema>;

export const siteClickDataSchema = snippetClickSchema.omit({ source: true, type: true }).extend({ mode });
export type SiteClickData = z.infer<typeof siteClickDataSchema>;

/** The other things /embed/track.js reports: scrolling, page changes, hovering, forms, selecting and copying. */
const snippetBase = { source: z.literal("bsq-preview"), path: text(300) };
export const snippetScrollSchema = z.object({ ...snippetBase, type: z.literal("scroll"), pct: percent });
export const snippetPageSchema = z.object({ ...snippetBase, type: z.literal("page"), title: optionalText(120) });
export const snippetHoverSchema = z.object({
  ...snippetBase,
  type: z.literal("hover"),
  tag: optionalText(20),
  label: optionalText(80),
  href: optionalText(300),
  ms: ms(600_000),
});
export const snippetFormSchema = z.object({
  ...snippetBase,
  type: z.literal("form"),
  action: z.enum(["focus", "submit"]),
  field: optionalText(80),
  form: optionalText(80),
});
const snippetTextFields = { ...snippetBase, text: text(120), length: count(1_000_000) };
export const snippetCopySchema = z.object({ ...snippetTextFields, type: z.literal("copy") });
export const snippetSelectSchema = z.object({ ...snippetTextFields, type: z.literal("select") });
export const snippetMessageSchema = z.discriminatedUnion("type", [
  snippetClickSchema,
  snippetScrollSchema,
  snippetPageSchema,
  snippetHoverSchema,
  snippetFormSchema,
  snippetCopySchema,
  snippetSelectSchema,
]);
export type SnippetMessage = z.infer<typeof snippetMessageSchema>;

export const CTA_PLACES = ["intro", "final", "sticky", "booking"] as const;
export type CtaPlace = (typeof CTA_PLACES)[number];
export const LINK_KINDS = ["internal", "external", "mailto", "tel", "button"] as const;
export const SHORTCUT_ACTIONS = ["find", "save", "bookmark", "print"] as const;
export const SCROLL_MILESTONES = [25, 50, 75, 100] as const;

export const eventInputSchema = z.discriminatedUnion("type", [
  z.object({ viewId, type: z.literal("CTA_CLICK"), data: z.object({ href: text(300), where: z.enum(CTA_PLACES).optional() }) }),
  z.object({
    viewId,
    type: z.literal("SITE_INTERACTION"),
    side: z.enum(["BEFORE", "AFTER"]),
    data: z.object({ split: percent, mode }),
  }),
  z.object({ viewId, type: z.literal("SITE_CLICK"), side: z.literal("AFTER"), data: siteClickDataSchema }),
  z.object({ viewId, type: z.literal("DIVIDER_MOVE"), data: z.object({ split: percent, via: z.enum(["drag", "slider"]).optional() }) }),
  z.object({ viewId, type: z.literal("VIEWPORT_SWITCH"), data: z.object({ mode }) }),
  z.object({ viewId, type: z.literal("SECTION_VIEW"), data: z.object({ section: z.enum(SECTION_KEYS) }) }),
  z.object({ viewId, type: z.literal("FAQ_OPEN"), data: z.object({ question: text(160) }) }),
  z.object({ viewId, type: z.literal("FULL_PREVIEW_OPEN"), data: z.object({}) }),

  z.object({
    viewId,
    type: z.literal("SESSION_CONTEXT"),
    data: z.object({
      viewportW: px(100_000),
      viewportH: px(100_000),
      screenW: px(100_000),
      screenH: px(100_000),
      dpr: z.number().min(0).max(20).transform((value) => Math.round(value * 100) / 100),
      touch: z.boolean(),
      language: text(20),
      timezone: text(60),
      darkMode: z.boolean(),
      reducedMotion: z.boolean(),
    }),
  }),
  z.object({ viewId, type: z.literal("TAB_AWAY"), data: z.object({ ms: ms() }) }),
  z.object({ viewId, type: z.literal("IDLE"), data: z.object({ ms: ms() }) }),
  z.object({ viewId, type: z.literal("EXIT_INTENT"), data: z.object({ section: sectionOrNull }) }),
  z.object({ viewId, type: z.literal("SCROLL_DEPTH"), data: z.object({ pct: z.union([z.literal(25), z.literal(50), z.literal(75), z.literal(100)]) }) }),
  z.object({ viewId, type: z.literal("SCROLL_BACK"), data: z.object({ section: sectionOrNull, px: px(1_000_000) }) }),
  z.object({ viewId, type: z.literal("SECTION_REVISIT"), data: z.object({ section: z.enum(SECTION_KEYS) }) }),
  z.object({
    viewId,
    type: z.literal("LINK_CLICK"),
    data: z.object({ label: optionalText(80), href: optionalText(300), kind: z.enum(LINK_KINDS), section: sectionOrNull }),
  }),
  z.object({
    viewId,
    type: z.literal("RAGE_CLICK"),
    data: z.object({ x: px(100_000), y: px(1_000_000), clicks: count(100), section: sectionOrNull, target: z.enum(["page", "rebuild"]) }),
  }),
  z.object({ viewId, type: z.literal("COMPARE_HOVER"), side: z.enum(["BEFORE", "AFTER"]), data: z.object({ ms: ms() }) }),
  z.object({ viewId, type: z.literal("FULL_PREVIEW_CLOSE"), data: z.object({ ms: ms() }) }),
  z.object({
    viewId,
    type: z.literal("ITEM_DWELL"),
    data: z.object({ group: text(30), label: text(80), ms: ms(), via: z.enum(["view", "hover"]) }),
  }),
  z.object({
    viewId,
    type: z.literal("TEXT_SELECT"),
    data: z.object({ where: z.enum(["page", "rebuild"]), section: sectionOrNull, text: text(120), length: count(1_000_000) }),
  }),
  z.object({
    viewId,
    type: z.literal("TEXT_COPY"),
    data: z.object({ where: z.enum(["page", "rebuild"]), section: sectionOrNull, text: text(120), length: count(1_000_000) }),
  }),
  z.object({ viewId, type: z.literal("SHORTCUT"), data: z.object({ action: z.enum(SHORTCUT_ACTIONS) }) }),
  z.object({ viewId, type: z.literal("FAQ_CLOSE"), data: z.object({ question: text(160), ms: ms() }) }),
  z.object({ viewId, type: z.literal("BOOKING_START"), data: z.object({}) }),
  z.object({ viewId, type: z.literal("REBUILD_SCROLL"), side: z.literal("AFTER"), data: z.object({ path: text(300), pct: percent }) }),
  z.object({ viewId, type: z.literal("REBUILD_PAGE"), side: z.literal("AFTER"), data: z.object({ path: text(300), title: optionalText(120) }) }),
  z.object({
    viewId,
    type: z.literal("REBUILD_HOVER"),
    side: z.literal("AFTER"),
    data: z.object({ path: text(300), tag: optionalText(20), label: optionalText(80), href: optionalText(300), ms: ms(600_000) }),
  }),
  z.object({
    viewId,
    type: z.literal("REBUILD_FORM"),
    side: z.literal("AFTER"),
    data: z.object({ path: text(300), action: z.enum(["focus", "submit"]), field: optionalText(80), form: optionalText(80) }),
  }),
]);
export type EventInput = z.infer<typeof eventInputSchema>;
export type TrackableEvent = EventInput extends infer E ? (E extends { viewId: string } ? Omit<E, "viewId"> : never) : never;

const sectionMsSchema = z.partialRecord(
  z.enum(SECTION_KEYS),
  z.number().min(0).max(VIEW_TTL_MS).transform((value) => Math.round(value)),
);
export type SectionMs = z.infer<typeof sectionMsSchema>;

export const pingInputSchema = z.object({
  viewId,
  activeMs: z.number().min(0).max(VIEW_TTL_MS).transform((value) => Math.round(value)),
  maxScrollPct: percent,
  /** The section on screen when the ping was sent: where the visitor is, or where they stopped. */
  section: z.enum(SECTION_KEYS).nullable().optional(),
  /** Visible time per section so far. Cumulative, like activeMs. */
  sectionMs: sectionMsSchema.optional(),
});

/** What the preview page sends to open a visit. A malformed visitor id is dropped, not rejected. */
export const startInputSchema = z.object({
  slug: z.string().max(80),
  visitorId: z.string().regex(/^[A-Za-z0-9-]{8,64}$/).optional().catch(undefined),
});

/** Keeps the larger value per section, so pings that arrive out of order never lower a total. */
export function mergeSectionMs(existing: SectionMs, incoming: SectionMs, capMs: number): SectionMs {
  const out: SectionMs = { ...existing };
  for (const key of SECTION_KEYS) {
    const next = Math.min(incoming[key] ?? 0, capMs);
    if (next > (out[key] ?? 0)) out[key] = next;
  }
  return out;
}

export function parseSectionMs(value: unknown): SectionMs {
  const parsed = sectionMsSchema.safeParse(value);
  return parsed.success ? parsed.data : {};
}

export const RANGES = [
  { key: "7d", label: "7 days", days: 7 },
  { key: "30d", label: "30 days", days: 30 },
  { key: "all", label: "All time", days: null },
] as const;
export type RangeKey = (typeof RANGES)[number]["key"];

export function parseRange(value: string | string[] | undefined): RangeKey {
  const key = Array.isArray(value) ? value[0] : value;
  return RANGES.some((range) => range.key === key) ? (key as RangeKey) : "30d";
}

export function rangeStart(range: RangeKey, now: Date): Date | null {
  const days = RANGES.find((r) => r.key === range)?.days ?? null;
  return days === null ? null : new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

/** 0 → "-", 42_000 → "42s", 312_000 → "5m 12s", 4_000_000 → "1h 6m". */
export function formatDuration(ms: number | null | undefined): string {
  if (!ms || ms < 1000) return "-";
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

/** Share as a whole percentage, or "-" when there's nothing to divide by. */
export function formatShare(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "-";
}

export type VisitEventSummary = {
  clickedCta: boolean;
  rebuildClicks: number;
  triedTheirSite: boolean;
  triedOurSite: boolean;
  dividerMoves: number;
  viewedOnPhoneMode: boolean;
  openedFullPreview: boolean;
  startedBooking: boolean;
  copiedText: boolean;
  /** Find in page, save, bookmark or print. */
  usedBrowserTools: boolean;
  /** Scrolled back up a long way, or came back to a section. */
  reRead: boolean;
  tabSwitches: number;
  rageClicks: number;
  faqsOpened: number;
};

/** What one visit did, from its events. */
export function summarizeVisit(events: { type: string; side?: string | null }[]): VisitEventSummary {
  const summary: VisitEventSummary = {
    clickedCta: false,
    rebuildClicks: 0,
    triedTheirSite: false,
    triedOurSite: false,
    dividerMoves: 0,
    viewedOnPhoneMode: false,
    openedFullPreview: false,
    startedBooking: false,
    copiedText: false,
    usedBrowserTools: false,
    reRead: false,
    tabSwitches: 0,
    rageClicks: 0,
    faqsOpened: 0,
  };
  for (const event of events) {
    if (event.type === "CTA_CLICK") summary.clickedCta = true;
    else if (event.type === "SITE_CLICK") {
      summary.rebuildClicks += 1;
      summary.triedOurSite = true;
    } else if (event.type === "SITE_INTERACTION") {
      if (event.side === "BEFORE") summary.triedTheirSite = true;
      if (event.side === "AFTER") summary.triedOurSite = true;
    } else if (event.type === "DIVIDER_MOVE") summary.dividerMoves += 1;
    else if (event.type === "VIEWPORT_SWITCH") summary.viewedOnPhoneMode = true;
    else if (event.type === "FULL_PREVIEW_OPEN") summary.openedFullPreview = true;
    else if (event.type === "BOOKING_START") summary.startedBooking = true;
    else if (event.type === "TEXT_COPY") summary.copiedText = true;
    else if (event.type === "SHORTCUT") summary.usedBrowserTools = true;
    else if (event.type === "SCROLL_BACK" || event.type === "SECTION_REVISIT") summary.reRead = true;
    else if (event.type === "TAB_AWAY") summary.tabSwitches += 1;
    else if (event.type === "RAGE_CLICK") summary.rageClicks += 1;
    else if (event.type === "FAQ_OPEN") summary.faqsOpened += 1;
  }
  return summary;
}

// ---- Reading the micro-interactions back --------------------------------------------------------------

/** The event types `summarizeVisit` reads: lists of visits fetch only these, not every scroll and hover. */
export const SUMMARY_EVENT_TYPES = [
  "CTA_CLICK",
  "SITE_CLICK",
  "SITE_INTERACTION",
  "DIVIDER_MOVE",
  "VIEWPORT_SWITCH",
  "FULL_PREVIEW_OPEN",
  "BOOKING_START",
  "TEXT_COPY",
  "SHORTCUT",
  "SCROLL_BACK",
  "SECTION_REVISIT",
  "TAB_AWAY",
  "RAGE_CLICK",
  "FAQ_OPEN",
] as const;

/** The event types `engagementOf` reads. */
export const ENGAGEMENT_EVENT_TYPES = [
  "ITEM_DWELL",
  "FAQ_OPEN",
  "FAQ_CLOSE",
  "TEXT_COPY",
  "TEXT_SELECT",
  "COMPARE_HOVER",
  "FULL_PREVIEW_CLOSE",
  "LINK_CLICK",
  "REBUILD_PAGE",
  "REBUILD_SCROLL",
  "REBUILD_HOVER",
  "REBUILD_FORM",
  "TAB_AWAY",
  "IDLE",
  "EXIT_INTENT",
  "SCROLL_BACK",
  "SECTION_REVISIT",
  "RAGE_CLICK",
  "BOOKING_START",
  "SHORTCUT",
] as const;

export type EventRow = { type: string; side?: string | null; viewId?: string; data?: unknown };

const rec = (data: unknown): Record<string, unknown> => (data && typeof data === "object" ? (data as Record<string, unknown>) : {});
const str = (value: unknown): string => (typeof value === "string" ? value : "");
const nonEmpty = (value: unknown): string | null => str(value) || null;
const num = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) ? value : 0);

/** Clock-style offset into a visit: 42_000 → "0:42", 3_725_000 → "1:02:05". */
export function formatOffset(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

const quoted = (value: string) => `\u201c${value}\u201d`;

/** One line in plain words for a stored event: the visit timeline. */
export function describeEvent(event: EventRow): string {
  const d = rec(event.data);
  const section = (key: unknown) => (typeof key === "string" && key ? sectionLabel(key) : null);
  switch (event.type) {
    case "SECTION_VIEW":
      return `Scrolled to ${section(d.section) ?? "a section"}`;
    case "SECTION_REVISIT":
      return `Came back to ${section(d.section) ?? "a section"}`;
    case "SCROLL_DEPTH":
      return `Scrolled past ${num(d.pct)}% of the page`;
    case "SCROLL_BACK":
      return `Scrolled back up${section(d.section) ? ` to ${section(d.section)}` : ""}`;
    case "EXIT_INTENT":
      return `Moved the mouse toward the tabs${section(d.section) ? ` while on ${section(d.section)}` : ""}`;
    case "TAB_AWAY":
      return `Left the tab for ${formatDuration(num(d.ms)) === "-" ? "a moment" : formatDuration(num(d.ms))} and came back`;
    case "IDLE":
      return `Stopped for ${formatDuration(num(d.ms))}, then carried on`;
    case "SESSION_CONTEXT":
      return `Window ${num(d.viewportW)} x ${num(d.viewportH)} on a ${num(d.screenW)} x ${num(d.screenH)} screen${
        d.touch ? ", touch" : ""
      }${d.darkMode ? ", dark mode" : ""}${str(d.language) ? `, ${str(d.language)}` : ""}${str(d.timezone) ? `, ${str(d.timezone)}` : ""}`;
    case "CTA_CLICK": {
      const where = str(d.where);
      if (str(d.href).startsWith("cal:")) return "Booked a call";
      return `Clicked Book 15 minutes${where ? ` (${where})` : ""}`;
    }
    case "BOOKING_START":
      return "Clicked into the booking calendar";
    case "LINK_CLICK":
      return `Clicked ${quoted(str(d.label) || str(d.href) || "a link")}${str(d.kind) === "external" ? " (opens another site)" : ""}`;
    case "RAGE_CLICK":
      return `Clicked the same spot ${num(d.clicks)} times in a second${str(d.target) === "rebuild" ? " on our rebuild" : ""}`;
    case "SITE_INTERACTION":
      return `Clicked into ${event.side === "BEFORE" ? "their current site" : "our rebuild"}`;
    case "SITE_CLICK":
      return `Clicked ${quoted(str(d.label) || (str(d.tag) ? `<${str(d.tag)}>` : "an area"))} on our rebuild (${str(d.path) || "/"})`;
    case "DIVIDER_MOVE":
      return `Set the divider to ${num(d.split)}%${d.via === "slider" ? " with the slider" : ""}`;
    case "COMPARE_HOVER":
      return `Held the mouse over ${event.side === "BEFORE" ? "their site" : "our rebuild"} for ${formatDuration(num(d.ms))}`;
    case "VIEWPORT_SWITCH":
      return `Switched to ${str(d.mode)} view`;
    case "FULL_PREVIEW_OPEN":
      return "Opened the full preview";
    case "FULL_PREVIEW_CLOSE":
      return `Closed the full preview after ${formatDuration(num(d.ms))}`;
    case "ITEM_DWELL":
      return `${str(d.via) === "hover" ? "Hovered" : "Read"} ${quoted(str(d.label))} (${str(d.group)}) for ${formatDuration(num(d.ms))}`;
    case "FAQ_OPEN":
      return `Opened the question ${quoted(str(d.question))}`;
    case "FAQ_CLOSE":
      return `Closed ${quoted(str(d.question))} after ${formatDuration(num(d.ms))}`;
    case "TEXT_SELECT":
      return `Selected ${quoted(str(d.text))}${str(d.where) === "rebuild" ? " on our rebuild" : ""}`;
    case "TEXT_COPY":
      return `Copied ${quoted(str(d.text))}${str(d.where) === "rebuild" ? " from our rebuild" : ""}`;
    case "SHORTCUT":
      return { find: "Searched the page (Find)", save: "Saved the page", bookmark: "Bookmarked the page", print: "Printed the page" }[str(d.action)] ?? "Used a browser shortcut";
    case "REBUILD_PAGE":
      return `Opened ${str(d.path) || "/"} on our rebuild${str(d.title) ? ` (${quoted(str(d.title))})` : ""}`;
    case "REBUILD_SCROLL":
      return `Scrolled ${num(d.pct)}% down ${str(d.path) || "/"} on our rebuild`;
    case "REBUILD_HOVER":
      return `Hovered ${quoted(str(d.label) || str(d.href) || "a link")} on our rebuild for ${formatDuration(num(d.ms))}`;
    case "REBUILD_FORM":
      return d.action === "submit"
        ? `Submitted ${str(d.form) ? quoted(str(d.form)) : "a form"} on our rebuild`
        : `Started filling ${str(d.field) ? quoted(str(d.field)) : "a form field"} on our rebuild`;
    default:
      return event.type;
  }
}

const ITEM_GROUP_LABELS: Record<string, string> = {
  intro: "Intro",
  summary: "Intro summary",
  scorecard: "Scorecard",
  finding: "Finding",
  pillar: "Why the rebuild",
  brand: "Brand",
  "case-study": "Case study",
  testimonial: "Testimonial",
  included: "Included",
  step: "Process step",
  guarantee: "Guarantee",
};

export function itemGroupLabel(group: string): string {
  return ITEM_GROUP_LABELS[group] ?? group;
}

export type Engagement = {
  /** Cards, rows and steps of the page they read or hovered, longest first. */
  items: { group: string; label: string; ms: number; viewers: number }[];
  groups: { group: string; ms: number }[];
  questions: { question: string; opens: number; ms: number }[];
  copied: { text: string; where: string; copies: number; selects: number }[];
  compare: { beforeMs: number; afterMs: number };
  fullPreview: { closes: number; ms: number };
  links: { label: string; href: string | null; kind: string; clicks: number }[];
  rebuild: {
    pages: { path: string; opens: number; maxScrollPct: number }[];
    hovers: { label: string; href: string | null; ms: number; count: number }[];
    forms: { name: string; focuses: number; submits: number }[];
  };
  counts: {
    tabAways: number;
    tabAwayMs: number;
    idles: number;
    exitIntents: number;
    scrollBacks: number;
    revisits: number;
    rageClicks: number;
    bookingStarts: number;
    shortcuts: Record<(typeof SHORTCUT_ACTIONS)[number], number>;
  };
};

/** Everything the micro-interaction events add up to, across any number of visits. */
export function engagementOf(events: EventRow[]): Engagement {
  const items = new Map<string, { group: string; label: string; ms: number; viewIds: Set<string> }>();
  const questions = new Map<string, { question: string; opens: number; ms: number }>();
  const copied = new Map<string, { text: string; where: string; copies: number; selects: number }>();
  const links = new Map<string, { label: string; href: string | null; kind: string; clicks: number }>();
  const pages = new Map<string, { path: string; opens: number; maxScrollPct: number }>();
  const hovers = new Map<string, { label: string; href: string | null; ms: number; count: number }>();
  const forms = new Map<string, { name: string; focuses: number; submits: number }>();
  const out: Engagement = {
    items: [],
    groups: [],
    questions: [],
    copied: [],
    compare: { beforeMs: 0, afterMs: 0 },
    fullPreview: { closes: 0, ms: 0 },
    links: [],
    rebuild: { pages: [], hovers: [], forms: [] },
    counts: {
      tabAways: 0,
      tabAwayMs: 0,
      idles: 0,
      exitIntents: 0,
      scrollBacks: 0,
      revisits: 0,
      rageClicks: 0,
      bookingStarts: 0,
      shortcuts: { find: 0, save: 0, bookmark: 0, print: 0 },
    },
  };
  const page = (path: string) => {
    let row = pages.get(path);
    if (!row) pages.set(path, (row = { path, opens: 0, maxScrollPct: 0 }));
    return row;
  };
  const question = (text: string) => {
    let row = questions.get(text);
    if (!row) questions.set(text, (row = { question: text, opens: 0, ms: 0 }));
    return row;
  };

  for (const event of events) {
    const d = rec(event.data);
    switch (event.type) {
      case "ITEM_DWELL": {
        const group = str(d.group);
        const label = str(d.label);
        if (!group || !label) break;
        const key = `${group}\u0000${label}`;
        let row = items.get(key);
        if (!row) items.set(key, (row = { group, label, ms: 0, viewIds: new Set() }));
        row.ms += num(d.ms);
        if (event.viewId) row.viewIds.add(event.viewId);
        break;
      }
      case "FAQ_OPEN":
        question(str(d.question)).opens += 1;
        break;
      case "FAQ_CLOSE":
        question(str(d.question)).ms += num(d.ms);
        break;
      case "TEXT_COPY":
      case "TEXT_SELECT": {
        const text = str(d.text);
        if (!text) break;
        const key = `${str(d.where)}\u0000${text}`;
        let row = copied.get(key);
        if (!row) copied.set(key, (row = { text, where: str(d.where) || "page", copies: 0, selects: 0 }));
        if (event.type === "TEXT_COPY") row.copies += 1;
        else row.selects += 1;
        break;
      }
      case "COMPARE_HOVER":
        if (event.side === "BEFORE") out.compare.beforeMs += num(d.ms);
        else if (event.side === "AFTER") out.compare.afterMs += num(d.ms);
        break;
      case "FULL_PREVIEW_CLOSE":
        out.fullPreview.closes += 1;
        out.fullPreview.ms += num(d.ms);
        break;
      case "LINK_CLICK": {
        const label = str(d.label) || str(d.href) || "Unlabelled";
        const key = `${label}\u0000${str(d.href)}`;
        let row = links.get(key);
        if (!row) links.set(key, (row = { label, href: nonEmpty(d.href), kind: str(d.kind), clicks: 0 }));
        row.clicks += 1;
        break;
      }
      case "REBUILD_PAGE":
        page(str(d.path) || "/").opens += 1;
        break;
      case "REBUILD_SCROLL": {
        const row = page(str(d.path) || "/");
        row.maxScrollPct = Math.max(row.maxScrollPct, num(d.pct));
        break;
      }
      case "REBUILD_HOVER": {
        const label = str(d.label) || str(d.href) || "Unlabelled";
        const key = `${label}\u0000${str(d.href)}`;
        let row = hovers.get(key);
        if (!row) hovers.set(key, (row = { label, href: nonEmpty(d.href), ms: 0, count: 0 }));
        row.ms += num(d.ms);
        row.count += 1;
        break;
      }
      case "REBUILD_FORM": {
        const name = str(d.field) || str(d.form) || "A form";
        let row = forms.get(name);
        if (!row) forms.set(name, (row = { name, focuses: 0, submits: 0 }));
        if (d.action === "submit") row.submits += 1;
        else row.focuses += 1;
        break;
      }
      case "TAB_AWAY":
        out.counts.tabAways += 1;
        out.counts.tabAwayMs += num(d.ms);
        break;
      case "IDLE":
        out.counts.idles += 1;
        break;
      case "EXIT_INTENT":
        out.counts.exitIntents += 1;
        break;
      case "SCROLL_BACK":
        out.counts.scrollBacks += 1;
        break;
      case "SECTION_REVISIT":
        out.counts.revisits += 1;
        break;
      case "RAGE_CLICK":
        out.counts.rageClicks += 1;
        break;
      case "BOOKING_START":
        out.counts.bookingStarts += 1;
        break;
      case "SHORTCUT": {
        const action = str(d.action) as (typeof SHORTCUT_ACTIONS)[number];
        if (action in out.counts.shortcuts) out.counts.shortcuts[action] += 1;
        break;
      }
    }
  }

  const byMs = <T extends { ms: number }>(a: T, b: T) => b.ms - a.ms;
  out.items = [...items.values()].map(({ viewIds, ...row }) => ({ ...row, viewers: viewIds.size })).sort(byMs);
  const groups = new Map<string, number>();
  for (const item of out.items) groups.set(item.group, (groups.get(item.group) ?? 0) + item.ms);
  out.groups = [...groups].map(([group, ms]) => ({ group, ms })).sort(byMs);
  out.questions = [...questions.values()].sort((a, b) => b.ms - a.ms || b.opens - a.opens);
  out.copied = [...copied.values()].sort((a, b) => b.copies - a.copies || b.selects - a.selects);
  out.links = [...links.values()].sort((a, b) => b.clicks - a.clicks);
  out.rebuild.pages = [...pages.values()].sort((a, b) => b.opens - a.opens || b.maxScrollPct - a.maxScrollPct);
  out.rebuild.hovers = [...hovers.values()].sort(byMs);
  out.rebuild.forms = [...forms.values()].sort((a, b) => b.submits - a.submits || b.focuses - a.focuses);
  return out;
}

export type TopicKey = "numbers" | "design" | "proof" | "offer" | "doubts" | "booking";

const TOPICS: Record<TopicKey, { label: string; sections: SectionKey[]; groups: string[]; advice: string }> = {
  numbers: {
    label: "The numbers",
    sections: ["scorecard", "findings"],
    groups: ["scorecard", "finding"],
    advice: "They went for the measurements. Open the call with the gaps between their site and the rebuild, one metric at a time.",
  },
  design: {
    label: "The rebuild itself",
    sections: ["compare", "rebuild"],
    groups: ["pillar", "brand"],
    advice: "They spent their time on the rebuild itself. Lead with how it looks and feels, and walk the call through the full preview.",
  },
  proof: {
    label: "Proof",
    sections: ["proof"],
    groups: ["case-study", "testimonial"],
    advice: "They went looking for evidence. Lead with the closest case study and the result that matches their business.",
  },
  offer: {
    label: "What they get",
    sections: ["offer"],
    groups: ["included", "step", "guarantee"],
    advice: "They studied the scope and the process. Lead with what is included, the timeline and the guarantee.",
  },
  doubts: {
    label: "Questions and doubts",
    sections: ["faq"],
    groups: ["question"],
    advice: "They went to the FAQ, so something is unresolved. Ask which question mattered and answer it before anything else.",
  },
  booking: {
    label: "Booking a call",
    sections: ["cta"],
    groups: [],
    advice: "They spent time at the calendar. They are close: follow up fast with a specific time.",
  },
};

export type SellingAngle = {
  topics: { key: TopicKey; label: string; ms: number; share: number }[];
  lead: { key: TopicKey; label: string; advice: string; reasons: string[] } | null;
};

/** The least total time worth drawing a conclusion from. */
export const MIN_ANGLE_MS = 15_000;

/**
 * Where their attention went, in the pitch's own terms, and the angle that follows from it.
 * Section time says where the visitor was; the item and question events say what in it they read.
 */
export function sellingAngle(sectionMs: Partial<Record<SectionKey, number>>, engagement: Engagement): SellingAngle {
  const topics = (Object.keys(TOPICS) as TopicKey[]).map((key) => {
    const topic = TOPICS[key];
    let ms = topic.sections.reduce((sum, section) => sum + (sectionMs[section] ?? 0), 0);
    // Time inside the full preview isn't section time (it covers the page), so it is added here.
    if (key === "design") ms += engagement.fullPreview.ms;
    return { key, label: topic.label, ms, share: 0 };
  });
  const total = topics.reduce((sum, topic) => sum + topic.ms, 0);
  for (const topic of topics) topic.share = total > 0 ? topic.ms / total : 0;
  topics.sort((a, b) => b.ms - a.ms);

  const top = topics[0];
  if (!top || top.ms < MIN_ANGLE_MS) return { topics, lead: null };

  const reasons: string[] = [`${Math.round(top.share * 100)}% of the time they spent on the pitch (${formatDuration(top.ms)})`];
  for (const item of engagement.items.filter((i) => TOPICS[top.key].groups.includes(i.group)).slice(0, 2)) {
    reasons.push(`Read ${quoted(item.label)} for ${formatDuration(item.ms)}`);
  }
  if (top.key === "doubts") {
    for (const q of engagement.questions.slice(0, 2)) reasons.push(`Opened ${quoted(q.question)}`);
  }
  if (top.key === "design" && engagement.fullPreview.closes > 0) {
    reasons.push(`${formatDuration(engagement.fullPreview.ms)} in the full preview`);
  }
  if (top.key === "booking" && engagement.counts.bookingStarts > 0) reasons.push("Clicked into the calendar");
  return { topics, lead: { key: top.key, label: top.label, advice: TOPICS[top.key].advice, reasons } };
}

export type TopClick = { label: string; href: string | null; path: string; count: number };

/** The most-clicked elements on our rebuild, merging clicks on the same label, link and page. */
export function topClicks(clicks: Pick<SiteClickData, "label" | "tag" | "href" | "path">[], limit = 10): TopClick[] {
  const counts = new Map<string, TopClick>();
  for (const click of clicks) {
    const label = click.label || (click.tag ? `<${click.tag}>` : "Unlabelled area");
    const key = JSON.stringify([click.path, label, click.href ?? ""]);
    const existing = counts.get(key);
    if (existing) existing.count += 1;
    else counts.set(key, { label, href: click.href, path: click.path, count: 1 });
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)).slice(0, limit);
}

export type Heat = "hot" | "warm" | "cold" | "unopened";

export type LeadTotals = {
  visits: number;
  /** Visits coming back from a browser that opened the link before. */
  returningVisits: number;
  activeMs: number;
  maxScrollPct: number;
  ctaClicks: number;
  /** Clicks into either live site, plus exact clicks on our rebuild. */
  siteInteractions: number;
  /** Times the full preview of the rebuild was opened. */
  fullPreviewOpens: number;
  /** Times they clicked into the booking calendar. */
  bookingStarts?: number;
  /** Times they copied text, searched the page, saved, bookmarked or printed it. */
  keepsakes?: number;
};

export const HOT_ACTIVE_MS = 3 * 60_000;
export const HOT_RETURNING_ACTIVE_MS = 2 * 60_000;
export const WARM_ACTIVE_MS = 45_000;

/** How interested a lead is. The rules are few on purpose, so the reason explains the level completely. */
export function heatOf(t: LeadTotals): { heat: Heat; reason: string } {
  if (t.visits === 0) return { heat: "unopened", reason: "Not opened yet" };
  const time = formatDuration(t.activeMs);

  if (t.ctaClicks > 0) return { heat: "hot", reason: t.ctaClicks > 1 ? `Clicked Book ${t.ctaClicks} times` : "Clicked Book" };
  if ((t.bookingStarts ?? 0) > 0) return { heat: "hot", reason: "Started picking a time" };
  if (t.returningVisits > 0 && t.activeMs >= HOT_RETURNING_ACTIVE_MS) {
    return { heat: "hot", reason: `Came back, ${time} on the page` };
  }
  if (t.activeMs >= HOT_ACTIVE_MS) return { heat: "hot", reason: `${time} on the page` };

  if (t.fullPreviewOpens > 0) return { heat: "warm", reason: "Opened the full preview" };
  if ((t.keepsakes ?? 0) > 0) return { heat: "warm", reason: "Copied, searched, saved or printed the page" };
  if (t.siteInteractions > 0) return { heat: "warm", reason: "Clicked around inside the sites" };
  if (t.activeMs >= WARM_ACTIVE_MS) return { heat: "warm", reason: `${time} on the page` };
  if (t.maxScrollPct >= 60) return { heat: "warm", reason: `Scrolled ${t.maxScrollPct}% of the page` };

  return { heat: "cold", reason: t.activeMs >= 1000 ? `Opened, left after ${time}` : "Opened, left right away" };
}
