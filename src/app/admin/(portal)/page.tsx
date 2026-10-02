import Link from "next/link";
import { RangeTabs, VisitActivity, VisitLocation, deviceLabel } from "@/components/admin/analytics-bits";
import { HeatBadge } from "@/components/admin/heat-badge";
import { buttonVariants } from "@/components/evacor-ui/button";
import { Status } from "@/components/evacor-ui/status";
import { SuiteEmpty, SuiteHero, SuitePanel } from "@/components/suite-chrome/suite-page";
import { DataTable } from "@/components/admin/data-table";
import { SUMMARY_EVENT_TYPES, formatDuration, formatShare, parseRange, rangeStart, summarizeVisit, type Heat } from "@/lib/analytics";
import { requireAdmin } from "@/lib/auth-guard";
import { heatByLead, leadHeatFor } from "@/lib/lead-heat.server";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

const HEAT_ORDER: Record<Heat, number> = { hot: 0, warm: 1, cold: 2, unopened: 3 };

/** "Good morning" and friends, by the hour in Bangladesh time like every date in the portal. */
function greeting(now: Date): string {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Dhaka" }).format(now));
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ range?: string | string[] }> }) {
  const session = await requireAdmin();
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
        city: true,
        region: true,
        country: true,
        network: true,
        ipAddress: true,
        activeMs: true,
        preview: { select: { id: true, company: true } },
        events: { where: { type: { in: [...SUMMARY_EVENT_TYPES] } }, select: { type: true, side: true } },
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

  const firstName = (session.user.name || session.user.email.split("@")[0]).trim().split(/\s+/)[0];

  return (
    <>
      <SuiteHero
        title={`${greeting(new Date())}, ${firstName}`}
        subtitle="How leads use their pages. Visits by signed-in admins aren’t counted."
        chip={`${hotLeads} hot`}
        kpis={[
          { label: "Opens", value: String(opens), meta: "Times a lead’s link was opened" },
          { label: "Leads that opened", value: String(visitsByLead.length), meta: `of ${published} published · ${hotLeads} hot` },
          {
            label: "Visits that clicked Book",
            value: String(ctaVisits.length),
            meta: opens > 0 ? `${formatShare(ctaVisits.length, opens)} of opens` : undefined,
          },
          { label: "Avg. time on page", value: formatDuration(timed._avg.activeMs) },
          { label: "Clicks on our rebuilds", value: String(countEvents("SITE_CLICK")), meta: "Needs the tracking snippet on the rebuild" },
          { label: "Clicks into their sites", value: String(countEvents("SITE_INTERACTION", { side: "BEFORE" })) },
        ]}
        actions={<RangeTabs current={range} basePath="/admin" />}
      />

      <SuitePanel title="By lead" flush={rows.length > 0}>
        {rows.length === 0 ? (
          <SuiteEmpty
            title="No published leads yet"
            body="Leads show here once their page is published or opened."
            action={
              <Link href="/admin/leads" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                Go to Leads
              </Link>
            }
          />
        ) : (
          <DataTable minWidth={820}>
            <thead>
              <tr>
                <th>Lead</th>
                <th>Interest</th>
                <th className="num">Opens</th>
                <th>Last opened</th>
                <th className="num">Avg. time</th>
                <th className="num">Clicked Book</th>
                <th className="num">Rebuild clicks</th>
                <th className="num">Their site</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/previews/${row.id}?tab=analytics`} className="font-medium text-t1 hover:underline">
                        {row.company}
                      </Link>
                      {row.status !== "PUBLISHED" && <Status>Draft</Status>}
                    </div>
                  </td>
                  <td>
                    <HeatBadge heat={row.heat.heat} reason={row.heat.reason} />
                    {row.heat.heat !== "unopened" && <div className="mt-1 text-[13px] text-t-meta">{row.heat.reason}</div>}
                  </td>
                  <td className="num">{row.opens}</td>
                  <td className="text-t-body">{formatDateTime(row.lastOpened)}</td>
                  <td className="num">{formatDuration(row.avgMs)}</td>
                  <td className="num">{row.ctaVisits > 0 ? <Status tone="mint">{row.ctaVisits}</Status> : <span className="text-t-faint">0</span>}</td>
                  <td className="num">{row.rebuildClicks}</td>
                  <td className="num">{row.theirSite}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </SuitePanel>

      <SuitePanel title="Recent visits" flush={recentVisits.length > 0} fill>
        {recentVisits.length === 0 ? (
          <SuiteEmpty title="No visits in this period" />
        ) : (
          <DataTable minWidth={980}>
            <thead>
              <tr>
                <th>When</th>
                <th>Lead</th>
                <th>Where from</th>
                <th>Device</th>
                <th className="num">Time on page</th>
                <th>What they did</th>
              </tr>
            </thead>
            <tbody>
              {recentVisits.map((visit) => (
                <tr key={visit.id}>
                  <td className="whitespace-nowrap text-t-body">{formatDateTime(visit.openedAt)}</td>
                  <td>
                    <Link href={`/admin/previews/${visit.preview.id}?tab=analytics`} className="font-medium text-t1 hover:underline">
                      {visit.preview.company}
                    </Link>
                  </td>
                  <td>
                    <VisitLocation visit={visit} showIp />
                  </td>
                  <td className="text-t-body">{deviceLabel(visit.device)}</td>
                  <td className="num">{formatDuration(visit.activeMs)}</td>
                  <td>
                    <VisitActivity summary={summarizeVisit(visit.events)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </SuitePanel>
    </>
  );
}
