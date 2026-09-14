import Link from "next/link";
import { Plus } from "lucide-react";
import { HeatBadge } from "@/components/admin/heat-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDuration, type Heat } from "@/lib/analytics";
import { requireAdmin } from "@/lib/auth-guard";
import { heatByLead, leadHeatFor } from "@/lib/lead-heat.server";
import { prisma } from "@/lib/prisma";
import { displayDomain } from "@/lib/preview-model";
import { publicPreviewPath } from "@/lib/public-url";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

const HEAT_ORDER: Record<Heat, number> = { hot: 0, warm: 1, cold: 2, unopened: 3 };

export default async function LeadsPage() {
  await requireAdmin();

  const [leads, heat] = await Promise.all([prisma.preview.findMany({ orderBy: { updatedAt: "desc" } }), heatByLead()]);

  // Hottest first; within a level, the most recently opened (or updated) first.
  const rows = leads
    .map((lead) => ({ lead, heat: leadHeatFor(heat, lead.id) }))
    .sort(
      (a, b) =>
        HEAT_ORDER[a.heat.heat] - HEAT_ORDER[b.heat.heat] ||
        (b.heat.lastOpened ?? b.lead.updatedAt).getTime() - (a.heat.lastOpened ?? a.lead.updatedAt).getTime(),
    );

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-medium tracking-[-0.03em]">Leads</h1>
          <p className="mt-1 text-[14px] text-ev-muted">
            One page per lead: their current site next to our rebuild, published at /web/&lt;slug&gt;. Hottest first.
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
        <>
          {/* Phones: cards instead of a table that scrolls sideways. */}
          <ul className="mt-6 space-y-3 md:hidden">
            {rows.map(({ lead, heat: h }) => (
              <li key={lead.id}>
                <Link href={`/admin/previews/${lead.id}`} className="block rounded-[8px] border border-ev-panel bg-ev-surface p-4 active:bg-ev-hover">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-medium">{lead.company}</p>
                      <p className="truncate text-[12.5px] text-ev-muted">{displayDomain(lead.currentUrl)}</p>
                    </div>
                    <Badge variant={lead.status === "PUBLISHED" ? "emphasis" : "neutral"}>{lead.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <HeatBadge heat={h.heat} reason={h.reason} />
                    {h.heat !== "unopened" && <span className="text-[12.5px] text-ev-muted">{h.reason}</span>}
                  </div>
                  <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-ev-panel pt-3 text-[12.5px]">
                    <div>
                      <dt className="text-ev-muted">Opens</dt>
                      <dd className="mt-0.5 tabular-nums">{h.visits}</dd>
                    </div>
                    <div>
                      <dt className="text-ev-muted">Time</dt>
                      <dd className="mt-0.5 tabular-nums">{formatDuration(h.activeMs)}</dd>
                    </div>
                    <div>
                      <dt className="text-ev-muted">Last opened</dt>
                      <dd className="mt-0.5">{formatDateTime(h.lastOpened)}</dd>
                    </div>
                  </dl>
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-8 hidden overflow-x-auto rounded-[8px] border border-ev-panel bg-ev-surface md:block">
            <table className="w-full min-w-[860px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-ev-panel text-[11px] font-medium uppercase tracking-[0.12em] text-ev-muted">
                  <th className="px-5 py-3 font-medium">Lead</th>
                  <th className="px-5 py-3 font-medium">Interest</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Opens</th>
                  <th className="px-5 py-3 font-medium">Time on page</th>
                  <th className="px-5 py-3 font-medium">Clicked Book</th>
                  <th className="px-5 py-3 font-medium">Last opened</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ lead, heat: h }) => (
                  <tr key={lead.id} className="border-b border-ev-panel last:border-0 hover:bg-ev-hover">
                    <td className="px-5 py-3.5">
                      <Link href={`/admin/previews/${lead.id}`} className="font-medium hover:underline">
                        {lead.company}
                      </Link>
                      <div className="text-ev-muted">
                        {displayDomain(lead.currentUrl)} · <span className="font-mono text-[12px]">{publicPreviewPath(lead.slug)}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <HeatBadge heat={h.heat} reason={h.reason} />
                      {h.heat !== "unopened" && <div className="mt-1 text-[12.5px] text-ev-muted">{h.reason}</div>}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={lead.status === "PUBLISHED" ? "emphasis" : "neutral"}>{lead.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
                    </td>
                    <td className="px-5 py-3.5 tabular-nums">
                      {h.visits}
                      {h.returningVisits > 0 && <span className="text-ev-muted"> · {h.returningVisits} returning</span>}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums">{formatDuration(h.activeMs)}</td>
                    <td className="px-5 py-3.5 tabular-nums">{h.ctaClicks}</td>
                    <td className="px-5 py-3.5 text-ev-body">{formatDateTime(h.lastOpened)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
