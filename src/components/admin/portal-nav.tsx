"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  // Editing a preview still counts as being in Previews.
  { href: "/admin", label: "Previews", isActive: (p: string) => p === "/admin" || (p.startsWith("/admin/previews/") && p !== "/admin/previews/new") },
  { href: "/admin/previews/new", label: "New preview", isActive: (p: string) => p === "/admin/previews/new" },
  { href: "/admin/admins", label: "Admins", isActive: (p: string) => p.startsWith("/admin/admins") },
];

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
