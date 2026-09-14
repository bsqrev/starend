import Link from "next/link";
import { notFound } from "next/navigation";
import { StatCard, VisitActivity, deviceLabel } from "@/components/admin/analytics-bits";
import ClickMap, { type ClickMapPage } from "@/components/admin/click-map";
import CopyButton from "@/components/admin/copy-button";
import EmbedStatus from "@/components/admin/embed-status";
import { HeatBadge } from "@/components/admin/heat-badge";
import PreviewForm from "@/components/admin/preview-form";
import StatusControls from "@/components/admin/status-controls";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  formatDuration,
  formatShare,
  parseSectionMs,
  siteClickDataSchema,
  summarizeVisit,
  topClicks,
  type SiteClickData,
} from "@/lib/analytics";
import { requireAdmin } from "@/lib/auth-guard";
import { heatByLead, leadHeatFor } from "@/lib/lead-heat.server";
import { prisma } from "@/lib/prisma";
import { displayDomain, toFormValues } from "@/lib/preview-model";
import { appOrigin, publicPreviewUrl } from "@/lib/public-url";
import { SECTION_KEYS, sectionLabel } from "@/lib/sections";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Clicks from narrower windows land on a different layout, so the map only uses desktop-sized ones. */
const MIN_MAP_VIEWPORT = 1024;

export default async function EditPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const [preview, visitCount, timed, eventCounts, ctaVisits, siteClickRows, visits, heatMap, sectionRows, fullPreviewVisits] = await Promise.all([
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
        activeMs: true,
        maxScrollPct: true,
        lastSection: true,
        events: { select: { type: true, side: true } },
      },
    }),
    heatByLead([id]),
    prisma.previewView.findMany({ where: { previewId: id }, orderBy: { openedAt: "desc" }, take: 2000, select: { sectionMs: true, lastSection: true } }),
    prisma.previewEvent.findMany({ where: { previewId: id, type: "FULL_PREVIEW_OPEN" }, distinct: ["viewId"], select: { viewId: true } }),
  ]);
  if (!preview) notFound();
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

  return (
    <>
      <Link href="/admin/leads" className="text-[13px] text-ev-muted hover:text-ev-fg">
        Back to leads
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-[22px] font-medium tracking-[-0.03em] sm:text-[26px]">{preview.company}</h1>
        <Badge variant={published ? "emphasis" : "neutral"}>{published ? "Published" : "Draft"}</Badge>
        <HeatBadge heat={heat.heat} reason={heat.reason} />
        {heat.heat !== "unopened" && <span className="text-[13px] text-ev-muted">{heat.reason}</span>}
        <a href="#analytics" className="ml-auto text-[13px] text-ev-muted underline-offset-2 hover:text-ev-fg hover:underline">
          Jump to analytics
        </a>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <PreviewForm
          mode="edit"
          id={preview.id}
          defaultValues={toFormValues(preview)}
          publicBase={`${appOrigin()}/web/`}
        />

        <aside className="order-first space-y-6 lg:sticky lg:top-6 lg:order-none">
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

      <section id="analytics" className="mt-14 scroll-mt-6">
        <h2 className="text-[20px] font-medium tracking-[-0.02em]">Analytics</h2>
        <p className="mt-1 text-[13px] text-ev-muted">All time. Visits by signed-in admins aren&rsquo;t counted.</p>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
          <StatCard label="Opens" value={String(visitCount)} />
          <StatCard label="Avg. time on page" value={formatDuration(timed._avg.activeMs)} />
          <StatCard
            label="Visits that clicked Book"
            value={String(ctaVisits.length)}
            hint={visitCount > 0 ? `${formatShare(ctaVisits.length, visitCount)} of opens` : undefined}
          />
          <StatCard label="Clicks on our rebuild" value={String(countEvents("SITE_CLICK"))} />
          <StatCard label="Clicks into their site" value={String(countEvents("SITE_INTERACTION", "BEFORE"))} />
          <StatCard
            label="Visits that opened full preview"
            value={String(fullPreviewVisits.length)}
            hint={visitCount > 0 ? `${formatShare(fullPreviewVisits.length, visitCount)} of opens` : undefined}
          />
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <Card>
            <CardHeader>
              <CardTitle>Where they clicked on our rebuild</CardTitle>
              <CardDescription>
                Desktop clicks on {rebuildDomain}, as dots. Positions are approximate when the visitor&rsquo;s window wasn&rsquo;t
                1440px wide.
                {clicks.length > mapClicks.length &&
                  ` ${clicks.length - mapClicks.length} click${clicks.length - mapClicks.length === 1 ? "" : "s"} from phones or small windows are listed on the right but not mapped.`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {mapPages.length > 0 ? (
                <ClickMap rebuildUrl={preview.rebuildUrl} pages={mapPages} />
              ) : (
                <p className="text-[13px] text-ev-muted">
                  {preview.rebuildHasSnippet === false
                    ? "No clicks yet: the tracking snippet isn't on the rebuild (see Click tracking)."
                    : "No desktop clicks on our rebuild yet."}
                </p>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Most clicked</CardTitle>
              </CardHeader>
              <CardContent>
                {ranked.length === 0 ? (
                  <p className="text-[13px] text-ev-muted">Nothing yet.</p>
                ) : (
                  <ol className="space-y-2.5 text-[13px]">
                    {ranked.map((item) => (
                      <li key={`${item.path}|${item.label}|${item.href ?? ""}`} className="flex items-start justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block truncate font-medium" title={item.label}>
                            {item.label}
                          </span>
                          <span className="block truncate font-mono text-[11.5px] text-ev-muted" title={item.href ?? item.path}>
                            {item.href ?? item.path}
                          </span>
                        </span>
                        <span className="tabular-nums text-ev-body">{item.count}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Click tracking</CardTitle>
                <CardDescription>
                  {preview.rebuildHasSnippet === true
                    ? `Installed on ${rebuildDomain}.`
                    : preview.rebuildHasSnippet === false
                      ? `Not found on ${rebuildDomain}. Add this line to the rebuild's <head> and redeploy it, then press Re-check under Embedding.`
                      : `Not checked yet. Add this line to the rebuild's <head>, then press Re-check under Embedding.`}{" "}
                  Clicks on the lead&rsquo;s own site can&rsquo;t be tracked; we only see that they clicked into it.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <code className="block break-all rounded-[3px] border border-ev-input bg-ev-subtle px-3 py-2 font-mono text-[12px] text-ev-fg">
                  {snippetTag}
                </code>
                <CopyButton text={snippetTag} label="Copy snippet" />
              </CardContent>
            </Card>
          </div>
        </div>

        {sections.length > 0 && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>By section</CardTitle>
              <CardDescription>
                In page order. Reached is the share of visits that got to a section; Left here is where visits ended.
              </CardDescription>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-ev-panel text-[11px] font-medium uppercase tracking-[0.12em] text-ev-muted">
                    <th className="px-5 py-3 font-medium">Section</th>
                    <th className="px-5 py-3 font-medium">Reached</th>
                    <th className="w-[35%] px-5 py-3 font-medium">Time spent</th>
                    <th className="px-5 py-3 font-medium">Left here</th>
                  </tr>
                </thead>
                <tbody>
                  {sections.map((s) => (
                    <tr key={s.key} className="border-b border-ev-panel last:border-0">
                      <td className="px-5 py-3 font-medium">{sectionLabel(s.key)}</td>
                      <td className="px-5 py-3 tabular-nums">{formatShare(s.reached, sectionVisits.length)}</td>
                      <td className="px-5 py-3 tabular-nums">
                        <span className="flex items-center gap-3">
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ev-fill">
                            <span className="block h-full bg-ev-body" style={{ width: `${(s.ms / maxSectionMs) * 100}%` }} />
                          </span>
                          <span className="w-16 text-right">{formatDuration(s.ms)}</span>
                        </span>
                      </td>
                      <td className="px-5 py-3 tabular-nums">{s.stopped || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>
              Visits <span className="text-ev-muted">· {visitCount}</span>
            </CardTitle>
            {visitCount > visits.length && <CardDescription>Latest {visits.length}.</CardDescription>}
          </CardHeader>
          {visits.length === 0 ? (
            <CardContent>
              <p className="text-[13px] text-ev-muted">
                {published ? "Not opened yet." : "Visits are counted once this lead is published."}
              </p>
            </CardContent>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-ev-panel text-[11px] font-medium uppercase tracking-[0.12em] text-ev-muted">
                    <th className="px-5 py-3 font-medium">When</th>
                    <th className="px-5 py-3 font-medium">Device</th>
                    <th className="px-5 py-3 font-medium">Time on page</th>
                    <th className="px-5 py-3 font-medium">Scrolled</th>
                    <th className="px-5 py-3 font-medium">Left at</th>
                    <th className="px-5 py-3 font-medium">What they did</th>
                  </tr>
                </thead>
                <tbody>
                  {visits.map((visit) => (
                    <tr key={visit.id} className="border-b border-ev-panel last:border-0">
                      <td className="whitespace-nowrap px-5 py-3.5 text-ev-body">{formatDateTime(visit.openedAt)}</td>
                      <td className="px-5 py-3.5 text-ev-body">{deviceLabel(visit.device)}</td>
                      <td className="px-5 py-3.5 tabular-nums">{formatDuration(visit.activeMs)}</td>
                      <td className="px-5 py-3.5 tabular-nums">{visit.maxScrollPct > 0 ? `${visit.maxScrollPct}%` : "-"}</td>
                      <td className="px-5 py-3.5 text-ev-body">{visit.lastSection ? sectionLabel(visit.lastSection) : "-"}</td>
                      <td className="px-5 py-3.5">
                        <VisitActivity summary={summarizeVisit(visit.events)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>
    </>
  );
}
