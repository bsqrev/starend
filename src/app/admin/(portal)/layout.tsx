import Link from "next/link";
import SignOutButton from "@/components/admin/sign-out-button";
import { requireAdmin } from "@/lib/auth-guard";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();

  return (
    <div className="min-h-screen bg-ev-page font-sans text-ev-fg">
      <header className="border-b border-ev-panel bg-ev-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 px-6">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="text-[14px] font-medium tracking-[-0.01em]">
              Brandsquare <span className="text-ev-muted">· Redesign previews</span>
            </Link>
            <nav className="hidden items-center gap-1 text-[13px] sm:flex">
              <Link href="/admin" className="rounded-[3px] px-2.5 py-1.5 text-ev-muted hover:bg-ev-hover hover:text-ev-fg">
                Previews
              </Link>
              <Link
                href="/admin/previews/new"
                className="rounded-[3px] px-2.5 py-1.5 text-ev-muted hover:bg-ev-hover hover:text-ev-fg"
              >
                New preview
              </Link>
              <Link href="/admin/library" className="rounded-[3px] px-2.5 py-1.5 text-ev-muted hover:bg-ev-hover hover:text-ev-fg">
                Library
              </Link>
              <Link href="/admin/admins" className="rounded-[3px] px-2.5 py-1.5 text-ev-muted hover:bg-ev-hover hover:text-ev-fg">
                Admins
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-2 text-[13px] text-ev-muted">
            <span className="hidden md:inline">{session.user.email}</span>
            <Link
              href="/admin/change-password"
              className="rounded-[3px] px-2.5 py-1.5 text-ev-muted hover:bg-ev-hover hover:text-ev-fg"
            >
              Change password
            </Link>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
