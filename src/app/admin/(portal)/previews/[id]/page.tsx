import Link from "next/link";
import { notFound } from "next/navigation";
import { VisitActivity, VisitLocation, deviceLabel } from "@/components/admin/analytics-bits";
import {
  BehaviourPanel,
  CaredAboutPanel,
  RebuildActivityPanel,
  SellingAnglePanel,
  VisitTimelinePanel,
} from "@/components/admin/micro-interactions";
import ClickMap, { type ClickMapPage } from "@/components/admin/click-map";
import { CopyField } from "@/components/admin/copy-button";
import { DataTable } from "@/components/admin/data-table";
import EmbedStatus from "@/components/admin/embed-status";
import { HeatBadge } from "@/components/admin/heat-badge";
import PreviewForm from "@/components/admin/preview-form";
import StatusControls from "@/components/admin/status-controls";
import { buttonVariants } from "@/components/evacor-ui/button";
import { Status } from "@/components/evacor-ui/status";
import { SuiteHero, SuiteKpis, SuitePanel } from "@/components/suite-chrome/suite-page";
import {
  ENGAGEMENT_EVENT_TYPES,
  SUMMARY_EVENT_TYPES,
  engagementOf,
  formatDuration,
  formatShare,
  parseSectionMs,
  sellingAngle,
  siteClickDataSchema,
  summarizeVisit,
  topClicks,
  type SiteClickData,
} from "@/lib/analytics";
import { requireAdmin } from "@/lib/auth-guard";
import { heatByLead, leadHeatFor } from "@/lib/lead-heat.server";
import { getLibrary } from "@/lib/library.server";
import { prisma } from "@/lib/prisma";
import { displayDomain, toFormValues } from "@/lib/preview-model";
import { appOrigin, publicPreviewUrl } from "@/lib/public-url";
import { SECTION_KEYS, sectionLabel, type SectionKey } from "@/lib/sections";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Clicks from narrower windows land on a different layout, so the map only uses desktop-sized ones. */
const MIN_MAP_VIEWPORT = 1024;

export default async function EditPreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ visit?: string | string[] }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const visitParam = (await searchParams).visit;
  const requestedVisit = Array.isArray(visitParam) ? visitParam[0] : visitParam;

  const [preview, visitCount, timed, eventCounts, ctaVisits, siteClickRows, visits, heatMap, sectionRows, fullPreviewVisits, microRows] = await Promise.all([
    prisma.preview.findUnique({ where: { id } }),
    prisma.previewView.count({ where: { previewId: id } }),
    prisma.previewView.aggregate({ where: { previewId: id, activeMs: { gt: 0 } }, _avg: { activeMs: true } }),
    prisma.previewEvent.groupBy({ by: ["type", "side"], where: { previewId: id }, _count: { _all: true } }),
    prisma.previewEvent.findMany({ where: { previewId: id, type: "CTA_CLICK" }, distinct: ["viewId"], select: { viewId: true } }),
    prisma.previewEvent.findMany({
      where: { previewId: id, type: "SITE_CLICK" },
      orderBy: { createdAt: "desc" },
      take: 2000,
      select: { data: true },
    }),
    prisma.previewView.findMany({
      where: { previewId: id },
      orderBy: { openedAt: "desc" },
      take: 25,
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
        maxScrollPct: true,
        lastSection: true,
        events: { where: { type: { in: [...SUMMARY_EVENT_TYPES] } }, select: { type: true, side: true } },
      },
    }),
    heatByLead([id]),
    prisma.previewView.findMany({ where: { previewId: id }, orderBy: { openedAt: "desc" }, take: 2000, select: { sectionMs: true, lastSection: true } }),
    prisma.previewEvent.findMany({ where: { previewId: id, type: "FULL_PREVIEW_OPEN" }, distinct: ["viewId"], select: { viewId: true } }),
    // The micro-interactions, newest first so a very busy lead keeps its latest.
    prisma.previewEvent.findMany({
      where: { previewId: id, type: { in: [...ENGAGEMENT_EVENT_TYPES] } },
      orderBy: { createdAt: "desc" },
      take: 20000,
      select: { type: true, side: true, viewId: true, data: true },
    }),
  ]);
  if (!preview) notFound();

  // The visit whose timeline is shown: the one asked for (only if it belongs to this lead), else the latest.
  const timelineVisit = visits.find((visit) => visit.id === requestedVisit) ?? visits[0] ?? null;
  const timelineEvents = timelineVisit
    ? await prisma.previewEvent.findMany({
        where: { previewId: id, viewId: timelineVisit.id },
        orderBy: { createdAt: "asc" },
        take: 2000,
        select: { type: true, side: true, data: true, createdAt: true },
      })
    : [];
  const engagement = engagementOf(microRows);
  const heat = leadHeatFor(heatMap, id);

  // Per section: how many visits got there, time spent, and how many ended there.
  // Visits from before section tracking have no section data and are left out.
  const sectionVisits = sectionRows.filter((row) => row.lastSection);
  const sections = SECTION_KEYS.map((key) => {
    let reached = 0;
    let ms = 0;
    let stopped = 0;
    for (const row of sectionVisits) {
      const time = parseSectionMs(row.sectionMs)[key] ?? 0;
      if (time > 0 || row.lastSection === key) reached += 1;
      ms += time;
      if (row.lastSection === key) stopped += 1;
    }
    return { key, reached, ms, stopped };
  }).filter((s) => s.reached > 0);
  const maxSectionMs = Math.max(1, ...sections.map((s) => s.ms));
  const angle = sellingAngle(
    Object.fromEntries(sections.map((s) => [s.key, s.ms])) as Partial<Record<SectionKey, number>>,
    engagement,
  );

  const published = preview.status === "PUBLISHED";
  const countEvents = (type: string, side?: string) =>
    eventCounts
      .filter((row) => row.type === type && (side === undefined || row.side === side))
      .reduce((sum, row) => sum + row._count._all, 0);

  const clicks: SiteClickData[] = siteClickRows.flatMap((row) => {
    const parsed = siteClickDataSchema.safeParse(row.data);
    return parsed.success ? [parsed.data] : [];
  });
  const mapClicks = clicks.filter((click) => click.mode === "desktop" && click.viewportWidth >= MIN_MAP_VIEWPORT);
  const pagesByPath = new Map<string, ClickMapPage>();
  for (const click of mapClicks) {
    const page = pagesByPath.get(click.path) ?? { path: click.path, clicks: [] };
    page.clicks.push({ x: click.x, y: click.y, docWidth: click.docWidth, docHeight: click.docHeight });
    pagesByPath.set(click.path, page);
  }
  const mapPages = [...pagesByPath.values()].sort((a, b) => b.clicks.length - a.clicks.length);
  const ranked = topClicks(clicks);
  const snippetTag = `<script src="${appOrigin()}/embed/track.js" defer></script>`;
  const rebuildDomain = displayDomain(preview.rebuildUrl);

  const clickGap = clicks.length - mapClicks.length;

  return (
    <>
      <SuiteHero
        title={preview.company}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            {published ? <Status tone="sky">Published</Status> : <Status>Draft</Status>}
            <HeatBadge heat={heat.heat} reason={heat.reason} />
            {heat.heat !== "unopened" && <span>{heat.reason}</span>}
          </span>
        }
        actions={
          <>
            <Link href="/admin/leads" className={buttonVariants({ variant: "secondary", size: "sm" })}>
              Back to leads
            </Link>
            <a href="#form-lead" className={buttonVariants({ variant: "secondary", size: "sm" })}>
              Edit name and link
            </a>
            <a href="#analytics" className={buttonVariants({ variant: "secondary", size: "sm" })}>
              Jump to analytics
            </a>
          </>
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <PreviewForm
          mode="edit"
          id={preview.id}
          published={published}
          defaultValues={toFormValues(preview)}
          publicBase={`${appOrigin()}/web/`}
          libraryFindings={(await getLibrary()).findings}
        />

        <aside className="order-first flex min-w-0 flex-col gap-4 lg:sticky lg:top-[72px] lg:order-none">
          <StatusControls
            id={preview.id}
            published={published}
            publicUrl={publicPreviewUrl(preview.slug)}
            publishedAt={formatDateTime(preview.publishedAt)}
          />

          <EmbedStatus
            id={preview.id}
            checkedAt={formatDateTime(preview.embedCheckedAt)}
            sides={[
              { label: "Their site", url: preview.currentUrl, frameable: preview.currentFrameable, note: preview.currentEmbedNote, usingScreenshot: preview.beforeKind === "IMAGE" },
              { label: "Our rebuild", url: preview.rebuildUrl, frameable: preview.rebuildFrameable, note: preview.rebuildEmbedNote, usingScreenshot: false },
            ]}
          />
        </aside>
      </div>

      <SuitePanel id="analytics" title="Analytics" meta="All time. Visits by signed-in admins aren’t counted." className="scroll-mt-20">
        <div className="-mt-[18px]">
          <SuiteKpis
            kpis={[
              { label: "Opens", value: String(visitCount) },
              { label: "Avg. time on page", value: formatDuration(timed._avg.activeMs) },
              {
                label: "Visits that clicked Book",
                value: String(ctaVisits.length),
                meta: visitCount > 0 ? `${formatShare(ctaVisits.length, visitCount)} of opens` : undefined,
              },
              { label: "Clicks on our rebuild", value: String(countEvents("SITE_CLICK")) },
              { label: "Clicks into their site", value: String(countEvents("SITE_INTERACTION", "BEFORE")) },
              {
                label: "Visits that opened full preview",
                value: String(fullPreviewVisits.length),
                meta: visitCount > 0 ? `${formatShare(fullPreviewVisits.length, visitCount)} of opens` : undefined,
              },
            ]}
          />
        </div>
      </SuitePanel>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <SuitePanel title="Where they clicked on our rebuild">
          <p className="m-0 mb-4 max-w-[70ch] text-[13px] leading-normal text-t-meta">
            Desktop clicks on {rebuildDomain}, as dots. Positions are approximate when the visitor&rsquo;s window wasn&rsquo;t
            1440px wide.
            {clickGap > 0 &&
              ` ${clickGap} click${clickGap === 1 ? "" : "s"} from phones or small windows are listed on the right but not mapped.`}
          </p>
          {mapPages.length > 0 ? (
            <ClickMap rebuildUrl={preview.rebuildUrl} pages={mapPages} />
          ) : (
            <p className="m-0 text-[13px] text-t-meta">
              {preview.rebuildHasSnippet === false
                ? "No clicks yet: the tracking snippet isn't on the rebuild (see Click tracking)."
                : "No desktop clicks on our rebuild yet."}
            </p>
          )}
        </SuitePanel>

        <div className="flex min-w-0 flex-col gap-4">
          <SuitePanel title="Most clicked">
            {ranked.length === 0 ? (
              <p className="m-0 text-[13px] text-t-meta">Nothing yet.</p>
            ) : (
              <ol className="m-0 flex list-none flex-col gap-2.5 p-0 text-[13px]">
                {ranked.map((item) => (
                  <li key={`${item.path}|${item.label}|${item.href ?? ""}`} className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-t1" title={item.label}>
                        {item.label}
                      </span>
                      <span className="block truncate font-mono text-[12px] text-t-meta" title={item.href ?? item.path}>
                        {item.href ?? item.path}
                      </span>
                    </span>
                    <span className="font-medium text-t-body tabular-nums">{item.count}</span>
                  </li>
                ))}
              </ol>
            )}
          </SuitePanel>

          <SuitePanel title="Click tracking">
            <p className="m-0 mb-4 text-[13px] leading-normal text-t-meta">
              {preview.rebuildHasSnippet === true
                ? `Installed on ${rebuildDomain}.`
                : preview.rebuildHasSnippet === false
                  ? `Not found on ${rebuildDomain}. Add this line to the rebuild's <head> and redeploy it, then press Re-check under Embedding.`
                  : `Not checked yet. Add this line to the rebuild's <head>, then press Re-check under Embedding.`}{" "}
              Clicks on the lead&rsquo;s own site can&rsquo;t be tracked; we only see that they clicked into it.
            </p>
            <CopyField text={snippetTag} label="Copy snippet" />
          </SuitePanel>
        </div>
      </div>

      {visitCount > 0 && (
        <>
          <SellingAnglePanel angle={angle} />
          <CaredAboutPanel engagement={engagement} />
          <BehaviourPanel engagement={engagement} visitCount={visitCount} />
          <RebuildActivityPanel engagement={engagement} snippetInstalled={preview.rebuildHasSnippet} />
        </>
      )}

      {sections.length > 0 && (
        <SuitePanel
          title="By section"
          meta="In page order. Reached is the share of visits that got to a section; Left here is where visits ended."
          flush
        >
          <DataTable minWidth={600}>
            <thead>
              <tr>
                <th>Section</th>
                <th className="num">Reached</th>
                <th className="w-[35%]">Time spent</th>
                <th className="num">Left here</th>
              </tr>
            </thead>
            <tbody>
              {sections.map((s) => (
                <tr key={s.key}>
                  <td className="font-medium text-t1">{sectionLabel(s.key)}</td>
                  <td className="num">{formatShare(s.reached, sectionVisits.length)}</td>
                  <td className="tabular-nums">
                    <span className="flex items-center gap-3">
                      <span className="h-1.5 flex-1 overflow-hidden rounded bg-fill2">
                        <span className="block h-full bg-t-body" style={{ width: `${(s.ms / maxSectionMs) * 100}%` }} />
                      </span>
                      <span className="w-16 text-right">{formatDuration(s.ms)}</span>
                    </span>
                  </td>
                  <td className="num">{s.stopped || "-"}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </SuitePanel>
      )}

      <SuitePanel
        title="Visits"
        meta={`${visitCount} total${visitCount > visits.length ? `, latest ${visits.length} shown` : ""}`}
        flush={visits.length > 0}
        fill
      >
        {visits.length === 0 ? (
          <p className="m-0 text-[13px] text-t-meta">{published ? "Not opened yet." : "Visits are counted once this lead is published."}</p>
        ) : (
          <DataTable minWidth={960}>
            <thead>
              <tr>
                <th>When</th>
                <th>Where from</th>
                <th>Device</th>
                <th className="num">Time on page</th>
                <th className="num">Scrolled</th>
                <th>Left at</th>
                <th>What they did</th>
              </tr>
            </thead>
            <tbody>
              {visits.map((visit) => (
                <tr key={visit.id}>
                  <td className="whitespace-nowrap text-t-body">
                    <Link href={`/admin/previews/${preview.id}?visit=${visit.id}#timeline`} className="text-t-body underline-offset-4 hover:text-t1 hover:underline">
                      {formatDateTime(visit.openedAt)}
                    </Link>
                  </td>
                  <td>
                    <VisitLocation visit={visit} showIp />
                  </td>
                  <td className="text-t-body">{deviceLabel(visit.device)}</td>
                  <td className="num">{formatDuration(visit.activeMs)}</td>
                  <td className="num">{visit.maxScrollPct > 0 ? `${visit.maxScrollPct}%` : "-"}</td>
                  <td className="text-t-body">{visit.lastSection ? sectionLabel(visit.lastSection) : "-"}</td>
                  <td>
                    <VisitActivity summary={summarizeVisit(visit.events)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </SuitePanel>

      <VisitTimelinePanel
        visits={visits}
        selectedId={timelineVisit?.id ?? null}
        openedAt={timelineVisit?.openedAt ?? null}
        events={timelineEvents}
        basePath={`/admin/previews/${preview.id}`}
      />
    </>
  );
}
