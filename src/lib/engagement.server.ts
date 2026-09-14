import "server-only";
import type { EngagementTotals } from "./engagement";
import { prisma } from "./prisma";

export type PreviewEngagement = EngagementTotals & { lastSeenAt: Date | null };

const EMPTY: PreviewEngagement = {
  visits: 0,
  visitors: 0,
  activeMs: 0,
  maxScroll: 0,
  ctaClicks: 0,
  siteInteractions: 0,
  lastSeenAt: null,
};

/** Engagement totals per preview id. Previews with no visits are absent; use `engagementFor`. */
export async function engagementByPreview(previewIds?: string[]): Promise<Map<string, PreviewEngagement>> {
  const where = previewIds ? { previewId: { in: previewIds } } : {};

  const [visits, visitors, events] = await Promise.all([
    prisma.previewVisit.groupBy({
      by: ["previewId"],
      where,
      _count: { _all: true },
      _sum: { activeMs: true },
      _max: { maxScroll: true, lastSeenAt: true },
    }),
    prisma.previewVisit.groupBy({ by: ["previewId", "visitorId"], where }),
    prisma.previewEvent.groupBy({
      by: ["previewId", "type"],
      where: { ...where, type: { in: ["cta", "site_interact"] } },
      _count: { _all: true },
    }),
  ]);

  const out = new Map<string, PreviewEngagement>();
  for (const v of visits) {
    out.set(v.previewId, {
      ...EMPTY,
      visits: v._count._all,
      activeMs: v._sum.activeMs ?? 0,
      maxScroll: v._max.maxScroll ?? 0,
      lastSeenAt: v._max.lastSeenAt,
    });
  }
  for (const v of visitors) {
    const e = out.get(v.previewId);
    if (e) e.visitors += 1;
  }
  for (const ev of events) {
    const e = out.get(ev.previewId);
    if (!e) continue;
    if (ev.type === "cta") e.ctaClicks = ev._count._all;
    else e.siteInteractions = ev._count._all;
  }
  return out;
}

export function engagementFor(map: Map<string, PreviewEngagement>, previewId: string): PreviewEngagement {
  return map.get(previewId) ?? EMPTY;
}
