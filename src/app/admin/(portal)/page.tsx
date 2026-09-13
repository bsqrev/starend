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

export default async function AdminHome() {
  await requireAdmin();

  const [previews, openStats] = await Promise.all([
    prisma.preview.findMany({
      orderBy: { updatedAt: "desc" },
      include: { _count: { select: { views: true } } },
    }),
    prisma.previewView.groupBy({
      by: ["previewId"],
      _min: { openedAt: true },
      _max: { openedAt: true },
    }),
  ]);
  const opens = new Map(openStats.map((s) => [s.previewId, s]));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-medium tracking-[-0.03em]">Previews</h1>
          <p className="mt-1 text-[14px] text-ev-muted">
            One page per lead: their current site next to our rebuild, published at /web/&lt;slug&gt;.
          </p>
        </div>
        <Link href="/admin/previews/new" className={buttonVariants()}>
          <Plus /> New preview
        </Link>
      </div>

      {previews.length === 0 ? (
        <div className="mt-8 rounded-[8px] border border-dashed border-ev-chip bg-ev-surface px-6 py-16 text-center">
          <p className="text-[15px] font-medium">No previews yet</p>
          <p className="mt-1 text-[13px] text-ev-muted">Paste a lead&rsquo;s current site and our Vercel rebuild to make the first one.</p>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-[8px] border border-ev-panel bg-ev-surface">
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-ev-panel text-[11px] font-medium uppercase tracking-[0.12em] text-ev-muted">
                <th className="px-5 py-3 font-medium">Lead</th>
                <th className="px-5 py-3 font-medium">Link</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Opens</th>
                <th className="px-5 py-3 font-medium">Last opened</th>
                <th className="px-5 py-3 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody>
              {previews.map((p) => {
                const stat = opens.get(p.id);
                return (
                  <tr key={p.id} className="border-b border-ev-panel last:border-0 hover:bg-ev-hover">
                    <td className="px-5 py-3.5">
                      <Link href={`/admin/previews/${p.id}`} className="font-medium hover:underline">
                        {p.company}
                      </Link>
                      <div className="text-ev-muted">{displayDomain(p.currentUrl)}</div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[12.5px] text-ev-body">{publicPreviewPath(p.slug)}</td>
                    <td className="px-5 py-3.5">
                      <Badge variant={p.status === "PUBLISHED" ? "emphasis" : "neutral"}>
                        {p.status === "PUBLISHED" ? "Published" : "Draft"}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 tabular-nums">{p._count.views}</td>
                    <td className="px-5 py-3.5 text-ev-body">{formatDateTime(stat?._max.openedAt)}</td>
                    <td className="px-5 py-3.5 text-ev-muted">{formatDateTime(p.updatedAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
