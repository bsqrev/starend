import Link from "next/link";
import { notFound } from "next/navigation";
import { EngagementSummary, SectionFunnel, VisitLog, type SectionStat } from "@/components/admin/engagement-panel";
import EmbedStatus from "@/components/admin/embed-status";
import { HeatBadge } from "@/components/admin/heat-badge";
import PreviewForm from "@/components/admin/preview-form";
import StatusControls from "@/components/admin/status-controls";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth-guard";
import { formatDuration, heatOf } from "@/lib/engagement";
import { engagementByPreview, engagementFor } from "@/lib/engagement.server";
import { prisma } from "@/lib/prisma";
import { toFormValues } from "@/lib/preview-model";
import { appOrigin, publicPreviewUrl } from "@/lib/public-url";
import { isSectionKey, SECTION_KEYS } from "@/lib/sections";
import { formatDateTime } from "@/lib/utils";
import { parseSectionMs } from "@/lib/validation/track";

export const dynamic = "force-dynamic";

const VISIT_LOG_LIMIT = 50;

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> };

async function sectionStats(previewId: string): Promise<SectionStat[]> {
  const [visits, reached, clicks] = await Promise.all([
    prisma.previewVisit.findMany({ where: { previewId }, select: { sectionMs: true, lastSection: true } }),
    prisma.previewEvent.groupBy({ by: ["section"], where: { previewId, type: "section_view" }, _count: { _all: true } }),
    prisma.previewEvent.groupBy({
      by: ["section"],
      where: { previewId, type: { in: ["click", "cta", "site_interact", "faq_open"] } },
      _count: { _all: true },
    }),
  ]);

  const stats = new Map<string, SectionStat>(
    SECTION_KEYS.map((key) => [key, { key, reached: 0, activeMs: 0, stoppedHere: 0, clicks: 0 }]),
  );
  for (const visit of visits) {
    const ms = parseSectionMs(visit.sectionMs);
    for (const key of SECTION_KEYS) stats.get(key)!.activeMs += ms[key] ?? 0;
    if (visit.lastSection && isSectionKey(visit.lastSection)) stats.get(visit.lastSection)!.stoppedHere += 1;
  }
  for (const r of reached) if (r.section && stats.has(r.section)) stats.get(r.section)!.reached = r._count._all;
  for (const c of clicks) if (c.section && stats.has(c.section)) stats.get(c.section)!.clicks = c._count._all;
  return [...stats.values()];
}

export default async function EditPreviewPage({ params, searchParams }: Props) {
  await requireAdmin();
  const [{ id }, { tab }] = await Promise.all([params, searchParams]);
  const showEngagement = tab === "engagement";

  const [preview, engagementMap] = await Promise.all([
    prisma.preview.findUnique({ where: { id } }),
    engagementByPreview([id]),
  ]);
  if (!preview) notFound();

  const published = preview.status === "PUBLISHED";
  const totals = engagementFor(engagementMap, id);
  const { heat, reason } = heatOf(totals);

  const tabClass = (active: boolean) =>
    `-mb-px border-b-2 px-1 pb-2.5 text-[14px] ${active ? "border-ev-fg font-medium text-ev-fg" : "border-transparent text-ev-muted hover:text-ev-fg"}`;

  return (
    <>
      <Link href="/admin" className="text-[13px] text-ev-muted hover:text-ev-fg">
        ← Previews
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-[22px] font-medium tracking-[-0.03em] sm:text-[26px]">{preview.company}</h1>
        <Badge variant={published ? "emphasis" : "neutral"}>{published ? "Published" : "Draft"}</Badge>
        <HeatBadge heat={heat} reason={reason} />
        {heat !== "unopened" && <span className="text-[13px] text-ev-muted">{reason}</span>}
      </div>

      <nav className="mt-6 flex gap-6 overflow-x-auto border-b border-ev-panel">
        <Link href={`/admin/previews/${id}`} className={tabClass(!showEngagement)} aria-current={!showEngagement ? "page" : undefined}>
          Content
        </Link>
        <Link href={`/admin/previews/${id}?tab=engagement`} className={tabClass(showEngagement)} aria-current={showEngagement ? "page" : undefined}>
          Engagement <span className="text-ev-muted">· {totals.visits}</span>
        </Link>
      </nav>

      {showEngagement ? (
        <EngagementTab previewId={id} totals={totals} lastSeenAt={totals.lastSeenAt} />
      ) : (
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <PreviewForm mode="edit" id={preview.id} defaultValues={toFormValues(preview)} publicBase={`${appOrigin()}/web/`} />

          <aside className="order-first space-y-6 lg:sticky lg:top-6 lg:order-none">
            <StatusControls
              id={preview.id}
              published={published}
              publicUrl={publicPreviewUrl(preview.slug)}
              publishedAt={formatDateTime(preview.publishedAt)}
            />

            <Card>
              <CardHeader>
                <CardTitle>Engagement</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-[13px]">
                {totals.visits === 0 ? (
                  <p className="text-ev-muted">
                    {published ? "Not opened yet." : "Visits are tracked once the preview is published."} Your own visits
                    while signed in aren&rsquo;t tracked.
                  </p>
                ) : (
                  <dl className="grid grid-cols-2 gap-y-2">
                    <dt className="text-ev-muted">Visits</dt>
                    <dd className="text-right tabular-nums">{totals.visits}</dd>
                    <dt className="text-ev-muted">Time on page</dt>
                    <dd className="text-right tabular-nums">{formatDuration(totals.activeMs)}</dd>
                    <dt className="text-ev-muted">Booking clicks</dt>
                    <dd className="text-right tabular-nums">{totals.ctaClicks}</dd>
                    <dt className="text-ev-muted">Last seen</dt>
                    <dd className="text-right">{formatDateTime(totals.lastSeenAt)}</dd>
                  </dl>
                )}
                <Link href={`/admin/previews/${id}?tab=engagement`} className="inline-block text-ev-fg underline underline-offset-2">
                  Full engagement
                </Link>
              </CardContent>
            </Card>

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
      )}
    </>
  );
}

async function EngagementTab({
  previewId,
  totals,
  lastSeenAt,
}: {
  previewId: string;
  totals: Parameters<typeof EngagementSummary>[0]["totals"];
  lastSeenAt: Date | null;
}) {
  const [visits, stats] = await Promise.all([
    prisma.previewVisit.findMany({
      where: { previewId },
      orderBy: { startedAt: "desc" },
      take: VISIT_LOG_LIMIT,
      include: { events: { orderBy: { at: "asc" }, take: 300 } },
    }),
    sectionStats(previewId),
  ]);

  return (
    <div className="mt-8 space-y-6">
      <EngagementSummary totals={totals} lastSeenAt={lastSeenAt} />
      {totals.visits > 0 && <SectionFunnel stats={stats} visits={totals.visits} />}
      <VisitLog visits={visits} total={totals.visits} />
    </div>
  );
}
