import PortalShell from "@/components/admin/portal-shell";
import { requireAdmin } from "@/lib/auth-guard";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  return <PortalShell email={session.user.email}>{children}</PortalShell>;
}
