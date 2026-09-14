"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, LayoutDashboard, LayoutList, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Shared with the account menu, which lists these on phones (icons are only shown there).
export const LINKS: { href: string; label: string; icon: LucideIcon; isActive: (pathname: string) => boolean }[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, isActive: (p) => p === "/admin" },
  // A lead's own page and the new-lead form live under /admin/previews.
  { href: "/admin/leads", label: "Leads", icon: LayoutList, isActive: (p) => p.startsWith("/admin/leads") || p.startsWith("/admin/previews") },
  { href: "/admin/library", label: "Library", icon: BookOpen, isActive: (p) => p.startsWith("/admin/library") },
];
// Admins lives in the account menu (account-menu.tsx), not the header nav.

export default function PortalNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Portal" className="hidden items-center gap-1 text-[13px] sm:flex">
      {LINKS.map((link) => {
        const active = link.isActive(pathname);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-[3px] px-2.5 py-1.5 transition-colors",
              active ? "bg-ev-fill font-medium text-ev-fg" : "text-ev-muted hover:bg-ev-hover hover:text-ev-fg",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
