import { DataTable } from "@/components/admin/data-table";
import { SuiteEmpty, SuitePanel } from "@/components/suite-chrome/suite-page";
import { auditLabel } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

const SHOWN = 200;

/** The audit trail: who did what in the portal, newest first. Read only. */
export default async function ActivityPage() {
  await requireAdmin();
  const entries = await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: SHOWN });

  return (
    <SuitePanel
      title="Activity"
      meta={`The last ${SHOWN} things admins did here: publishing, deleting, password changes and sign-ins. Entries are kept for 12 months.`}
      flush
      fill
    >
      {entries.length === 0 ? (
        <SuiteEmpty title="Nothing recorded yet" body="Publishing, deleting and sign-ins show up here." />
      ) : (
        <DataTable minWidth={720} label="Activity">
          <thead>
            <tr>
              <th>When</th>
              <th>Who</th>
              <th>What</th>
              <th>About</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td className="whitespace-nowrap text-t-body">{formatDateTime(entry.createdAt)}</td>
                <td className="break-all text-t-body">{entry.actorEmail}</td>
                <td className="font-medium text-t1">{auditLabel(entry.action)}</td>
                <td className="text-t-body">{entry.summary ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </SuitePanel>
  );
}
