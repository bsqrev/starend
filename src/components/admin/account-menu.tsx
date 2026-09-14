"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { EllipsisVertical, KeyRound, Loader2, LogOut, Users } from "lucide-react";
import { LINKS } from "@/components/admin/portal-nav";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const ITEM =
  "flex w-full items-center gap-2.5 rounded-[3px] px-2.5 py-2 text-left text-[13px] text-ev-body outline-none transition-colors hover:bg-ev-hover hover:text-ev-fg focus-visible:bg-ev-hover focus-visible:text-ev-fg disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-ev-muted";

/** The header's ⋮ menu: who is signed in, Admins, change password, sign out — plus the portal nav on phones, where the header hides it. */
export default function AccountMenu({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const adminsActive = pathname.startsWith("/admin/admins");

  // Skip items hidden at this breakpoint (the nav group is phone-only).
  const items = () =>
    Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []).filter((el) => el.offsetParent !== null);

  function close(returnFocus = false) {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }

  // Navigating away closes the menu.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    items()[0]?.focus();

    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function onMenuKeyDown(e: React.KeyboardEvent) {
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    const focusAt = (i: number) => list[(i + list.length) % list.length]?.focus();

    switch (e.key) {
      case "Escape":
        e.preventDefault();
        close(true);
        break;
      case "Tab":
        close();
        break;
      case "ArrowDown":
        e.preventDefault();
        focusAt(index + 1);
        break;
      case "ArrowUp":
        e.preventDefault();
        focusAt(index - 1);
        break;
      case "Home":
        e.preventDefault();
        focusAt(0);
        break;
      case "End":
        e.preventDefault();
        focusAt(list.length - 1);
        break;
    }
  }

  function signOut() {
    startTransition(async () => {
      await authClient.signOut();
      router.replace("/admin/login");
      router.refresh();
    });
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={cn(
          "grid size-8 place-items-center rounded-[3px] text-ev-muted outline-none transition-colors hover:bg-ev-hover hover:text-ev-fg focus-visible:ring-2 focus-visible:ring-ev-fg/20",
          open && "bg-ev-fill text-ev-fg",
        )}
      >
        <EllipsisVertical className="size-4" />
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="Account"
          onKeyDown={onMenuKeyDown}
          className="absolute right-0 top-full z-50 mt-1.5 w-60 rounded-[8px] border border-ev-panel bg-ev-surface p-1 shadow-[0_8px_24px_rgba(0,0,0,0.08)]"
        >
          <div className="px-2.5 pb-2 pt-1.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-ev-faint">Signed in as</p>
            <p className="mt-0.5 truncate text-[13px] text-ev-fg" title={email}>
              {email}
            </p>
          </div>
          <div role="separator" className="-mx-1 my-1 h-px bg-ev-panel" />
          <div role="group" aria-label="Portal" className="sm:hidden">
            {LINKS.map((link) => {
              const Icon = link.icon;
              const active = link.isActive(pathname);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  role="menuitem"
                  tabIndex={-1}
                  aria-current={active ? "page" : undefined}
                  className={cn(ITEM, active && "bg-ev-fill font-medium text-ev-fg [&_svg]:text-ev-fg")}
                  onClick={() => close()}
                >
                  <Icon />
                  {link.label}
                </Link>
              );
            })}
            <div role="separator" className="-mx-1 my-1 h-px bg-ev-panel" />
          </div>
          <Link
            href="/admin/admins"
            role="menuitem"
            tabIndex={-1}
            aria-current={adminsActive ? "page" : undefined}
            className={cn(ITEM, adminsActive && "bg-ev-fill font-medium text-ev-fg [&_svg]:text-ev-fg")}
            onClick={() => close()}
          >
            <Users />
            Admins
          </Link>
          <Link href="/admin/change-password" role="menuitem" tabIndex={-1} className={ITEM} onClick={() => close()}>
            <KeyRound />
            Change password
          </Link>
          <div role="separator" className="-mx-1 my-1 h-px bg-ev-panel" />
          <button type="button" role="menuitem" tabIndex={-1} className={ITEM} disabled={pending} onClick={signOut}>
            {pending ? <Loader2 className="animate-spin" /> : <LogOut />}
            {pending ? "Signing out…" : "Sign out"}
          </button>
        </div>
      )}
    </div>
  );
}
