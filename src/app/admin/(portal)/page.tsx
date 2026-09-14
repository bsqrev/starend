import Link from "next/link";
import { RangeTabs, StatCard, VisitActivity, deviceLabel } from "@/components/admin/analytics-bits";
import { HeatBadge } from "@/components/admin/heat-badge";
import { Badge } from "@/components/ui/badge";
import { formatDuration, formatShare, parseRange, rangeStart, summarizeVisit, type Heat } from "@/lib/analytics";
import { requireAdmin } from "@/lib/auth-guard";
import { heatByLead, leadHeatFor } from "@/lib/lead-heat.server";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

const HEAT_ORDER: Record<Heat, number> = { hot: 0, warm: 1, cold: 2, unopened: 3 };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ range?: string | string[] }> }) {
  await requireAdmin();
  const range = parseRange((await searchParams).range);
  const since = rangeStart(range, new Date());
  const inViews = since ? { openedAt: { gte: since } } : {};
  const inEvents = since ? { createdAt: { gte: since } } : {};

  const [leads, opens, timed, visitsByLead, timedByLead, eventsByLead, ctaVisits, recentVisits, heat] = await Promise.all([
    prisma.preview.findMany({ select: { id: true, company: true, status: true }, orderBy: { company: "asc" } }),
    prisma.previewView.count({ where: inViews }),
    // Visits from before time tracking existed have 0ms; leave them out of averages.
    prisma.previewView.aggregate({ where: { ...inViews, activeMs: { gt: 0 } }, _avg: { activeMs: true } }),
    prisma.previewView.groupBy({ by: ["previewId"], where: inViews, _count: { _all: true }, _max: { openedAt: true } }),
    prisma.previewView.groupBy({ by: ["previewId"], where: { ...inViews, activeMs: { gt: 0 } }, _avg: { activeMs: true } }),
    prisma.previewEvent.groupBy({ by: ["previewId", "type", "side"], where: inEvents, _count: { _all: true } }),
    prisma.previewEvent.findMany({ where: { ...inEvents, type: "CTA_CLICK" }, distinct: ["viewId"], select: { previewId: true } }),
    prisma.previewView.findMany({
      where: inViews,
      orderBy: { openedAt: "desc" },
      take: 20,
      select: {
        id: true,
        openedAt: true,
        device: true,
        activeMs: true,
        preview: { select: { id: true, company: true } },
        events: { select: { type: true, side: true } },
      },
    }),
    // Interest is all time, whatever range is selected: a lead that was hot last month still is.
    heatByLead(),
  ]);

  const countEvents = (type: string, options: { previewId?: string; side?: string } = {}) =>
    eventsByLead
      .filter((row) => row.type === type)
      .filter((row) => options.previewId === undefined || row.previewId === options.previewId)
      .filter((row) => options.side === undefined || row.side === options.side)
      .reduce((sum, row) => sum + row._count._all, 0);

  const ctaByLead = new Map<string, number>();
  for (const visit of ctaVisits) ctaByLead.set(visit.previewId, (ctaByLead.get(visit.previewId) ?? 0) + 1);
  const visitsMap = new Map(visitsByLead.map((row) => [row.previewId, row]));
  const timedMap = new Map(timedByLead.map((row) => [row.previewId, row._avg.activeMs]));
  const published = leads.filter((lead) => lead.status === "PUBLISHED").length;

  const rows = leads
    .map((lead) => ({
      ...lead,
      opens: visitsMap.get(lead.id)?._count._all ?? 0,
      lastOpened: visitsMap.get(lead.id)?._max.openedAt ?? null,
      avgMs: timedMap.get(lead.id) ?? null,
      ctaVisits: ctaByLead.get(lead.id) ?? 0,
      rebuildClicks: countEvents("SITE_CLICK", { previewId: lead.id }),
      theirSite: countEvents("SITE_INTERACTION", { previewId: lead.id, side: "BEFORE" }),
      heat: leadHeatFor(heat, lead.id),
    }))
    .filter((row) => row.status === "PUBLISHED" || row.opens > 0)
    .sort((a, b) => HEAT_ORDER[a.heat.heat] - HEAT_ORDER[b.heat.heat] || b.opens - a.opens || a.company.localeCompare(b.company));
  const hotLeads = [...heat.values()].filter((h) => h.heat === "hot").length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-medium tracking-[-0.03em]">Dashboard</h1>
          <p className="mt-1 text-[14px] text-ev-muted">
            How leads use their pages. Visits by signed-in admins aren&rsquo;t counted.
          </p>
        </div>
        <RangeTabs current={range} basePath="/admin" />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 lg:grid-cols-3">
        <StatCard label="Opens" value={String(opens)} hint="Times a lead's link was opened" />
        <StatCard label="Leads that opened" value={String(visitsByLead.length)} hint={`of ${published} published · ${hotLeads} hot`} />
        <StatCard
          label="Visits that clicked Book"
          value={String(ctaVisits.length)}
          hint={opens > 0 ? `${formatShare(ctaVisits.length, opens)} of opens` : undefined}
        />
        <StatCard label="Avg. time on page" value={formatDuration(timed._avg.activeMs)} />
        <StatCard label="Clicks on our rebuilds" value={String(countEvents("SITE_CLICK"))} hint="Needs the tracking snippet on the rebuild" />
        <StatCard label="Clicks into their sites" value={String(countEvents("SITE_INTERACTION", { side: "BEFORE" }))} />
      </div>

      <section className="mt-10">
        <h2 className="text-[16px] font-medium tracking-[-0.01em]">By lead</h2>
        {rows.length === 0 ? (
          <p className="mt-3 text-[13px] text-ev-muted">
            No published leads yet. <Link href="/admin/leads" className="underline underline-offset-2">Go to Leads</Link>
          </p>
        ) : (
          <>
          {/* Phones: cards instead of a table that scrolls sideways. */}
          <ul className="mt-3 space-y-3 md:hidden">
            {rows.map((row) => (
              <li key={row.id}>
                <Link href={`/admin/previews/${row.id}#analytics`} className="block rounded-[8px] border border-ev-panel bg-ev-surface p-4 active:bg-ev-hover">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-medium">{row.company}</span>
                    <HeatBadge heat={row.heat.heat} reason={row.heat.reason} />
                  </div>
                  {row.heat.heat !== "unopened" && <p className="mt-1 text-[12.5px] text-ev-muted">{row.heat.reason}</p>}
                  <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-ev-panel pt-3 text-[12.5px]">
                    <div>
                      <dt className="text-ev-muted">Opens</dt>
                      <dd className="mt-0.5 tabular-nums">{row.opens}</dd>
                    </div>
                    <div>
                      <dt className="text-ev-muted">Avg. time</dt>
                      <dd className="mt-0.5 tabular-nums">{formatDuration(row.avgMs)}</dd>
                    </div>
                    <div>
                      <dt className="text-ev-muted">Clicked Book</dt>
                      <dd className="mt-0.5 tabular-nums">{row.ctaVisits}</dd>
                    </div>
                  </dl>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-3 hidden overflow-x-auto rounded-[8px] border border-ev-panel bg-ev-surface md:block">
            <table className="w-full min-w-[820px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-ev-panel text-[11px] font-medium uppercase tracking-[0.12em] text-ev-muted">
                  <th className="px-5 py-3 font-medium">Lead</th>
                  <th className="px-5 py-3 font-medium">Interest</th>
                  <th className="px-5 py-3 font-medium">Opens</th>
                  <th className="px-5 py-3 font-medium">Last opened</th>
                  <th className="px-5 py-3 font-medium">Avg. time</th>
                  <th className="px-5 py-3 font-medium">Clicked Book</th>
                  <th className="px-5 py-3 font-medium">Rebuild clicks</th>
                  <th className="px-5 py-3 font-medium">Their site</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-ev-panel last:border-0 hover:bg-ev-hover">
                    <td className="px-5 py-3.5">
                      <Link href={`/admin/previews/${row.id}#analytics`} className="font-medium hover:underline">
                        {row.company}
                      </Link>
                      {row.status !== "PUBLISHED" && (
                        <Badge variant="neutral" className="ml-2">
                          Draft
                        </Badge>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <HeatBadge heat={row.heat.heat} reason={row.heat.reason} />
                    </td>
                    <td className="px-5 py-3.5 tabular-nums">{row.opens}</td>
                    <td className="px-5 py-3.5 text-ev-body">{formatDateTime(row.lastOpened)}</td>
                    <td className="px-5 py-3.5 tabular-nums">{formatDuration(row.avgMs)}</td>
                    <td className="px-5 py-3.5 tabular-nums">
                      {row.ctaVisits > 0 ? <Badge variant="emphasis">{row.ctaVisits}</Badge> : <span className="text-ev-faint">0</span>}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums">{row.rebuildClicks}</td>
                    <td className="px-5 py-3.5 tabular-nums">{row.theirSite}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-[16px] font-medium tracking-[-0.01em]">Recent visits</h2>
        {recentVisits.length === 0 ? (
          <p className="mt-3 text-[13px] text-ev-muted">No visits in this period.</p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-[8px] border border-ev-panel bg-ev-surface">
            <table className="w-full min-w-[820px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-ev-panel text-[11px] font-medium uppercase tracking-[0.12em] text-ev-muted">
                  <th className="px-5 py-3 font-medium">When</th>
                  <th className="px-5 py-3 font-medium">Lead</th>
                  <th className="px-5 py-3 font-medium">Device</th>
                  <th className="px-5 py-3 font-medium">Time on page</th>
                  <th className="px-5 py-3 font-medium">What they did</th>
                </tr>
              </thead>
              <tbody>
                {recentVisits.map((visit) => (
                  <tr key={visit.id} className="border-b border-ev-panel last:border-0">
                    <td className="whitespace-nowrap px-5 py-3.5 text-ev-body">{formatDateTime(visit.openedAt)}</td>
                    <td className="px-5 py-3.5">
                      <Link href={`/admin/previews/${visit.preview.id}#analytics`} className="font-medium hover:underline">
                        {visit.preview.company}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-ev-body">{deviceLabel(visit.device)}</td>
                    <td className="px-5 py-3.5 tabular-nums">{formatDuration(visit.activeMs)}</td>
                    <td className="px-5 py-3.5">
                      <VisitActivity summary={summarizeVisit(visit.events)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
