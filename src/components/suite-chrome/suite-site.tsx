"use client";

/**
 * Evacor shell · vendored from bsqagency/evacor-design-system (shell/).
 * Do not edit this copy: change the design system and release; the sync updates every app.
 *
 * The website shell: the frame every public website uses (a marketing site, a
 * directory, a landing page), where an app would use SuiteShell. Same brand
 * block, tokens and recipes as the apps; a general website layout:
 *
 *   SiteHeader   64px sticky bar: Evacor mark + wordmark, nav links, sign-in link,
 *                one call to action; below 720px a menu button opens the links
 *   SiteFooter   brand + one line, link columns, a legal row
 *   SitePage     the page column: max 1120px, 16px side gutter on phones
 *
 * The header's call to action is monochrome by default. Pass `ctaAccent` only
 * when it is the page's one commit action (no other accent on the page).
 */

import { useMemo, useRef, useState, type ElementType, type ReactNode } from "react";
import NextLink from "next/link";
import {
  EvacorMark,
  SuiteProfileMenu,
  SuiteSearch,
  type SuiteBrand,
  type SuiteSearchConfig,
  type SuiteSignOut,
  type SuiteTheme,
  type SuiteUser,
} from "./suite-chrome";
import { MenuPlaceContext, type MenuPlace } from "./suite-menus";
import { brandClasses, ownMarkClasses, topbarButtonClasses, unreadDotClasses, wordmarkClasses } from "./suite-styles";
import { buttonVariants } from "../evacor-ui/button";
import { cn } from "../evacor-ui/cn";
import { Menu, MenuContent, MenuLinkItem, MenuTrigger } from "../evacor-ui/menu";

/** A section link in the bar and the footer: 14px, quiet until hovered; the current one in 500. */
const linkClasses =
  "text-[14px] whitespace-nowrap text-t-nav no-underline transition-[color] duration-(--dur-1) ease-(--ease) hover:text-t1 aria-[current=page]:font-medium aria-[current=page]:text-t1";

/** The 20px icon above a link's label, with its unread dot. */
const iconClasses = "relative inline-flex size-5 items-center justify-center [&_svg]:size-5";
const iconDotClasses = cn(unreadDotClasses, "-top-0.5 -right-1 border-surface");

export type SiteLink = {
  label: string;
  href: string;
  /** Marks the current section. */
  current?: boolean;
  /** A 20px outline icon (currentColor): drawn above the label in a signed-in bar and in the phone tab bar. */
  icon?: ReactNode;
  /** An unread dot (true or a count > 0). */
  badge?: boolean | number;
};

/**
 * A signed-in person on a website that has members (a social network, a directory
 * with accounts): the bar shows their account menu instead of Sign in / the CTA.
 */
export type SiteAccount = {
  user: SuiteUser;
  signOut: SuiteSignOut;
  themeStorageKey: string;
  /** The person's own profile page. */
  profileHref: string;
  onThemeChange?: (theme: SuiteTheme) => void;
};

function Brand({
  name,
  href,
  link: Link,
  brand,
}: {
  name: string;
  href: string;
  link: ElementType;
  brand?: SuiteBrand;
}) {
  return (
    <Link
      href={href}
      className={cn(brandClasses, ownMarkClasses, "shrink-0 text-t1 no-underline")}
      aria-label={`${name} home`}
    >
      {brand?.mark ?? <EvacorMark />}
      {brand?.wordmark === false ? (
        <span className="sr-only">{name}</span>
      ) : (
        <span className={wordmarkClasses}>{name}</span>
      )}
    </Link>
  );
}

export function SiteHeader({
  name,
  brand,
  homeHref = "/",
  links = [],
  signIn,
  cta,
  ctaAccent = false,
  search,
  account,
  tabs = false,
  linkComponent,
}: {
  /** The product name: drawn as the wordmark next to the mark. */
  name: string;
  /** A non-Evacor product's own mark (see SuiteBrand in suite-chrome). */
  brand?: SuiteBrand;
  homeHref?: string;
  links?: SiteLink[];
  /** A quiet "Sign in" link at the end of the bar. */
  signIn?: { label?: string; href: string };
  /** One call to action (Get started, Join the waitlist...). */
  cta?: { label: string; href: string };
  /** The CTA as the page's one accent. Only when nothing else on the page is accent. */
  ctaAccent?: boolean;
  /** A search field in the bar (a directory, a network). Same component as the app header's. */
  search?: SuiteSearchConfig;
  /** Signed in: the account menu (Profile, Switch theme, Sign out) replaces Sign in and the CTA. */
  account?: SiteAccount;
  /** Below 720px, the links with icons become a bottom tab bar (social products). */
  tabs?: boolean;
  linkComponent?: ElementType;
}) {
  const Link: ElementType = linkComponent ?? NextLink;
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const account$ = useRef<HTMLDivElement>(null);
  // The phone menu hangs 6px under the bar, 16px in from its end.
  const menuPlace = useMemo<MenuPlace>(() => ({ anchor: bar, align: "end", sideOffset: 6, alignOffset: 16 }), []);
  // The account menu hangs 8px under its slot, 1px past its end (as in the app header).
  const accountPlace = useMemo<MenuPlace>(
    () => ({ anchor: account$, align: "end", sideOffset: 8, alignOffset: -1 }),
    [],
  );
  const tabbed = tabs && links.some((l) => Boolean(l.icon));
  const ctaClass = buttonVariants({ variant: ctaAccent ? "accent" : "solid", size: "sm" });
  const menuButton =
    (links.length && !tabbed) || (signIn && !account) || (search && links.length) ? (
      <MenuTrigger
        className={cn(
          topbarButtonClasses,
          "hidden [@media(max-width:720px)]:flex",
          search && "[@media(max-width:1100px)]:flex",
        )}
        aria-label="Menu"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          aria-hidden
        >
          <path d={open ? "M4 4l8 8M12 4l-8 8" : "M2.5 4.5h11M2.5 8h11M2.5 11.5h11"} />
        </svg>
      </MenuTrigger>
    ) : null;
  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 border-b border-solid border-bd-panel bg-surface pt-[env(safe-area-inset-top)]",
          "[-webkit-backdrop-filter:var(--glass)] [backdrop-filter:var(--glass)]",
        )}
      >
        <div
          ref={bar}
          className="relative mx-auto flex h-16 max-w-[1120px] items-center gap-6 px-8 [@media(max-width:720px)]:gap-3 [@media(max-width:720px)]:px-4"
        >
          <Brand name={name} href={homeHref} link={Link} brand={brand} />
          {links.length ? (
            <nav
              className={cn(
                "flex min-w-0 items-center gap-5 [@media(max-width:720px)]:hidden",
                // A bar with a search: the section links fold into the menu before they can run under it.
                search && "[@media(max-width:1100px)]:hidden",
              )}
              aria-label="Main"
            >
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    linkClasses,
                    l.icon && "inline-flex min-w-14 flex-col items-center gap-0.5 text-[12px]",
                  )}
                  aria-current={l.current ? "page" : undefined}
                >
                  {l.icon ? (
                    <span className={iconClasses}>
                      {l.icon}
                      {l.badge ? <span className={iconDotClasses} aria-label="unread" /> : null}
                    </span>
                  ) : null}
                  <span>{l.label}</span>
                </Link>
              ))}
            </nav>
          ) : null}
          <div className="flex-1" />
          {search ? (
            <div className="min-w-40 flex-[0_1_360px] [@media(max-width:720px)]:min-w-0 [@media(max-width:720px)]:flex-auto">
              <SuiteSearch
                className="w-full min-w-0 flex-auto [@media(max-width:720px)]:[&_kbd]:hidden"
                config={search}
              />
            </div>
          ) : null}
          {account ? (
            <div ref={account$} className="relative flex h-10 shrink-0 items-center">
              <MenuPlaceContext.Provider value={accountPlace}>
                <SuiteProfileMenu
                  user={account.user}
                  links={{ suiteOrigin: "", app: "site", appHome: homeHref }}
                  signOut={account.signOut}
                  themeStorageKey={account.themeStorageKey}
                  onThemeChange={account.onThemeChange}
                  profileHref={account.profileHref}
                />
              </MenuPlaceContext.Provider>
            </div>
          ) : null}
          {signIn && !account ? (
            <a href={signIn.href} className={cn(linkClasses, "[@media(max-width:720px)]:hidden")}>
              {signIn.label ?? "Sign in"}
            </a>
          ) : null}
          {cta && !account ? (
            <a href={cta.href} className={cn(ctaClass, "[@media(max-width:720px)]:hidden")}>
              {cta.label}
            </a>
          ) : null}
          {menuButton ? (
            <Menu modal={false} open={open} onOpenChange={setOpen}>
              {menuButton}
              <SiteMenu place={menuPlace}>
                {links.map((l) => (
                  <MenuLinkItem
                    key={l.href}
                    render={<Link href={l.href} />}
                    closeOnClick
                    aria-current={l.current ? "page" : undefined}
                  >
                    {l.label}
                  </MenuLinkItem>
                ))}
                {signIn && !account ? (
                  <MenuLinkItem href={signIn.href}>{signIn.label ?? "Sign in"}</MenuLinkItem>
                ) : null}
                {cta && !account ? (
                  <a href={cta.href} className={cn(ctaClass, "mt-1.5 w-full justify-center")}>
                    {cta.label}
                  </a>
                ) : null}
              </SiteMenu>
            </Menu>
          ) : null}
        </div>
      </header>
      {tabbed ? (
        <nav
          data-site-tabs=""
          className={cn(
            "hidden [@media(max-width:720px)]:flex",
            "fixed inset-x-0 bottom-0 z-40 h-[calc(56px+env(safe-area-inset-bottom))] justify-around pb-[env(safe-area-inset-bottom)]",
            "border-t border-solid border-bd-panel bg-page",
          )}
          aria-label="Main"
        >
          {links
            .filter((l) => Boolean(l.icon))
            .slice(0, 5)
            .map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] text-t-nav no-underline aria-[current=page]:font-medium aria-[current=page]:text-t1"
                aria-current={l.current ? "page" : undefined}
              >
                <span className={iconClasses}>
                  {l.icon}
                  {l.badge ? <span className={iconDotClasses} aria-label="unread" /> : null}
                </span>
                <span>{l.label}</span>
              </Link>
            ))}
        </nav>
      ) : null}
    </>
  );
}

/** The phone menu: the section links, Sign in and the call to action, under the bar's end. */
function SiteMenu({ place, children }: { place: MenuPlace; children: ReactNode }) {
  return (
    <MenuContent
      anchor={place.anchor}
      container={place.anchor}
      align="end"
      sideOffset={place.sideOffset}
      alignOffset={place.alignOffset}
      positionMethod="absolute"
      collisionAvoidance={{ side: "none", align: "none" }}
      matchTriggerWidth={false}
      className="w-[min(320px,calc(100vw-32px))]"
    >
      {children}
    </MenuContent>
  );
}

export function SiteFooter({
  name,
  brand,
  homeHref = "/",
  tagline,
  columns = [],
  legal = [],
  note,
  linkComponent,
}: {
  name: string;
  brand?: SuiteBrand;
  homeHref?: string;
  /** One line under the brand. */
  tagline?: ReactNode;
  columns?: Array<{ title: string; links: SiteLink[] }>;
  /** The small links in the bottom row (Privacy, Terms...). */
  legal?: SiteLink[];
  /** The bottom row's text, e.g. "© 2026 Brandsquare Limited". */
  note?: ReactNode;
  linkComponent?: ElementType;
}) {
  const Link: ElementType = linkComponent ?? NextLink;
  return (
    <footer
      className={cn(
        "border-t border-solid border-bd-panel bg-surface",
        "[@media(max-width:720px)]:[[data-site-tabs]~&]:pb-[calc(56px+48px+env(safe-area-inset-bottom))]",
      )}
    >
      <div className="mx-auto grid max-w-[1120px] grid-cols-[minmax(220px,1.4fr)_repeat(auto-fit,minmax(140px,1fr))] gap-8 px-8 pt-10 pb-8 [@media(max-width:720px)]:grid-cols-[1fr_1fr] [@media(max-width:720px)]:px-4 [@media(max-width:720px)]:pt-8 [@media(max-width:720px)]:pb-6">
        <div className="flex flex-col gap-3 [@media(max-width:720px)]:col-[1/-1]">
          <Brand name={name} href={homeHref} link={Link} brand={brand} />
          {tagline ? <p className="m-0 max-w-[36ch] text-[13px] text-t-meta">{tagline}</p> : null}
        </div>
        {columns.map((c) => (
          <nav key={c.title} className="flex flex-col gap-2.5" aria-label={c.title}>
            <div className="mb-0.5 text-[11px] font-medium tracking-[.12em] text-t-faint uppercase">{c.title}</div>
            {c.links.map((l) => (
              <Link key={l.href} href={l.href} className={linkClasses}>
                {l.label}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      {note || legal.length ? (
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-x-5 gap-y-3 border-t border-solid border-bd-rule px-8 pt-4 pb-6 text-[12px] text-t-meta [@media(max-width:720px)]:px-4">
          {note ? <span>{note}</span> : null}
          <span className="flex-1" />
          {legal.map((l) => (
            <Link key={l.href} href={l.href} className={cn(linkClasses, "text-[12px]")}>
              {l.label}
            </Link>
          ))}
        </div>
      ) : null}
    </footer>
  );
}

/** The page column between header and footer. `wide` for full-bleed sections. */
export function SitePage({
  children,
  wide = false,
  className,
}: {
  children: ReactNode;
  wide?: boolean;
  className?: string;
}) {
  return (
    <main
      // ev-site-main: a hook for the app's own layout rules; it draws nothing.
      className={cn(
        "ev-site-main mx-auto box-border flex min-h-[calc(100dvh-64px)] w-full max-w-[1120px] flex-col gap-4 px-8 pt-8 pb-16",
        "[@media(max-width:720px)]:px-4 [@media(max-width:720px)]:pt-6 [@media(max-width:720px)]:pb-12",
        "[@media(max-width:720px)]:[[data-site-tabs]~&]:pb-[calc(56px+48px+env(safe-area-inset-bottom))] [@media(max-width:720px)]:[[data-site-tabs]~*_&]:pb-[calc(56px+48px+env(safe-area-inset-bottom))]",
        wide && "max-w-none px-0 [@media(max-width:720px)]:px-0",
        className,
      )}
      id="main"
    >
      {children}
    </main>
  );
}
