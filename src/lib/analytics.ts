// Shared by the tracking API routes, the preview page (client) and the admin
// dashboards. Only relative imports: this file is compiled into the plain-node
// test build.
import { z } from "zod";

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
]);
export type EventInput = z.infer<typeof eventInputSchema>;
export type TrackableEvent = EventInput extends infer E ? (E extends { viewId: string } ? Omit<E, "viewId"> : never) : never;

export const pingInputSchema = z.object({
  viewId,
  activeMs: z.number().min(0).max(VIEW_TTL_MS).transform((value) => Math.round(value)),
  maxScrollPct: percent,
});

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
