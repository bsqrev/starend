import Link from "next/link";
import { DataTable } from "@/components/admin/data-table";
import ResetPasswordButton from "@/components/admin/reset-password-button";
import { buttonVariants } from "@/components/evacor-ui/button";
import { Pill } from "@/components/evacor-ui/pill";
import { Status } from "@/components/evacor-ui/status";
import { SuitePanel } from "@/components/suite-chrome/suite-page";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminsPage() {
  const session = await requireAdmin();

  const admins = await prisma.user.findMany({
    orderBy: { email: "asc" },
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
      mustChangePassword: true,
      sessions: { select: { updatedAt: true }, orderBy: { updatedAt: "desc" }, take: 1 },
    },
  });

  return (
    <SuitePanel
      title="Portal admins"
      meta="Everyone here can sign in to the portal. If someone forgets their password, reset it: they get a temporary password to sign in with, and choose their own right after."
      flush
      fill
    >
      <DataTable minWidth={720}>
        <thead>
          <tr>
            <th>Admin</th>
            <th>Password</th>
            <th>Last session</th>
            <th>Added</th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {admins.map((admin) => {
            const isSelf = admin.id === session.user.id;
            return (
              <tr key={admin.id}>
                <td>
                  <div className="flex flex-wrap items-center gap-2 font-medium text-t1">
                    <span className="break-all">{admin.email}</span>
                    {isSelf && <Pill>You</Pill>}
                  </div>
                  {admin.name && admin.name !== admin.email.split("@")[0] && <div className="text-[13px] text-t-meta">{admin.name}</div>}
                </td>
                <td>
                  {admin.mustChangePassword ? <Status>Temporary, not chosen yet</Status> : <Status tone="mint">Chosen</Status>}
                </td>
                <td className="text-t-body">{formatDateTime(admin.sessions[0]?.updatedAt)}</td>
                <td className="text-t-meta">{formatDateTime(admin.createdAt)}</td>
                <td className="text-right">
                  {isSelf ? (
                    <Link href="/admin/change-password" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                      Change password
                    </Link>
                  ) : (
                    <ResetPasswordButton userId={admin.id} email={admin.email} />
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </DataTable>
      <p className="m-0 border-t border-solid border-bd-rule px-7 py-4 text-[13px] text-t-meta [@media(max-width:720px)]:px-[18px]">
        New admins are added from the terminal with <code className="font-mono">pnpm admin:create</code>. See docs/SETUP.md.
      </p>
    </SuitePanel>
  );
}
