import "server-only";
import { heatOf, type Heat, type LeadTotals } from "./analytics";
import { prisma } from "./prisma";

export type LeadHeat = LeadTotals & { heat: Heat; reason: string; lastOpened: Date | null };

const EMPTY: LeadTotals = {
  visits: 0,
  returningVisits: 0,
  activeMs: 0,
  maxScrollPct: 0,
  ctaClicks: 0,
  siteInteractions: 0,
  fullPreviewOpens: 0,
  bookingStarts: 0,
  keepsakes: 0,
};

/** Interest per lead, all time. Leads with no visits are absent; use `leadHeatFor`. */
export async function heatByLead(previewIds?: string[]): Promise<Map<string, LeadHeat>> {
  const where = previewIds ? { previewId: { in: previewIds } } : {};

  const [views, visitors, events] = await Promise.all([
    prisma.previewView.groupBy({
      by: ["previewId"],
      where,
      _count: { _all: true },
      _sum: { activeMs: true },
      _max: { maxScrollPct: true, openedAt: true },
    }),
    prisma.previewView.groupBy({ by: ["previewId", "visitorId"], where: { ...where, visitorId: { not: null } }, _count: { _all: true } }),
    prisma.previewEvent.groupBy({
      by: ["previewId", "type"],
      where: { ...where, type: { in: ["CTA_CLICK", "SITE_INTERACTION", "SITE_CLICK", "FULL_PREVIEW_OPEN", "BOOKING_START", "TEXT_COPY", "SHORTCUT"] } },
      _count: { _all: true },
    }),
  ]);

  const totals = new Map<string, LeadTotals & { lastOpened: Date | null }>();
  for (const v of views) {
    totals.set(v.previewId, {
      ...EMPTY,
      visits: v._count._all,
      activeMs: v._sum.activeMs ?? 0,
      maxScrollPct: v._max.maxScrollPct ?? 0,
      lastOpened: v._max.openedAt,
    });
  }
  // Every visit after a browser's first is a return.
  for (const v of visitors) {
    const t = totals.get(v.previewId);
    if (t && v._count._all > 1) t.returningVisits += v._count._all - 1;
  }
  for (const e of events) {
    const t = totals.get(e.previewId);
    if (!t) continue;
    if (e.type === "CTA_CLICK") t.ctaClicks += e._count._all;
    else if (e.type === "FULL_PREVIEW_OPEN") t.fullPreviewOpens += e._count._all;
    else if (e.type === "BOOKING_START") t.bookingStarts = (t.bookingStarts ?? 0) + e._count._all;
    else if (e.type === "TEXT_COPY" || e.type === "SHORTCUT") t.keepsakes = (t.keepsakes ?? 0) + e._count._all;
    else t.siteInteractions += e._count._all;
  }

  return new Map([...totals].map(([id, t]) => [id, { ...t, ...heatOf(t) }]));
}

export function leadHeatFor(map: Map<string, LeadHeat>, previewId: string): LeadHeat {
  return map.get(previewId) ?? { ...EMPTY, lastOpened: null, ...heatOf(EMPTY) };
}
