// Shared by the tracking API routes, the preview page (client) and the admin
// dashboards. Only relative imports: this file is compiled into the plain-node
// test build.
import { z } from "zod";
import { SECTION_KEYS } from "./sections";

/** How often the preview page reports time on page while it's visible. */
export const HEARTBEAT_MS = 15_000;
/** Events stored per visit. Anything past this is dropped, so one tab can't flood the table. */
export const MAX_EVENTS_PER_VIEW = 500;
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

export const eventInputSchema = z.discriminatedUnion("type", [
  z.object({ viewId, type: z.literal("CTA_CLICK"), data: z.object({ href: text(300) }) }),
  z.object({
    viewId,
    type: z.literal("SITE_INTERACTION"),
    side: z.enum(["BEFORE", "AFTER"]),
    data: z.object({ split: percent, mode }),
  }),
  z.object({ viewId, type: z.literal("SITE_CLICK"), side: z.literal("AFTER"), data: siteClickDataSchema }),
  z.object({ viewId, type: z.literal("DIVIDER_MOVE"), data: z.object({ split: percent }) }),
  z.object({ viewId, type: z.literal("VIEWPORT_SWITCH"), data: z.object({ mode }) }),
  z.object({ viewId, type: z.literal("SECTION_VIEW"), data: z.object({ section: z.enum(SECTION_KEYS) }) }),
  z.object({ viewId, type: z.literal("FAQ_OPEN"), data: z.object({ question: text(160) }) }),
  z.object({ viewId, type: z.literal("FULL_PREVIEW_OPEN"), data: z.object({}) }),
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
  }
  return summary;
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
};

export const HOT_ACTIVE_MS = 3 * 60_000;
export const HOT_RETURNING_ACTIVE_MS = 2 * 60_000;
export const WARM_ACTIVE_MS = 45_000;

/** How interested a lead is. The rules are few on purpose, so the reason explains the level completely. */
export function heatOf(t: LeadTotals): { heat: Heat; reason: string } {
  if (t.visits === 0) return { heat: "unopened", reason: "Not opened yet" };
  const time = formatDuration(t.activeMs);

  if (t.ctaClicks > 0) return { heat: "hot", reason: t.ctaClicks > 1 ? `Clicked Book ${t.ctaClicks} times` : "Clicked Book" };
  if (t.returningVisits > 0 && t.activeMs >= HOT_RETURNING_ACTIVE_MS) {
    return { heat: "hot", reason: `Came back, ${time} on the page` };
  }
  if (t.activeMs >= HOT_ACTIVE_MS) return { heat: "hot", reason: `${time} on the page` };

  if (t.fullPreviewOpens > 0) return { heat: "warm", reason: "Opened the full preview" };
  if (t.siteInteractions > 0) return { heat: "warm", reason: "Clicked around inside the sites" };
  if (t.activeMs >= WARM_ACTIVE_MS) return { heat: "warm", reason: `${time} on the page` };
  if (t.maxScrollPct >= 60) return { heat: "warm", reason: `Scrolled ${t.maxScrollPct}% of the page` };

  return { heat: "cold", reason: t.activeMs >= 1000 ? `Opened, left after ${time}` : "Opened, left right away" };
}
