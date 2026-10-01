"use client";

/**
 * Evacor shell · vendored from bsqagency/evacor-design-system (shell/).
 * Do not edit this copy: change the design system and release; the sync updates every app.
 *
 * The one app shell every Evacor app draws around its pages, drawn with Tailwind and
 * the components in ui/ exactly as the handbook's recipes draw it, so every app shows
 * the same rail, header, tray and workspace card. Only three things change per app:
 * the wordmark, the nav items and the page content. Its menus are ui/ Menus (Base UI):
 * they close on Escape and give focus back, and the arrow keys walk their rows.
 *
 *   SuiteShell              rail + 56px header + a main column that fills the viewport;
 *                           below 1200px the compact bar and the rail as a drawer
 *   SuiteRail               300px rail: Evacor mark + wordmark, nav group cards,
 *                           optional context, the workspace card pinned at the bottom
 *   SuiteTopBar             56px header: page title, search (Ctrl K), one tray:
 *                           Share, Notifications, App switcher, Profile
 *   SuiteWorkspaceSwitcher  the workspace card (switch workspace; Settings / Theme / Sign out)
 *   SuiteProfileMenu        the avatar and its menu: Profile, Switch theme, Sign out
 *
 * The header has no other controls. An app's own actions belong in its page (the
 * hero's actions, a panel toolbar), never in the header. The data comes from the
 * console (GET /api/suite/chrome, see load-suite-chrome.ts); every cross-app link
 * comes from suiteHref.
 */

import {
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ElementType,
  type ReactNode,
} from "react";
import NextLink from "next/link";
import { AppLauncher } from "./app-launcher";
import {
  ROLE_LABEL,
  TIER_LABEL,
  SUITE_APPS,
  suiteHref,
  type SuiteChromeData,
  type SuiteChromeLinks,
  type SuiteWorkspace,
} from "./suite-apps";
import { SUITE_THEME_LABEL, isSuiteTheme, nextSuiteTheme, type SuiteTheme } from "./suite-theme";
import {
  brandClasses,
  markClasses,
  menuHeadClasses,
  ownMarkClasses,
  rowMetaClasses,
  rowTextClasses,
  topbarButtonClasses,
  trayButtonClasses,
  unreadDotClasses,
  wordmarkClasses,
} from "./suite-styles";
import { avatarButtonClasses, Avatar as UiAvatar, Presence } from "../evacor-ui/avatar";
import { iconButtonVariants } from "../evacor-ui/button";
import { cardClasses } from "../evacor-ui/card";
import { cn } from "../evacor-ui/cn";
import { inputFieldClasses } from "../evacor-ui/input";
import { Kbd } from "../evacor-ui/kbd";
import { Menu, MenuContent, MenuItem, MenuLinkItem, MenuTrigger } from "../evacor-ui/menu";
import { MenuPlaceContext, useMenuPlace, type MenuPlace } from "./suite-menus";
import { Nav, NavGroup as UiNavGroup, NavItem as UiNavItem, navItemClasses, navLabelClasses } from "../evacor-ui/nav";
import { itemClasses, labelClasses, popupFrame } from "../evacor-ui/popup";

export type { SuiteTheme } from "./suite-theme";

export type SuiteSignOut = {
  /** A URL the form posts to, or a server action. */
  action: string | ((formData: FormData) => void | Promise<void>);
  /** Hidden fields the sign-out form must carry (a CSRF token, say). */
  fields?: Record<string, string>;
};

export type SuiteUser = { name: string; email: string; image: string | null };

/**
 * The link the rail draws its in-app links with (the brand block and the nav).
 * Default: Next.js `Link`. Cross-app links (workspace card, apps menu) stay plain <a>.
 */
export type SuiteLinkComponent = ComponentType<{
  href: string;
  className?: string;
  "aria-current"?: "page";
  "aria-label"?: string;
  children?: ReactNode;
}>;

/** One rail destination. `key` is what `active` names. */
export type SuiteNavItem = {
  key: string;
  label: string;
  href: string;
  /** A 16-18px outline icon (currentColor). */
  icon?: ReactNode;
  /** A small count at the end of the row. */
  count?: ReactNode;
  /** In-page anchors under the item; shown when the item is open (it opens on its own page). */
  sections?: Array<{ key?: string; label: string; href: string }>;
};

/** A Title Case group of at most seven items, collapsible with a chevron. */
export type SuiteNavGroup = {
  label: string;
  items: SuiteNavItem[];
  /** Default true. */
  collapsible?: boolean;
  /** Default true. */
  defaultOpen?: boolean;
};

/**
 * The workspace card for an app with its own sign-in (no console session, so no
 * SuiteChromeData): what it shows instead of "Evacor workspace". Same card, same
 * markup; only the name, the line under it, the avatar and where it leads change.
 */
export type SuiteOwnWorkspace = { name: string; detail?: string; href: string; image?: string | null };

/** One result of the header's search. */
export type SuiteSearchItem = { label: string; href: string; meta?: string };

/** The header's search field. Omit it for the built-in search over the rail's destinations; `false` hides it. */
export type SuiteSearchConfig = {
  placeholder?: string;
  /** Extra results besides the rail's destinations. */
  items?: SuiteSearchItem[];
  /** Where Enter goes when nothing in the list matches: `${href}?${param}=<query>`. */
  href?: string;
  /** Default "q". */
  param?: string;
  /** Called with the query on Enter when nothing matches (instead of `href`). */
  onSubmit?: (query: string) => void;
  /**
   * Live results as the person types (a directory's tools, a network's people):
   * called 150ms after typing stops with 2+ characters; its items are listed
   * before the local ones. Errors are ignored (the local results still show).
   */
  suggest?: (query: string) => Promise<SuiteSearchItem[]>;
};

/** The tray's Share button. Default: copies the page's link. */
export type SuiteShare = {
  /** The link to share. Default: the current page. */
  url?: string;
  /** Replaces the default copy-link behaviour. */
  onShare?: () => void;
};

/**
 * The tray's Notifications button. Every app shows it; the app supplies what is in it.
 * `content` is the menu body (rows of `.ev-menu-item`); without it the menu says there is nothing new.
 */
export type SuiteNotifications = {
  /** Draws the dot on the bell. */
  unread?: boolean | number;
  content?: ReactNode;
  /** A page with every notification, linked at the foot of the menu. */
  href?: string;
  /** Told when the menu opens (mark as seen, say). */
  onOpen?: () => void;
};

/** Fired on window by the header's drawer button. An app with a drawer rail listens for it. */
export const SUITE_DRAWER_EVENT = "suite-chrome:toggle-drawer";

/** Open or close the drawer whose id matches, when the header asks. */
export function useSuiteDrawerToggle(drawerId: string, toggle: () => void) {
  const latest = useRef(toggle);
  useEffect(() => {
    latest.current = toggle;
  }, [toggle]);
  useEffect(() => {
    const onToggle = (e: Event) => {
      if ((e as CustomEvent<{ id?: string }>).detail?.id === drawerId) latest.current();
    };
    window.addEventListener(SUITE_DRAWER_EVENT, onToggle);
    return () => window.removeEventListener(SUITE_DRAWER_EVENT, onToggle);
  }, [drawerId]);
}

/* ---- icons (outline, 16px, currentColor) --------------------------------- */

const svg = (size: number, children: ReactNode, strokeWidth = 1.5) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    {children}
  </svg>
);
const IconMenu = () => svg(20, <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />, 1.4);
const IconSun = () =>
  svg(
    16,
    <path d="M8 5.2a2.8 2.8 0 110 5.6 2.8 2.8 0 010-5.6zM8 1.5v1.3M8 13.2v1.3M1.5 8h1.3M13.2 8h1.3M3.4 3.4l.9.9M11.7 11.7l.9.9M3.4 12.6l.9-.9M11.7 4.3l.9-.9" />,
    1.4,
  );
const IconMoon = () => svg(16, <path d="M13.2 9.6A5.5 5.5 0 016.4 2.8a5.5 5.5 0 106.8 6.8z" />, 1.4);
const IconSpark = () =>
  svg(
    16,
    <path d="M8 1.8l1.5 4.2 4.3 1.5-4.3 1.5L8 13.2 6.5 9 2.2 7.5 6.5 6zM12.8 11.6l.6 1.5 1.4.5-1.4.5-.6 1.4-.5-1.4-1.5-.5 1.5-.5z" />,
    1.4,
  );
const IconUser = () =>
  svg(
    15,
    <>
      <circle cx="8" cy="5.5" r="2.8" />
      <path d="M2.5 14c.7-2.6 2.8-4 5.5-4s4.8 1.4 5.5 4" />
    </>,
  );
const IconSettings = () =>
  svg(16, <path d="M4 2.5v4M4 9.5v4M8 2.5v2M8 7.5v6M12 2.5v6M12 11.5v2M2.5 8h3M6.5 6h3M10.5 10h3" />, 1.4);
const IconSignOut = ({ size = 16 }: { size?: number }) =>
  svg(size, <path d="M6 2.5H3.5a1 1 0 00-1 1v9a1 1 0 001 1H6M10.5 11l3-3-3-3M13.5 8H6" />, size === 16 ? 1.4 : 1.5);
const IconCheck = () => svg(14, <path d="M2.4 7.4l3 3L11.6 4" />, 2);
const IconPlus = () => svg(16, <path d="M8 3.5v9M3.5 8h9" />, 1.8);
const IconChevron = () => svg(14, <path d="M4 6l4 4 4-4" />, 1.6);
const IconChevronRight = () => (
  <svg
    className="shrink-0 text-t-chev transition-[rotate] duration-(--dur-2) ease-(--spring) group-hover/ws:text-t1 group-aria-expanded/ws:-rotate-90"
    width="14"
    height="14"
    viewBox="0 0 14 14"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden
  >
    <path d="M5 3l4 4-4 4" />
  </svg>
);
const IconSearch = () =>
  svg(
    16,
    <>
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5L13.5 13.5" />
    </>,
  );
const IconShare = () =>
  svg(
    16,
    <>
      <circle cx="11.5" cy="3.5" r="1.8" />
      <circle cx="4.5" cy="8" r="1.8" />
      <circle cx="11.5" cy="12.5" r="1.8" />
      <path d="M6 7l4-2.7M6 9l4 2.7" />
    </>,
  );
const IconBell = () => svg(16, <path d="M4 11.5V7a4 4 0 018 0v4.5l1 1H3l1-1zM6.5 14h3" />);
const THEME_ICON: Record<SuiteTheme, () => ReactNode> = { light: IconSun, dark: IconMoon, brand: IconSpark };
const THEME_PATH: Record<SuiteTheme, string> = {
  light:
    "M8 5.2a2.8 2.8 0 110 5.6 2.8 2.8 0 010-5.6zM8 1.5v1.3M8 13.2v1.3M1.5 8h1.3M13.2 8h1.3M3.4 3.4l.9.9M11.7 11.7l.9.9M3.4 12.6l.9-.9M11.7 4.3l.9-.9",
  dark: "M13.2 9.6A5.5 5.5 0 016.4 2.8a5.5 5.5 0 106.8 6.8z",
  brand:
    "M8 1.8l1.5 4.2 4.3 1.5-4.3 1.5L8 13.2 6.5 9 2.2 7.5 6.5 6zM12.8 11.6l.6 1.5 1.4.5-1.4.5-.6 1.4-.5-1.4-1.5-.5 1.5-.5z",
};

/** The Evacor mark: the same in every app; its colour is --logo. */
export function EvacorMark({ className = markClasses }: { className?: string }) {
  return (
    <svg
      className={className}
      data-evacor-mark=""
      viewBox="0 0 116 243.82"
      fill="currentColor"
      aria-hidden
      focusable="false"
    >
      <path d="M116,2.32v54.03c0,.82-.43,1.57-1.13,1.99L28.72,109.87c-.69.42-1.56.44-2.27.06L1.24,96.62c-.76-.4-1.24-1.19-1.24-2.05v-52.44c0-1.75,1.86-2.86,3.4-2.05l21.49,11.35c.72.38,1.58.36,2.27-.06L112.49.33c1.54-.92,3.51.19,3.51,1.99Z" />
      <path d="M116,69.13v54.03c0,.82-.43,1.57-1.13,1.99l-86.15,51.53c-.69.42-1.56.44-2.27.06l-25.21-13.31c-.76-.4-1.24-1.19-1.24-2.05v-52.43c0-1.75,1.86-2.86,3.4-2.05l21.49,11.35c.72.38,1.58.36,2.27-.06l85.33-51.04c1.54-.92,3.51.19,3.51,1.99Z" />
      <path d="M116,135.95v54.03c0,.82-.43,1.57-1.13,1.99l-86.15,51.53c-.69.42-1.56.44-2.27.06l-25.21-13.31c-.76-.4-1.24-1.19-1.24-2.05v-52.44c0-1.75,1.86-2.86,3.4-2.05l21.49,11.35c.72.38,1.58.36,2.27-.06l85.33-51.03c1.54-.92,3.51.19,3.51,1.99Z" />
    </svg>
  );
}

/**
 * The product's brand, for a Brandsquare product that uses this design system but
 * is not an Evacor product (Masle, Wasle, Opency, Adtory...). An Evacor app passes
 * nothing and gets the Evacor mark.
 *   mark      its own mark (an <svg> or <img>, about 24px tall, coloured with
 *             currentColor or var(--logo)); replaces the Evacor mark
 *   wordmark  false when the mark already spells the name (a full logo);
 *             otherwise the name is drawn as the design system's wordmark
 */
export type SuiteBrand = { mark?: ReactNode; wordmark?: boolean };

/** The brand block: the mark (the Evacor mark unless the product brings its own) and the wordmark. */
export function Brand({
  appName,
  href,
  link: Link,
  brand,
  className,
  wordmarkClassName,
}: {
  appName: string;
  href?: string;
  link?: ElementType;
  brand?: SuiteBrand;
  /** Layout around the block where the shell places it (the rail's rule under it). */
  className?: string;
  /** The wordmark's size where the shell draws it smaller (the compact bar). */
  wordmarkClassName?: string;
}) {
  const inner = (
    <>
      {brand?.mark ?? <EvacorMark />}
      {brand?.wordmark === false ? (
        <span className="sr-only">{appName}</span>
      ) : (
        <span className={cn(wordmarkClasses, wordmarkClassName)}>{appName}</span>
      )}
    </>
  );
  if (!href || !Link) return <div className={cn(brandClasses, ownMarkClasses, className)}>{inner}</div>;
  return (
    <Link href={href} className={cn(brandClasses, ownMarkClasses, "text-t1", className)} aria-label={`${appName} home`}>
      {inner}
    </Link>
  );
}

/* ---- small pieces ------------------------------------------------------ */

const initials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return ((parts[0][0] ?? "") + (parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "")).toUpperCase();
};

/** A person's or a workspace's avatar: the photo, else the name's initials. */
function Avatar({ name, image, size }: { name: string; image: string | null; size?: "sm" | "md" | "lg" }) {
  return (
    <UiAvatar size={size} src={image} aria-hidden={image ? undefined : true}>
      {initials(name)}
    </UiAvatar>
  );
}

/**
 * A <details> menu that also closes on Escape and on a click outside it.
 * Kept for an app's own in-page menus.
 */
export function Disclosure({
  className,
  summary,
  summaryClass,
  label,
  children,
}: {
  className: string;
  summary: ReactNode;
  summaryClass: string;
  label: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && el.open) {
        el.open = false;
        el.querySelector("summary")?.focus();
      }
    };
    const onDown = (e: MouseEvent) => {
      if (el.open && !el.contains(e.target as Node)) el.open = false;
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, []);
  return (
    <details ref={ref} className={className}>
      <summary className={summaryClass} aria-label={label} title={label}>
        {summary}
      </summary>
      {children}
    </details>
  );
}

/* ---- theme ------------------------------------------------------------- */

/** The theme on <html>: its data-theme when that is one of the three, else dark for a `dark` class (next-themes), else brand. */
const readTheme = (): SuiteTheme => {
  const root = document.documentElement;
  const attr = root.getAttribute("data-theme");
  if (isSuiteTheme(attr)) return attr;
  return root.classList.contains("dark") ? "dark" : "brand";
};

/** How long the page is held still while its colours are replaced. */
const THEME_SWITCH_MS = 120;
let switchTimer = 0;

/**
 * Changes the theme as one movement (a View Transitions cross-fade where the
 * browser can). Sets data-theme, the `dark` class (brand and dark) and
 * color-scheme on <html>, and remembers the choice under `storageKey`.
 */
export function setSuiteTheme(next: SuiteTheme, storageKey?: string) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const apply = () => {
    root.setAttribute("data-suite-theme-switch", "");
    root.setAttribute("data-theme", next);
    root.classList.toggle("dark", next !== "light");
    root.style.colorScheme = next === "light" ? "light" : "dark";
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        // Storage refused: the choice lasts for this page only.
      }
    }
    window.clearTimeout(switchTimer);
    switchTimer = window.setTimeout(() => root.removeAttribute("data-suite-theme-switch"), THEME_SWITCH_MS);
  };
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (still || typeof doc.startViewTransition !== "function") apply();
  else doc.startViewTransition(apply);
}

/** Holds every transition off for one theme change made by something other than setSuiteTheme. */
export function beginThemeCrossfade() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-suite-theme-switch", "");
  window.clearTimeout(switchTimer);
  switchTimer = window.setTimeout(() => root.removeAttribute("data-suite-theme-switch"), THEME_SWITCH_MS);
}

function subscribeTheme(onChange: () => void) {
  let last = readTheme();
  const observer = new MutationObserver(() => {
    const now = readTheme();
    if (now !== last) {
      last = now;
      beginThemeCrossfade();
    }
    onChange();
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
  return () => observer.disconnect();
}

/** The current theme, kept in step with <html>. "brand" before hydration. */
export function useSuiteTheme(): SuiteTheme {
  return useSyncExternalStore(subscribeTheme, readTheme, (): SuiteTheme => "brand");
}

function useCycleTheme(storageKey?: string, onThemeChange?: (theme: SuiteTheme) => void) {
  const theme = useSuiteTheme();
  const next = nextSuiteTheme(theme);
  const cycle = useCallback(() => {
    setSuiteTheme(next, storageKey);
    onThemeChange?.(next);
  }, [next, storageKey, onThemeChange]);
  return { theme, next, cycle };
}

/**
 * Cycles brand -> dark -> light. The shell draws it in the workspace card; the
 * header never has one (the profile menu's Switch theme is the header's).
 */
export function SuiteThemeButton({
  storageKey,
  onThemeChange,
  className = iconButtonVariants({ size: "sm" }),
}: {
  storageKey: string;
  onThemeChange?: (theme: SuiteTheme) => void;
  className?: string;
}) {
  const { theme, next, cycle } = useCycleTheme(storageKey, onThemeChange);
  const Icon = THEME_ICON[theme];
  return (
    <button
      type="button"
      className={className}
      aria-label={`Switch theme to ${SUITE_THEME_LABEL[next]}`}
      title="Switch theme"
      onClick={cycle}
    >
      <Icon />
    </button>
  );
}

/* ---- sign out ---------------------------------------------------------- */

/** The sign-out form around its submit control (a menu row or an icon button). */
function SignOutForm({ signOut, children }: { signOut: SuiteSignOut; children: ReactNode }) {
  // A URL is posted to; a server action carries its own method, and React refuses one alongside it.
  const isUrl = typeof signOut.action === "string";
  return (
    <form method={isUrl ? "post" : undefined} action={signOut.action as unknown as string} className="contents">
      {Object.entries(signOut.fields ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {children}
    </form>
  );
}

/* ---- profile menu ------------------------------------------------------ */

/** The avatar at the end of the tray, and its menu: Profile, Switch theme, Sign out. */
export function SuiteProfileMenu({
  user,
  links,
  signOut,
  themeStorageKey,
  onThemeChange,
  profileHref,
}: {
  user: SuiteUser;
  links: SuiteChromeLinks;
  signOut: SuiteSignOut;
  themeStorageKey?: string;
  onThemeChange?: (theme: SuiteTheme) => void;
  /** Accepted for compatibility; Settings lives in the workspace card. */
  settingsHref?: string;
  /** Accepted for compatibility. */
  role?: SuiteWorkspace["role"] | null;
  /** Where Profile leads. Default the console's profile; an app with its own sign-in passes its own page. */
  profileHref?: string;
}) {
  const who = user.name || user.email;
  const button = useRef<HTMLButtonElement>(null);
  const place = useMenuPlace(button, "w-60");
  const { theme, cycle } = useCycleTheme(themeStorageKey, onThemeChange);
  return (
    <Menu modal={false}>
      <MenuTrigger
        ref={button}
        className={cn(avatarButtonClasses, user.image && "overflow-hidden")}
        title="Account"
        aria-label={`Account: ${who}`}
      >
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" className="block size-full rounded-[inherit] object-cover" />
        ) : (
          initials(who)
        )}
      </MenuTrigger>
      <MenuContent {...place}>
        <div className={menuHeadClasses}>
          <Avatar name={who} image={user.image} size="md" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-medium text-t1">{user.name || user.email}</div>
            {user.name ? <div className="truncate text-[13px] text-t-meta">{user.email}</div> : null}
          </div>
        </div>
        <MenuLinkItem href={profileHref ?? suiteHref.profile(links)} closeOnClick>
          <IconUser />
          Profile
        </MenuLinkItem>
        <MenuItem closeOnClick={false} onClick={cycle}>
          {svg(15, <path d={THEME_PATH[theme]} />)}
          Switch theme
        </MenuItem>
        <SignOutForm signOut={signOut}>
          <MenuItem nativeButton render={<button type="submit" />}>
            <IconSignOut size={15} />
            Sign out
          </MenuItem>
        </SignOutForm>
      </MenuContent>
    </Menu>
  );
}

/* ---- share and notifications ------------------------------------------- */

function ShareButton({ share }: { share?: SuiteShare }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(t);
  }, [copied]);
  const onClick = async () => {
    if (share?.onShare) return share.onShare();
    const url = share?.url ?? window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt("Copy this link", url);
    }
  };
  return (
    <>
      <button type="button" className={trayButtonClasses} title="Share" aria-label="Share: copy link" onClick={onClick}>
        <IconShare />
      </button>
      {copied ? (
        <div
          className={cn(
            "fixed bottom-[calc(28px+env(safe-area-inset-bottom))] left-1/2 z-70 flex items-center gap-2.5 px-[18px] py-[13px] [transform:translateX(-50%)]",
            "rounded-(--r-panel) border border-solid border-bd-active bg-raised shadow-none",
            "text-[14px] font-medium tracking-[-.01em] whitespace-nowrap",
            "animate-[eva-toast_var(--dur-3)_var(--spring)_backwards]",
          )}
          role="status"
        >
          Link copied
        </div>
      ) : null}
    </>
  );
}

function NotificationsButton({
  notifications,
  className = trayButtonClasses,
}: {
  notifications?: SuiteNotifications;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  // ev-kit: the app's rows (.ev-menu-item, .ev-menu-sub ...) are drawn from the recipes.
  const place = useMenuPlace(button, "ev-kit w-80 p-2");
  const unread = !!notifications?.unread;
  return (
    <Menu
      modal={false}
      open={open}
      onOpenChange={(next) => {
        if (next) notifications?.onOpen?.();
        setOpen(next);
      }}
    >
      <MenuTrigger
        ref={button}
        className={className}
        title="Notifications"
        aria-label={unread ? "Notifications, unread" : "Notifications"}
      >
        <IconBell />
        {unread ? <span className={unreadDotClasses} aria-hidden /> : null}
      </MenuTrigger>
      <MenuContent
        {...place}
        onClick={(e) => {
          // Choosing a notification (a link or a button inside the menu) closes it.
          if ((e.target as HTMLElement).closest("a[href], button")) setOpen(false);
        }}
      >
        <div className={labelClasses}>Notifications</div>
        {notifications?.content ?? (
          <div className="px-2.5 py-[18px] text-center text-[13px] text-t-meta">You are all caught up.</div>
        )}
        {notifications?.href ? (
          <MenuLinkItem
            className="mt-1 rounded-t-none border-t border-solid border-bd-rule font-medium"
            href={notifications.href}
          >
            See all notifications
          </MenuLinkItem>
        ) : null}
      </MenuContent>
    </Menu>
  );
}

/* ---- search ------------------------------------------------------------ */

/** The header's search with its Ctrl K chip. Ctrl K (Cmd K) focuses it from anywhere on the page. */
export function SuiteSearch({
  config,
  navItems = [],
  autoFocus,
  onDone,
  hotkey = true,
  className,
}: {
  config?: SuiteSearchConfig;
  navItems?: SuiteSearchItem[];
  autoFocus?: boolean;
  onDone?: () => void;
  hotkey?: boolean;
  /** Layout where the shell places it (the compact bar, a website's bar). */
  className?: string;
}) {
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const [cursor, setCursor] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  useEffect(() => {
    if (autoFocus) input.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    if (!hotkey) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
        const el = input.current;
        if (!el || el.offsetParent === null) return; // hidden at this width
        e.preventDefault();
        el.focus();
        el.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey]);

  const pool = useMemo(() => [...(config?.items ?? []), ...navItems], [config?.items, navItems]);
  const query = q.trim().toLowerCase();
  // Live results are stored with the query they answer, so a stale answer is
  // simply ignored when rendering (no state reset inside the effect).
  const [answer, setAnswer] = useState<{ query: string; items: SuiteSearchItem[] }>({ query: "", items: [] });
  const suggest = config?.suggest;
  useEffect(() => {
    if (!suggest || query.length < 2) return;
    let stale = false;
    const t = window.setTimeout(() => {
      suggest(q.trim())
        .then((items) => !stale && setAnswer({ query, items: items.slice(0, 6) }))
        .catch(() => !stale && setAnswer({ query, items: [] }));
    }, 150);
    return () => {
      stale = true;
      window.clearTimeout(t);
    };
  }, [suggest, query, q]);
  const live = useMemo(
    () => (suggest && query.length >= 2 && answer.query === query ? answer.items : []),
    [suggest, query, answer],
  );
  const results = useMemo(() => {
    if (!query) return [];
    const local = pool.filter((i) => i.label.toLowerCase().includes(query) || i.meta?.toLowerCase().includes(query));
    const seen = new Set<string>();
    return [...live, ...local].filter((i) => (seen.has(i.href) ? false : (seen.add(i.href), true))).slice(0, 8);
  }, [pool, query, live]);

  const go = (href: string) => {
    setQ("");
    input.current?.blur();
    onDone?.();
    window.location.assign(href);
  };
  const submit = () => {
    const hit = results[Math.min(cursor, results.length - 1)];
    if (hit) return go(hit.href);
    if (!query) return;
    if (config?.onSubmit) {
      config.onSubmit(q.trim());
      onDone?.();
      return;
    }
    if (config?.href) {
      const sep = config.href.includes("?") ? "&" : "?";
      go(`${config.href}${sep}${encodeURIComponent(config.param ?? "q")}=${encodeURIComponent(q.trim())}`);
    }
  };

  const open = focused && results.length > 0;
  return (
    <div className={cn("relative min-w-[180px] flex-[0_1_300px]", className)} role="search">
      <label
        className={cn(
          "flex h-10 w-full items-center gap-2 rounded-(--r) border border-solid border-bd-input bg-subtle pr-1.5 pl-3 text-t-icon",
          "transition-[border-color,background] duration-(--dur-1) ease-(--ease)",
          "focus-within:border-t1 focus-within:bg-surface hover:not-focus-within:border-bd-active",
        )}
      >
        <IconSearch />
        <input
          ref={input}
          className={cn(inputFieldClasses, "text-[14px] text-t1")}
          value={q}
          placeholder={config?.placeholder ?? "Search..."}
          aria-label={config?.placeholder ?? "Search"}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          onChange={(e) => {
            setQ(e.target.value);
            setCursor(0);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => window.setTimeout(() => setFocused(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              setCursor((c) => Math.min(c + 1, Math.max(results.length - 1, 0)));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setCursor((c) => Math.max(c - 1, 0));
            } else if (e.key === "Escape") {
              setQ("");
              input.current?.blur();
              onDone?.();
            }
          }}
        />
        <Kbd className="leading-none" data-kbd="1" aria-hidden>
          Ctrl K
        </Kbd>
      </label>
      {open ? (
        <div
          className={cn(
            popupFrame(),
            "absolute inset-x-0 top-[calc(100%+6px)] z-31 origin-top p-1",
            "animate-[eva-menu_var(--dur-2)_var(--ease)_backwards]",
          )}
          id={listId}
          role="listbox"
        >
          {results.map((r, i) => (
            <a
              key={`${r.href}-${r.label}`}
              href={r.href}
              role="option"
              aria-selected={i === cursor}
              className={cn(itemClasses, "aria-selected:bg-fill1 aria-selected:font-medium aria-selected:text-t1")}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setQ("");
                onDone?.();
              }}
            >
              <span className={cn(rowTextClasses, "font-medium")}>{r.label}</span>
              {r.meta ? <span className={rowMetaClasses}>{r.meta}</span> : null}
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* ---- header ------------------------------------------------------------ */

export type SuiteTopBarProps = {
  /** A non-Evacor product's own mark (see SuiteBrand). */
  brand?: SuiteBrand;
  /** The page title (17px/500, truncates). */
  title: string;
  data: SuiteChromeData | null;
  /** Shown in the profile menu only when the console could not be reached. */
  fallbackUser: SuiteUser;
  links: SuiteChromeLinks;
  signOut: SuiteSignOut;
  themeStorageKey: string;
  /** The product name, for the compact bar's wordmark. Default: the app's name from SUITE_APPS. */
  appName?: string;
  /** Where the compact bar's wordmark leads. Default links.appHome. */
  homeHref?: string;
  /** The id of the drawer rail the compact bar's menu button opens. */
  drawerId?: string;
  /** The search field: omit for the built-in search over `navItems`, `false` to hide it. */
  search?: SuiteSearchConfig | false;
  navItems?: SuiteSearchItem[];
  share?: SuiteShare;
  notifications?: SuiteNotifications;
  onThemeChange?: (theme: SuiteTheme) => void;
  linkComponent?: SuiteLinkComponent;
  /** v1 drew a breadcrumb; the handbook has none. Accepted and not drawn. */
  crumb?: string;
  /**
   * Not drawn. The handbook's header is title, search and one tray; an app's own
   * actions belong in its page (the hero's actions or a panel toolbar).
   * @deprecated move these into the page.
   */
  actions?: ReactNode;
  /** Accepted for compatibility; Settings lives in the workspace card. */
  settingsHref?: string;
  /** Where the profile menu's Profile leads. Default the console's profile page. */
  profileHref?: string;
  /**
   * The app switcher in the tray. Default true. An app with its own sign-in turns
   * it off for people who have no Evacor apps to switch to (Evavet's candidates).
   */
  apps?: boolean;
};

function appNameOf(links: SuiteChromeLinks) {
  return SUITE_APPS.find((a) => a.slug === links.app)?.name ?? "Evacor";
}

function warnDropped(what: string, value: unknown) {
  if (process.env.NODE_ENV !== "production" && value !== undefined && value !== null && value !== false) {
    console.warn(
      `[evacor shell] "${what}" is not drawn: the header is title, search and one tray. Move it into the page.`,
    );
  }
}

/** A node passed where the new object props are expected (share / notifications) is a v2 leftover. */
function objectProp<T>(value: T | ReactNode | undefined, what: string): T | undefined {
  if (value === undefined || value === null || value === false) return undefined;
  if (isValidElement(value) || typeof value !== "object") {
    warnDropped(what, value);
    return undefined;
  }
  return value as T;
}

/**
 * The header. Wide screens: title, search, one tray [Share, Notifications,
 * App switcher, Profile]. Below 1200px: the compact bar [menu, wordmark, search, notifications, profile].
 */
export function SuiteTopBar(props: SuiteTopBarProps) {
  const { title, data, fallbackUser, links, signOut, themeStorageKey, drawerId, search, navItems, onThemeChange } =
    props;
  warnDropped("actions", props.actions);
  const share = objectProp<SuiteShare>(props.share, "share");
  const notifications = objectProp<SuiteNotifications>(props.notifications, "notifications");
  const user = data?.user ?? fallbackUser;
  const appName = props.appName ?? appNameOf(links);
  const Link: ElementType = props.linkComponent ?? NextLink;
  const [mSearch, setMSearch] = useState(false);
  const tray = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  // The tray's menus hang 8px under its padding edge and line up with its end (the tray has a 1px border).
  const trayPlace = useMemo<MenuPlace>(() => ({ anchor: tray, align: "end", sideOffset: 7, alignOffset: 0 }), []);
  // Compact bar: the notifications run the width of the screen with a 14px margin, 6px under the bar;
  // the profile menu hangs 8px under its slot, 1px past its end.
  const notesPlace = useMemo<MenuPlace>(
    () => ({
      anchor: bar,
      align: "start",
      sideOffset: 6,
      alignOffset: 14,
      className: "w-[calc(var(--anchor-width)-28px)] max-w-none",
    }),
    [],
  );
  const profilePlace = useMemo<MenuPlace>(
    () => ({ anchor: slot, align: "end", sideOffset: 8, alignOffset: -1, className: "max-w-[calc(100vw-28px)]" }),
    [],
  );

  const profile = (
    <SuiteProfileMenu
      user={user}
      links={links}
      signOut={signOut}
      themeStorageKey={themeStorageKey}
      onThemeChange={onThemeChange}
      profileHref={props.profileHref}
    />
  );
  const compactButton = cn(topbarButtonClasses, "relative");

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-30 flex h-14 items-center gap-2.5 pr-[22px] pl-6",
          "border-b border-solid border-bd-panel bg-surface [-webkit-backdrop-filter:var(--glass)] [backdrop-filter:var(--glass)]",
          "[@media(max-width:1199px)]:hidden",
        )}
      >
        <div className="min-w-0 flex-1 truncate text-[17px] font-medium tracking-[-.02em]">{title}</div>
        {search === false ? null : <SuiteSearch config={search} navItems={navItems} />}
        <div
          ref={tray}
          className="relative flex h-10 shrink-0 items-center gap-0.5 rounded-(--r) border border-solid border-bd-input bg-subtle px-1"
        >
          <MenuPlaceContext.Provider value={trayPlace}>
            <ShareButton share={share} />
            <NotificationsButton notifications={notifications} />
            {props.apps === false ? null : (
              <AppLauncher links={links} subtitle={data?.workspace.name ?? "Evacor Suite"} />
            )}
            {profile}
          </MenuPlaceContext.Provider>
        </div>
      </header>
      <div
        ref={bar}
        className={cn(
          "fixed inset-x-0 top-0 z-40 hidden h-[calc(56px+env(safe-area-inset-top))] items-center gap-2.5",
          "pt-[env(safe-area-inset-top)] pr-[max(14px,env(safe-area-inset-right))] pb-0 pl-[max(14px,env(safe-area-inset-left))]",
          "border-b border-solid border-transparent [background-image:linear-gradient(var(--surface),var(--surface)),var(--rim)] [background-clip:padding-box,border-box] [background-origin:border-box]",
          "[-webkit-backdrop-filter:saturate(180%)_blur(20px)] [backdrop-filter:saturate(180%)_blur(20px)]",
          "[[data-theme=brand]_&]:border-bd-panel [[data-theme=brand]_&]:bg-surface [[data-theme=brand]_&]:bg-none",
          "[@media(max-width:1199px)]:flex",
        )}
      >
        {drawerId ? (
          <button
            type="button"
            className={compactButton}
            aria-label="Menu"
            aria-controls={drawerId}
            onClick={() => window.dispatchEvent(new CustomEvent(SUITE_DRAWER_EVENT, { detail: { id: drawerId } }))}
          >
            <IconMenu />
          </button>
        ) : null}
        {mSearch && search !== false ? (
          <>
            <div className="flex min-w-0 flex-1">
              <SuiteSearch
                className="min-w-0 flex-auto [&_input]:text-[16px]"
                config={search}
                navItems={navItems}
                autoFocus
                hotkey={false}
                onDone={() => setMSearch(false)}
              />
            </div>
            <button
              type="button"
              className={cn(compactButton, "w-auto px-1.5 font-[family-name:inherit] text-[14px] font-medium text-t1")}
              onClick={() => setMSearch(false)}
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <div className="min-w-0 flex-1">
              <Brand
                appName={appName}
                href={props.homeHref ?? links.appHome}
                link={Link}
                brand={props.brand}
                wordmarkClassName="text-[14px]"
              />
            </div>
            {search === false ? null : (
              <button
                type="button"
                className={compactButton}
                title="Search"
                aria-label="Search"
                onClick={() => setMSearch(true)}
              >
                <IconSearch />
              </button>
            )}
            <div className="relative flex h-11 shrink-0 items-center">
              <MenuPlaceContext.Provider value={notesPlace}>
                <NotificationsButton notifications={notifications} className={compactButton} />
              </MenuPlaceContext.Provider>
            </div>
            <div ref={slot} className="relative flex h-11 shrink-0 items-center">
              <MenuPlaceContext.Provider value={profilePlace}>{profile}</MenuPlaceContext.Provider>
            </div>
          </>
        )}
      </div>
    </>
  );
}

/* ---- workspace card (foot of the rail) --------------------------------- */

/**
 * The workspace card pinned at the foot of the rail: the active workspace, its
 * menu (opening upwards) to switch or create one, and Settings / Theme / Sign out.
 */
export function SuiteWorkspaceSwitcher({
  data,
  links,
  signOut,
  themeStorageKey,
  onThemeChange,
  settingsHref,
  workspace: own,
}: {
  data: SuiteChromeData | null;
  /** Without console data: the app's own workspace instead of "Evacor workspace". */
  workspace?: SuiteOwnWorkspace;
  links: SuiteChromeLinks;
  signOut?: SuiteSignOut;
  themeStorageKey?: string;
  onThemeChange?: (theme: SuiteTheme) => void;
  /** Default suiteHref.settings for the person's role. */
  settingsHref?: string;
}) {
  // Where a switch returns: the page as it is when the menu is used, not as it was rendered.
  const [here, setHere] = useState("/");
  useEffect(() => {
    const read = () => setHere(`${window.location.pathname}${window.location.search}`);
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  const card = useRef<HTMLDivElement>(null);

  const actions = (
    <div className="mt-3.5 flex items-center gap-2 border-t border-solid border-bd-rule pt-3.5">
      <a
        className={iconButtonVariants({ size: "sm" })}
        href={settingsHref ?? (own ? own.href : suiteHref.settings(links, data?.workspace.role))}
        aria-label="Settings"
        title="Settings"
      >
        <IconSettings />
      </a>
      {themeStorageKey ? <SuiteThemeButton storageKey={themeStorageKey} onThemeChange={onThemeChange} /> : null}
      <span className="min-w-0 flex-1" />
      {signOut ? (
        <SignOutForm signOut={signOut}>
          <button type="submit" className={iconButtonVariants({ size: "sm" })} aria-label="Sign out" title="Sign out">
            <IconSignOut />
          </button>
        </SignOutForm>
      ) : null}
    </div>
  );
  const rowClasses =
    "group/ws m-0 flex w-full cursor-pointer items-center gap-[11px] rounded-(--r) border-0 bg-transparent p-0 text-left";
  const who = (name: ReactNode, detail: ReactNode) => (
    <span className="min-w-0 flex-1">
      <span className="block truncate text-[15px] font-medium tracking-[-.01em]">{name}</span>
      <span className="block truncate text-[13px] text-t-meta">{detail}</span>
    </span>
  );

  if (!data) {
    return (
      <div data-slot="card" className={cn(cardClasses(), "relative shrink-0 p-3.5")}>
        <a className={cn(rowClasses, "text-t1")} href={own ? own.href : `${links.suiteOrigin}/home`}>
          <Presence>
            <Avatar name={own ? own.name || "W" : "E"} image={own?.image ?? null} size="lg" />
          </Presence>
          {who(own ? own.name : "Evacor workspace", own ? own.detail : "Open in Evacor")}
          <IconChevronRight />
        </a>
        {actions}
      </div>
    );
  }

  const { workspace, workspaces } = data;
  const detail = `${ROLE_LABEL[workspace.role]}${workspace.tier ? ` · ${TIER_LABEL[workspace.tier]}` : ""}`;
  return (
    <div ref={card} data-slot="card" className={cn(cardClasses(), "relative shrink-0 p-3.5")}>
      <Menu modal={false}>
        <MenuTrigger
          className={cn(rowClasses, "text-inherit")}
          aria-label={`Workspace: ${workspace.name}. Switch workspace`}
        >
          <Presence>
            <Avatar name={workspace.name || "W"} image={workspace.logo} size="lg" />
          </Presence>
          {who(workspace.name, detail)}
          <IconChevronRight />
        </MenuTrigger>
        {actions}
        {/* Opens upwards over the card, as wide as its inside: 6px above its padding edge. */}
        <MenuContent
          anchor={card}
          container={card}
          side="top"
          align="start"
          sideOffset={5}
          alignOffset={1}
          positionMethod="absolute"
          collisionAvoidance={{ side: "none", align: "none" }}
          matchTriggerWidth={false}
          className="w-[calc(var(--anchor-width)-2px)] p-2"
        >
          <div className={labelClasses}>Your workspaces</div>
          {workspaces.map((w) =>
            w.id === workspace.id ? (
              <div key={w.id} className={cn(itemClasses, "bg-fill1 font-medium text-t1")} aria-current="true">
                <Avatar name={w.name || "W"} image={w.logo} size="sm" />
                <span className={rowTextClasses}>{w.name}</span>
                <span className={rowMetaClasses}>{ROLE_LABEL[w.role]}</span>
                <IconCheck />
              </div>
            ) : (
              <MenuLinkItem
                key={w.id}
                closeOnClick
                href={suiteHref.switchWorkspace(links, w.id, here)}
                onClick={(e) => {
                  e.currentTarget.href = suiteHref.switchWorkspace(
                    links,
                    w.id,
                    `${window.location.pathname}${window.location.search}`,
                  );
                }}
              >
                <Avatar name={w.name || "W"} image={w.logo} size="sm" />
                <span className={rowTextClasses}>{w.name}</span>
                <span className={rowMetaClasses}>{ROLE_LABEL[w.role]}</span>
              </MenuLinkItem>
            ),
          )}
          <MenuLinkItem className="font-medium" href={suiteHref.createWorkspace(links)}>
            <IconPlus />
            Create workspace
          </MenuLinkItem>
        </MenuContent>
      </Menu>
    </div>
  );
}

/* ---- rail -------------------------------------------------------------- */

function NavGroup({ group, active, link }: { group: SuiteNavGroup; active?: string; link: ElementType }) {
  const collapsible = group.collapsible ?? true;
  const [open, setOpen] = useState(group.defaultOpen ?? true);
  const bodyId = useId();
  return (
    <UiNavGroup>
      {collapsible ? (
        <button
          type="button"
          className={cn(
            navLabelClasses,
            "group/head m-0 flex w-full cursor-pointer items-center border-0 bg-transparent text-left font-[family-name:inherit] normal-case aria-[expanded=false]:pb-0",
          )}
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="min-w-0 flex-1">{group.label}</span>
          <span className="inline-flex text-t-chev transition-[rotate] duration-(--dur-2) ease-(--spring) group-aria-[expanded=false]/head:-rotate-90">
            <IconChevron />
          </span>
        </button>
      ) : (
        <div className={navLabelClasses}>{group.label}</div>
      )}
      <Nav id={bodyId} hidden={!open} aria-label={group.label}>
        {group.items.map((item) => (
          <NavItem key={item.key} item={item} active={active} link={link} />
        ))}
      </Nav>
    </UiNavGroup>
  );
}

function NavItem({ item, active, link: Link }: { item: SuiteNavItem; active?: string; link: ElementType }) {
  const current = item.key === active;
  const [open, setOpen] = useState(current);
  const row = (
    <UiNavItem
      as={Link}
      href={item.href}
      current={current}
      count={item.count}
      className={item.sections?.length ? "min-w-0 flex-1" : undefined}
    >
      {item.icon ? (
        <span className="inline-flex size-[18px] shrink-0 items-center justify-center text-t-icon transition-[color] duration-(--dur-2) ease-(--ease) in-aria-[current=page]:text-t1 [&_svg]:size-[18px]">
          {item.icon}
        </span>
      ) : null}
      <span className={rowTextClasses}>{item.label}</span>
    </UiNavItem>
  );
  if (!item.sections?.length) return row;
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-0.5">
        {row}
        <button
          type="button"
          className={cn(
            "m-0 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-(--r) border-0 bg-transparent p-0 text-t-chev",
            "transition-[background,color] duration-(--dur-1) ease-(--ease)",
            "[&_svg]:transition-[rotate] [&_svg]:duration-(--dur-2) [&_svg]:ease-(--spring) aria-[expanded=false]:[&_svg]:-rotate-90",
          )}
          aria-expanded={open}
          aria-label={`${open ? "Collapse" : "Expand"} ${item.label}`}
          onClick={() => setOpen((v) => !v)}
        >
          <IconChevron />
        </button>
      </div>
      {open
        ? item.sections.map((s) => (
            <Link key={s.key ?? s.href} href={s.href} className={cn(navItemClasses, "pl-11 text-[14px]")}>
              {s.label}
            </Link>
          ))
        : null}
    </div>
  );
}

export type SuiteRailProps = {
  /** The product name: drawn as the wordmark next to the mark. */
  appName: string;
  /** A non-Evacor product's own mark (see SuiteBrand). Evacor apps leave it out. */
  brand?: SuiteBrand;
  /** Accepted for compatibility; the brand block is the Evacor mark, not a monogram. */
  monogram?: string;
  /** Where the brand block leads. */
  homeHref: string;
  /** Title Case groups of at most seven items each. */
  nav: SuiteNavGroup[];
  /** The `key` of the item for this page. */
  active?: string;
  /** Context cards under the nav (favourites, recents, saved views). Use `.ev-card` blocks. */
  context?: ReactNode;
  /** Replaces the workspace card. Do not use: every app shows the same card. */
  footer?: ReactNode;
  data: SuiteChromeData | null;
  links: SuiteChromeLinks;
  signOut?: SuiteSignOut;
  themeStorageKey?: string;
  onThemeChange?: (theme: SuiteTheme) => void;
  settingsHref?: string;
  /** For an app with its own sign-in: its workspace card without console data. */
  workspace?: SuiteOwnWorkspace;
  /** The link for the brand block and nav. Default: Next.js `Link`. */
  linkComponent?: SuiteLinkComponent;
};

/** The 300px rail. Below 1200px it is a drawer (`open`, `onNavigate`). */
export function SuiteRail({
  appName,
  brand,
  homeHref,
  nav,
  active,
  context,
  footer,
  data,
  links,
  signOut,
  themeStorageKey,
  onThemeChange,
  settingsHref,
  workspace,
  linkComponent,
  id,
  open,
  onNavigate,
}: SuiteRailProps & { id?: string; open?: boolean; onNavigate?: () => void }) {
  const Link: ElementType = linkComponent ?? NextLink;
  warnDropped("footer", footer);
  return (
    <aside
      id={id}
      // ev-kit: the rail's cards and the app's own context cards draw the newer recipes inside it.
      className={cn(
        "ev-kit sticky top-0 z-30 flex h-screen w-[300px] shrink-0 flex-col gap-4 overflow-hidden px-[18px] py-[22px] supports-[height:100dvh]:h-dvh",
        "border-r border-solid border-transparent [background-image:linear-gradient(var(--surface),var(--surface)),var(--rim)] [background-clip:padding-box,border-box] [background-origin:border-box]",
        "[[data-theme=brand]_&]:border-bd-panel [[data-theme=brand]_&]:bg-surface [[data-theme=brand]_&]:bg-none",
        // Below 1200px: a drawer from the left edge, opaque in Brand over the page it covers.
        "[@media(max-width:1199px)]:fixed [@media(max-width:1199px)]:inset-y-0 [@media(max-width:1199px)]:left-0 [@media(max-width:1199px)]:z-45 [@media(max-width:1199px)]:h-auto! [@media(max-width:1199px)]:w-[min(320px,86vw)]",
        "[@media(max-width:1199px)]:pt-[calc(18px+env(safe-area-inset-top))] [@media(max-width:1199px)]:pr-[18px] [@media(max-width:1199px)]:pb-[calc(22px+env(safe-area-inset-bottom))] [@media(max-width:1199px)]:pl-[max(18px,env(safe-area-inset-left))]",
        "[@media(max-width:1199px)]:invisible [@media(max-width:1199px)]:[transform:translate3d(-102%,0,0)] [@media(max-width:1199px)]:[transition:transform_var(--dur-2)_var(--ease-in),visibility_0s_linear_var(--dur-2)]",
        "[@media(max-width:1199px)]:data-[open=true]:visible [@media(max-width:1199px)]:data-[open=true]:[transform:translate3d(0,0,0)] [@media(max-width:1199px)]:data-[open=true]:[transition:transform_var(--dur-3)_var(--spring)]",
        "[@media(max-width:1199px)]:[[data-theme=brand]_&]:bg-page",
      )}
      data-open={open ? "true" : "false"}
      onClick={(e) => {
        if (onNavigate && (e.target as HTMLElement).closest("a[href]")) onNavigate();
      }}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Brand
          appName={appName}
          href={homeHref}
          link={Link}
          brand={brand}
          className="border-b border-solid border-bd-rule px-1.5 pt-0 pb-4"
        />
        {nav.map((g) => (
          <NavGroup key={g.label} group={g} active={active} link={Link} />
        ))}
        {context ? <div className="flex flex-col gap-4">{context}</div> : null}
      </div>
      <div className="shrink-0 border-t border-solid border-bd-rule" />
      <SuiteWorkspaceSwitcher
        data={data}
        links={links}
        signOut={signOut}
        themeStorageKey={themeStorageKey}
        onThemeChange={onThemeChange}
        settingsHref={settingsHref}
        workspace={workspace}
      />
    </aside>
  );
}

/* ---- the whole shell --------------------------------------------------- */

const COMPACT = "(max-width: 1199px)";

export type SuiteShellProps = SuiteRailProps & {
  /** The page title in the header. */
  title: string;
  fallbackUser: SuiteUser;
  signOut: SuiteSignOut;
  themeStorageKey: string;
  search?: SuiteSearchConfig | false;
  share?: SuiteShare;
  notifications?: SuiteNotifications;
  /** @deprecated not drawn; move the app's actions into the page. */
  actions?: ReactNode;
  /** The drawer's id. Default "suite-rail". */
  drawerId?: string;
  /** Extra class on <main> (it is `ev-shell-main`). */
  mainClassName?: string;
  /** See SuiteTopBarProps.profileHref. */
  profileHref?: string;
  /** See SuiteTopBarProps.apps. */
  apps?: boolean;
  children: ReactNode;
};

/**
 * The page frame: rail + header + a main column that fills the viewport. Below
 * 1200px the compact bar replaces the header and the rail becomes a drawer.
 * The last child of <main> stretches to the bottom of the screen.
 */
export function SuiteShell(props: SuiteShellProps) {
  const {
    title,
    fallbackUser,
    signOut,
    themeStorageKey,
    actions,
    search,
    share,
    notifications,
    drawerId = "suite-rail",
    mainClassName,
    profileHref,
    apps,
    children,
    ...rail
  } = props;
  const [open, setOpen] = useState(false);
  const toggle = useCallback(() => setOpen((v) => !v), []);
  useSuiteDrawerToggle(drawerId, toggle);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        document.querySelector<HTMLElement>(`[aria-controls="${drawerId}"]`)?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    // Focus moves into the drawer once it can take it: it turns visible as it opens (a few
    // frames later under reduced motion), and focus() on a hidden element does nothing.
    let frame = 0;
    let tries = 0;
    const focusIn = () => {
      const first = document.getElementById(drawerId)?.querySelector<HTMLElement>("a, button");
      first?.focus();
      if (first && document.activeElement !== first && ++tries < 30) frame = window.requestAnimationFrame(focusIn);
    };
    frame = window.requestAnimationFrame(focusIn);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = prev;
    };
  }, [open, drawerId]);

  // Turned past 1200px, the rail is persistent: the drawer must not stay open behind it.
  useEffect(() => {
    const mq = window.matchMedia(COMPACT);
    const onChange = () => {
      if (!mq.matches) setOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const navItems = useMemo<SuiteSearchItem[]>(
    () =>
      rail.nav.flatMap((g) =>
        g.items.flatMap((i) => [
          { label: i.label, href: i.href, meta: g.label },
          ...(i.sections ?? []).map((s) => ({ label: s.label, href: s.href, meta: i.label })),
        ]),
      ),
    [rail.nav],
  );

  return (
    <div className="flex min-h-screen font-sans text-t1 supports-[min-height:100dvh]:min-h-dvh [@media(max-width:1199px)]:flex-col">
      {open ? (
        <div
          className="fixed inset-0 z-44 hidden animate-[eva-fade_var(--dur-2)_var(--ease-soft)_both] bg-scrim [@media(max-width:1199px)]:block"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      ) : null}
      <SuiteRail
        {...rail}
        signOut={signOut}
        themeStorageKey={themeStorageKey}
        id={drawerId}
        open={open}
        onNavigate={() => setOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <SuiteTopBar
          title={title}
          appName={rail.appName}
          brand={rail.brand}
          homeHref={rail.homeHref}
          data={rail.data}
          fallbackUser={fallbackUser}
          links={rail.links}
          signOut={signOut}
          themeStorageKey={themeStorageKey}
          drawerId={drawerId}
          search={search}
          navItems={navItems}
          share={share}
          notifications={notifications}
          actions={actions}
          onThemeChange={rail.onThemeChange}
          linkComponent={rail.linkComponent}
          profileHref={profileHref}
          apps={apps}
        />
        <main
          // ev-shell-main: a hook for the app's own layout rules; it draws nothing.
          className={cn(
            "ev-shell-main box-border flex min-h-[calc(100dvh-56px)] min-w-0 flex-1 flex-col gap-4 px-[22px] pt-[18px] pb-7",
            // The last block stretches to the bottom of the screen.
            "[&>:last-child:not(.ev-toast):not(script):not(style)]:flex-[1_0_auto]",
            "[@media(max-width:1199px)]:min-h-dvh [@media(max-width:1199px)]:px-[18px] [@media(max-width:1199px)]:pt-[calc(56px+env(safe-area-inset-top)+16px)]",
            "[@media(max-width:720px)]:px-4",
            mainClassName,
          )}
          id="main"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
