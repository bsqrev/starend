"use client";

import { usePathname } from "next/navigation";
import { BookOpen, History, LayoutDashboard, LayoutList, Users } from "lucide-react";
import { signOutAction } from "@/app/admin/actions";
import BrandMark from "@/components/admin/brand-mark";
import { SuiteShell, type SuiteNavGroup } from "@/components/suite-chrome/suite-chrome";
import { THEME_STORAGE_KEY } from "@/lib/theme";

const NAV: SuiteNavGroup[] = [
  {
    label: "Workspace",
    items: [
      { key: "dashboard", label: "Dashboard", href: "/admin", icon: <LayoutDashboard /> },
      // A lead's own page and the new-lead form live under /admin/previews.
      { key: "leads", label: "Leads", href: "/admin/leads", icon: <LayoutList /> },
      { key: "library", label: "Library", href: "/admin/library", icon: <BookOpen /> },
    ],
  },
  {
    label: "Account",
    items: [
      { key: "admins", label: "Admins", href: "/admin/admins", icon: <Users /> },
      { key: "activity", label: "Activity", href: "/admin/activity", icon: <History /> },
    ],
  },
];

/** Which nav item and header title a path belongs to. */
function locate(pathname: string): { key: string; title: string } {
  if (pathname.startsWith("/admin/leads")) return { key: "leads", title: "Leads" };
  if (pathname === "/admin/previews/new") return { key: "leads", title: "New lead" };
  if (pathname.startsWith("/admin/previews")) return { key: "leads", title: "Lead" };
  if (pathname.startsWith("/admin/library")) return { key: "library", title: "Library" };
  if (pathname.startsWith("/admin/admins")) return { key: "admins", title: "Admins" };
  if (pathname.startsWith("/admin/activity")) return { key: "activity", title: "Activity" };
  return { key: "dashboard", title: "Dashboard" };
}

/** The Evacor shell around every portal page: Brandsquare's own mark, own sign-in, no suite data. */
export default function PortalShell({ email, children }: { email: string; children: React.ReactNode }) {
  const { key, title } = locate(usePathname());

  return (
    <SuiteShell
      appName="Brandsquare"
      brand={{ mark: <BrandMark />, wordmark: true }}
      homeHref="/admin"
      nav={NAV}
      active={key}
      title={title}
      data={null}
      links={{ suiteOrigin: "", app: "brandsquare", appHome: "/admin" }}
      fallbackUser={{ name: email.split("@")[0], email, image: null }}
      workspace={{ name: "Brandsquare", detail: "Admin", href: "/admin/admins" }}
      profileHref="/admin/change-password"
      apps={false}
      signOut={{ action: signOutAction }}
      themeStorageKey={THEME_STORAGE_KEY}
    >
      {children}
    </SuiteShell>
  );
}
