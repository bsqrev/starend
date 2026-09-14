import Link from "next/link";
import AccountMenu from "@/components/admin/account-menu";
import BrandMark from "@/components/admin/brand-mark";
import PortalNav from "@/components/admin/portal-nav";
import { requireAdmin } from "@/lib/auth-guard";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();

  return (
    <div className="min-h-screen bg-ev-page font-sans text-ev-fg">
      <header className="border-b border-ev-panel bg-ev-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-6 sm:px-6">
          <div className="flex items-center gap-5">
            <Link href="/admin" className="flex items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ev-fg/20">
              <BrandMark size={32} />
              <span className="text-[14px] font-medium tracking-[-0.01em]">Brandsquare Agency</span>
            </Link>
            <span aria-hidden="true" className="hidden h-5 w-px bg-ev-panel sm:block" />
            <PortalNav />
          </div>
          <AccountMenu email={session.user.email} />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
