import Link from "next/link";
import { Plus } from "lucide-react";
import { HeatBadge } from "@/components/admin/heat-badge";
import { DataTable } from "@/components/admin/data-table";
import { buttonVariants } from "@/components/evacor-ui/button";
import { Status } from "@/components/evacor-ui/status";
import { SuiteEmpty, SuitePanel } from "@/components/suite-chrome/suite-page";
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

  const [leads, heat] = await Promise.all([prisma.preview.findMany({
      // The list shows a handful of columns; the page copy, findings and brand JSON stay in the database.
      select: { id: true, company: true, slug: true, currentUrl: true, status: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
    }), heatByLead()]);

  // Hottest first; within a level, the most recently opened (or updated) first.
  const rows = leads
    .map((lead) => ({ lead, heat: leadHeatFor(heat, lead.id) }))
    .sort(
      (a, b) =>
        HEAT_ORDER[a.heat.heat] - HEAT_ORDER[b.heat.heat] ||
        (b.heat.lastOpened ?? b.lead.updatedAt).getTime() - (a.heat.lastOpened ?? a.lead.updatedAt).getTime(),
    );

  return (
    <SuitePanel
      title="All leads"
      meta="One page per lead: their current site next to our rebuild, published at /web/<slug>. Hottest first."
      action={
        <Link href="/admin/previews/new" className={buttonVariants({ variant: "accent", size: "sm" })}>
          <Plus className="size-4" /> New lead
        </Link>
      }
      flush={leads.length > 0}
      fill
    >
      {leads.length === 0 ? (
        <SuiteEmpty title="No leads yet" body="Paste a lead’s current site and our Vercel rebuild to make the first one." />
      ) : (
        <DataTable minWidth={940}>
          <thead>
            <tr>
              <th>Lead</th>
              <th>Interest</th>
              <th>Status</th>
              <th className="num">Opens</th>
              <th className="num">Time on page</th>
              <th className="num">Clicked Book</th>
              <th>Last opened</th>
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ lead, heat: h }) => (
              <tr key={lead.id}>
                <td>
                  <Link href={`/admin/previews/${lead.id}`} className="font-medium text-t1 hover:underline">
                    {lead.company}
                  </Link>
                  <div className="text-[13px] text-t-meta">
                    {displayDomain(lead.currentUrl)} · <span className="font-mono text-[12px]">{publicPreviewPath(lead.slug)}</span>
                  </div>
                </td>
                <td>
                  <HeatBadge heat={h.heat} reason={h.reason} />
                  {h.heat !== "unopened" && <div className="mt-1 text-[13px] text-t-meta">{h.reason}</div>}
                </td>
                <td>{lead.status === "PUBLISHED" ? <Status tone="sky">Published</Status> : <Status>Draft</Status>}</td>
                <td className="num">
                  {h.visits}
                  {h.returningVisits > 0 && <span className="font-normal text-t-meta"> · {h.returningVisits} returning</span>}
                </td>
                <td className="num">{formatDuration(h.activeMs)}</td>
                <td className="num">{h.ctaClicks}</td>
                <td className="text-t-body">{formatDateTime(h.lastOpened)}</td>
                <td className="text-right">
                  <Link
                    href={`/admin/previews/${lead.id}`}
                    aria-label={`Edit ${lead.company}`}
                    className={buttonVariants({ variant: "secondary", size: "sm" })}
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </SuitePanel>
  );
}
