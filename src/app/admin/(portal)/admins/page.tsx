import Link from "next/link";
import ResetPasswordButton from "@/components/admin/reset-password-button";
import { Badge } from "@/components/ui/badge";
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
    <>
      <h1 className="text-[26px] font-medium tracking-[-0.03em]">Admins</h1>
      <p className="mt-1 max-w-2xl text-[14px] text-ev-muted">
        Everyone here can sign in to the portal. If someone forgets their password, reset it: they get a temporary
        password to sign in with, and choose their own right after.
      </p>

      <div className="mt-8 overflow-x-auto rounded-[8px] border border-ev-panel bg-ev-surface">
        <table className="w-full min-w-[720px] text-left text-[13px]">
          <thead>
            <tr className="border-b border-ev-panel text-[11px] font-medium uppercase tracking-[0.12em] text-ev-muted">
              <th className="px-5 py-3 font-medium">Admin</th>
              <th className="px-5 py-3 font-medium">Password</th>
              <th className="px-5 py-3 font-medium">Last session</th>
              <th className="px-5 py-3 font-medium">Added</th>
              <th className="px-5 py-3 font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {admins.map((admin) => {
              const isSelf = admin.id === session.user.id;
              return (
                <tr key={admin.id} className="border-b border-ev-panel last:border-0">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2 font-medium">
                      {admin.email}
                      {isSelf && <Badge variant="neutral">You</Badge>}
                    </div>
                    {admin.name && admin.name !== admin.email.split("@")[0] && (
                      <div className="text-ev-muted">{admin.name}</div>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge variant={admin.mustChangePassword ? "emphasis" : "neutral"}>
                      {admin.mustChangePassword ? "Temporary — not chosen yet" : "Chosen"}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-ev-body">{formatDateTime(admin.sessions[0]?.updatedAt)}</td>
                  <td className="px-5 py-3.5 text-ev-muted">{formatDateTime(admin.createdAt)}</td>
                  <td className="px-5 py-3.5 text-right">
                    {isSelf ? (
                      <Link href="/admin/change-password" className="text-ev-muted underline-offset-2 hover:text-ev-fg hover:underline">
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
        </table>
      </div>

      <p className="mt-4 text-[12.5px] text-ev-muted">
        New admins are added from the terminal with <code className="font-mono">pnpm admin:create</code> — see
        docs/SETUP.md.
      </p>
    </>
  );
}
