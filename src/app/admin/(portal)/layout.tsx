import Link from "next/link";
import SignOutButton from "@/components/admin/sign-out-button";
import { requireAdmin } from "@/lib/auth-guard";

const NAV = [
  { href: "/admin", label: "Previews" },
  { href: "/admin/previews/new", label: "New preview" },
  { href: "/admin/library", label: "Library" },
  { href: "/admin/admins", label: "Admins" },
];

const linkClass = "whitespace-nowrap rounded-[3px] px-2.5 py-1.5 text-ev-muted hover:bg-ev-hover hover:text-ev-fg";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();

  return (
    <div className="min-h-screen bg-ev-page font-sans text-ev-fg">
      <header className="border-b border-ev-panel bg-ev-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-6">
            <Link href="/admin" className="truncate text-[14px] font-medium tracking-[-0.01em]">
              Brandsquare <span className="hidden text-ev-muted sm:inline">· Redesign previews</span>
            </Link>
            <nav className="hidden items-center gap-1 text-[13px] md:flex">
              {NAV.map((item) => (
                <Link key={item.href} href={item.href} className={linkClass}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-1 text-[13px] text-ev-muted">
            <span className="mr-1 hidden lg:inline">{session.user.email}</span>
            <Link href="/admin/change-password" className={`hidden sm:inline-block ${linkClass}`}>
              Change password
            </Link>
            <SignOutButton />
          </div>
        </div>
        {/* Phones and small tablets: the same links in a scrollable row. */}
        <nav aria-label="Portal" className="flex gap-1 overflow-x-auto border-t border-ev-panel px-2 py-1.5 text-[13px] md:hidden">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className={linkClass}>
              {item.label}
            </Link>
          ))}
          <Link href="/admin/change-password" className={`sm:hidden ${linkClass}`}>
            Password
          </Link>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
