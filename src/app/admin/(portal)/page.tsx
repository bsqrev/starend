import Link from "next/link";
import { Plus } from "lucide-react";
import { HeatBadge } from "@/components/admin/heat-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth-guard";
import { formatDuration, heatOf, type Heat } from "@/lib/engagement";
import { engagementByPreview, engagementFor } from "@/lib/engagement.server";
import { prisma } from "@/lib/prisma";
import { displayDomain } from "@/lib/preview-model";
import { publicPreviewPath } from "@/lib/public-url";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

const HEAT_ORDER: Record<Heat, number> = { hot: 0, warm: 1, cold: 2, unopened: 3 };

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-[8px] border border-ev-panel bg-ev-surface px-5 py-4">
      <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ev-muted">{label}</p>
      <p className="mt-1.5 text-[26px] font-medium tabular-nums tracking-[-0.03em]">{value}</p>
      {hint && <p className="mt-0.5 text-[12.5px] text-ev-muted">{hint}</p>}
    </div>
  );
}

export default async function AdminHome() {
  await requireAdmin();

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [previews, engagement, week] = await Promise.all([
    prisma.preview.findMany({ orderBy: { updatedAt: "desc" } }),
    engagementByPreview(),
    prisma.previewVisit.aggregate({
      where: { startedAt: { gte: weekAgo } },
      _count: { _all: true },
      _sum: { activeMs: true },
    }),
  ]);

  const rows = previews
    .map((p) => {
      const e = engagementFor(engagement, p.id);
      return { preview: p, engagement: e, ...heatOf(e) };
    })
    .sort((a, b) => {
      if (HEAT_ORDER[a.heat] !== HEAT_ORDER[b.heat]) return HEAT_ORDER[a.heat] - HEAT_ORDER[b.heat];
      const aTime = (a.engagement.lastSeenAt ?? a.preview.updatedAt).getTime();
      const bTime = (b.engagement.lastSeenAt ?? b.preview.updatedAt).getTime();
      return bTime - aTime;
    });

  const live = previews.filter((p) => p.status === "PUBLISHED").length;
  const hot = rows.filter((r) => r.heat === "hot").length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-medium tracking-[-0.03em]">Previews</h1>
          <p className="mt-1 text-[14px] text-ev-muted">
            One page per lead, published at /web/&lt;slug&gt;. Hottest leads first.
          </p>
        </div>
        <Link href="/admin/previews/new" className={buttonVariants()}>
          <Plus /> New preview
        </Link>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Live previews" value={live} hint={`${previews.length - live} in draft`} />
        <Stat label="Visits · 7 days" value={week._count._all} />
        <Stat label="Time on pages · 7 days" value={formatDuration(week._sum.activeMs ?? 0)} />
        <Stat label="Hot leads" value={hot} hint="Booked, came back, or stayed 3+ minutes" />
      </div>

      {previews.length === 0 ? (
        <div className="mt-8 rounded-[8px] border border-dashed border-ev-chip bg-ev-surface px-6 py-16 text-center">
          <p className="text-[15px] font-medium">No previews yet</p>
          <p className="mt-1 text-[13px] text-ev-muted">Paste a lead&rsquo;s current site and our Vercel rebuild to make the first one.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-[8px] border border-ev-panel bg-ev-surface">
          <table className="w-full min-w-[900px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-ev-panel text-[11px] font-medium uppercase tracking-[0.12em] text-ev-muted">
                <th className="px-5 py-3 font-medium">Lead</th>
                <th className="px-5 py-3 font-medium">Interest</th>
                <th className="px-5 py-3 font-medium">Visits</th>
                <th className="px-5 py-3 font-medium">Time on page</th>
                <th className="px-5 py-3 font-medium">Last seen</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ preview: p, engagement: e, heat, reason }) => (
                <tr key={p.id} className="border-b border-ev-panel last:border-0 hover:bg-ev-hover">
                  <td className="px-5 py-3.5">
                    <Link href={`/admin/previews/${p.id}`} className="font-medium hover:underline">
                      {p.company}
                    </Link>
                    <div className="text-ev-muted">
                      {displayDomain(p.currentUrl)} · <span className="font-mono text-[12px]">{publicPreviewPath(p.slug)}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <HeatBadge heat={heat} reason={reason} />
                    {heat !== "unopened" && <div className="mt-1 text-[12.5px] text-ev-muted">{reason}</div>}
                  </td>
                  <td className="px-5 py-3.5 tabular-nums">
                    {e.visits}
                    {e.visits > 0 && (
                      <span className="text-ev-muted">
                        {" "}
                        · {e.visitors} {e.visitors === 1 ? "device" : "devices"}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 tabular-nums">{e.visits ? formatDuration(e.activeMs) : "—"}</td>
                  <td className="px-5 py-3.5 text-ev-body">
                    {e.visits ? (
                      <Link href={`/admin/previews/${p.id}?tab=engagement`} className="hover:underline">
                        {formatDateTime(e.lastSeenAt)}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge variant={p.status === "PUBLISHED" ? "emphasis" : "neutral"}>
                      {p.status === "PUBLISHED" ? "Published" : "Draft"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
