import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { displayDomain } from "@/lib/preview-model";
import { publicPreviewPath } from "@/lib/public-url";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function LeadsPage() {
  await requireAdmin();

  const [leads, openStats, ctaVisits] = await Promise.all([
    prisma.preview.findMany({
      orderBy: { updatedAt: "desc" },
      include: { _count: { select: { views: true } } },
    }),
    prisma.previewView.groupBy({ by: ["previewId"], _max: { openedAt: true } }),
    prisma.previewEvent.findMany({ where: { type: "CTA_CLICK" }, distinct: ["viewId"], select: { previewId: true } }),
  ]);
  const lastOpened = new Map(openStats.map((s) => [s.previewId, s._max.openedAt]));
  const ctaByLead = new Map<string, number>();
  for (const visit of ctaVisits) ctaByLead.set(visit.previewId, (ctaByLead.get(visit.previewId) ?? 0) + 1);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-medium tracking-[-0.03em]">Leads</h1>
          <p className="mt-1 text-[14px] text-ev-muted">
            One page per lead: their current site next to our rebuild, published at /web/&lt;slug&gt;.
          </p>
        </div>
        <Link href="/admin/previews/new" className={buttonVariants()}>
          <Plus /> New lead
        </Link>
      </div>

      {leads.length === 0 ? (
        <div className="mt-8 rounded-[8px] border border-dashed border-ev-chip bg-ev-surface px-6 py-16 text-center">
          <p className="text-[15px] font-medium">No leads yet</p>
          <p className="mt-1 text-[13px] text-ev-muted">Paste a lead&rsquo;s current site and our Vercel rebuild to make the first one.</p>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-[8px] border border-ev-panel bg-ev-surface">
          <table className="w-full min-w-[860px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-ev-panel text-[11px] font-medium uppercase tracking-[0.12em] text-ev-muted">
                <th className="px-5 py-3 font-medium">Lead</th>
                <th className="px-5 py-3 font-medium">Link</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Opens</th>
                <th className="px-5 py-3 font-medium">Clicked Book</th>
                <th className="px-5 py-3 font-medium">Last opened</th>
                <th className="px-5 py-3 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <tr key={lead.id} className="border-b border-ev-panel last:border-0 hover:bg-ev-hover">
                  <td className="px-5 py-3.5">
                    <Link href={`/admin/previews/${lead.id}`} className="font-medium hover:underline">
                      {lead.company}
                    </Link>
                    <div className="text-ev-muted">{displayDomain(lead.currentUrl)}</div>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-[12.5px] text-ev-body">{publicPreviewPath(lead.slug)}</td>
                  <td className="px-5 py-3.5">
                    <Badge variant={lead.status === "PUBLISHED" ? "emphasis" : "neutral"}>
                      {lead.status === "PUBLISHED" ? "Published" : "Draft"}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 tabular-nums">{lead._count.views}</td>
                  <td className="px-5 py-3.5 tabular-nums">{ctaByLead.get(lead.id) ?? 0}</td>
                  <td className="px-5 py-3.5 text-ev-body">{formatDateTime(lastOpened.get(lead.id))}</td>
                  <td className="px-5 py-3.5 text-ev-muted">{formatDateTime(lead.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
