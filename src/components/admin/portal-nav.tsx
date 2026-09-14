"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutList, Plus, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Shared with the account menu, which lists these on phones (icons are only shown there).
export const LINKS: { href: string; label: string; icon: LucideIcon; isActive: (pathname: string) => boolean }[] = [
  // Editing a preview still counts as being in Previews.
  { href: "/admin", label: "Previews", icon: LayoutList, isActive: (p) => p === "/admin" || (p.startsWith("/admin/previews/") && p !== "/admin/previews/new") },
  { href: "/admin/previews/new", label: "New preview", icon: Plus, isActive: (p) => p === "/admin/previews/new" },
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
