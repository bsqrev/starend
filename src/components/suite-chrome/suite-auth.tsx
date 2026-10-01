"use client";

/**
 * Evacor shell · vendored from bsqagency/evacor-design-system (shell/).
 * Do not edit this copy: change the design system and release; the sync updates every app.
 *
 * The sign-in frame: every page a person meets before they are signed in (sign in,
 * sign up, forgot and reset password, invitations) draws it, so signing in looks
 * the same for every product.
 *
 *   AuthFrame           full-viewport page: the brand block (mark + wordmark) top left,
 *                       the theme switch top right, one centred column, an optional
 *                       small footer line at the bottom of the page
 *   AuthCard            the card: title, optional subtitle, the form; `footer` is the
 *                       line under the card ("Don't have an account? Sign up")
 *   AuthDivider         the centred "or" between the form and the providers
 *   AuthProviderButton  a full-width secondary button with a provider icon
 *   GoogleIcon          the Google "G" (Google's four brand colours: a documented
 *                       third-party exception, see README.md)
 *   SuiteThemeToggle    the icon button that cycles brand -> dark -> light, the same
 *                       button the apps use (never a Light / Dark / Brand text control)
 *
 * The card's commit button is the screen's one accent (`.ev-btn.ev-btn--accent`);
 * provider buttons and links are monochrome. `ev-kit` is on AuthFrame's root, so the
 * newer recipes (.ev-brand, .ev-choice ...) apply inside it.
 */

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Brand, SuiteThemeButton, type SuiteBrand, type SuiteTheme } from "./suite-chrome";
import { buttonVariants, iconButtonVariants } from "../evacor-ui/button";
import { Panel } from "../evacor-ui/card";
import { cn } from "../evacor-ui/cn";

/** The theme switch for a page without the shell: brand -> dark -> light, the apps' own button. */
export function SuiteThemeToggle({
  storageKey,
  onThemeChange,
}: {
  /** The product's theme key, the same one its pre-paint script reads (`<app>-theme`). */
  storageKey: string;
  onThemeChange?: (theme: SuiteTheme) => void;
}) {
  return (
    <SuiteThemeButton
      storageKey={storageKey}
      onThemeChange={onThemeChange}
      className={cn(iconButtonVariants(), "[@media(max-width:720px)]:size-11")}
    />
  );
}

export function AuthFrame({
  appName = "Evacor",
  brand,
  homeHref,
  themeStorageKey,
  onThemeChange,
  footer,
  children,
}: {
  /**
   * The wordmark next to the mark. "Evacor" by default; the name of the product the
   * person is signing in to when the page knows it (from an allow-list, never from
   * text in the URL).
   */
  appName?: string;
  /** A non-Evacor product's own mark (see SuiteBrand in suite-chrome). An Evacor app passes nothing. */
  brand?: SuiteBrand;
  /** Where the brand block leads (a marketing site, say). Omit for a plain brand block. */
  homeHref?: string;
  themeStorageKey: string;
  onThemeChange?: (theme: SuiteTheme) => void;
  /** A small line at the bottom of the page (legal links, a copyright). */
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    // ev-kit: the page's own form draws the newer recipes (.ev-choice, .ev-signin-row ...) inside it.
    <div
      className={cn(
        "ev-kit flex min-h-screen flex-col font-sans text-t1 supports-[min-height:100dvh]:min-h-dvh",
        "pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]",
        // Phones: 16px text in the fields, so iOS does not zoom in on focus.
        "[@media(max-width:720px)]:[&_.ev-input]:text-[16px] [@media(max-width:720px)]:[&_input]:text-[16px]",
      )}
    >
      <header className="flex h-16 shrink-0 items-center justify-between gap-4 px-6 [@media(max-width:720px)]:h-14 [@media(max-width:720px)]:px-4">
        <Brand appName={appName} href={homeHref} link={homeHref ? "a" : undefined} brand={brand} />
        <SuiteThemeToggle storageKey={themeStorageKey} onThemeChange={onThemeChange} />
      </header>
      <main className="flex flex-[1_0_auto] items-center justify-center px-6 pt-6 pb-12 [@media(max-width:720px)]:items-start [@media(max-width:720px)]:px-4 [@media(max-width:720px)]:pt-4 [@media(max-width:720px)]:pb-8">
        <div className="flex w-[min(380px,100%)] flex-col gap-4 [@media(max-width:720px)]:w-full">{children}</div>
      </main>
      {footer ? (
        <footer className="shrink-0 px-6 pt-4 pb-6 text-center text-[12px] text-t-meta [@media(max-width:720px)]:px-4 [@media(max-width:720px)]:pt-3 [@media(max-width:720px)]:pb-5">
          {footer}
        </footer>
      ) : null}
    </div>
  );
}

export function AuthCard({
  title,
  subtitle,
  footer,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  /** The line under the card: "Don't have an account? Sign up". */
  footer?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <>
      <Panel
        as="section"
        className={cn(
          "flex flex-col gap-5 px-6 pt-7 pb-6 [@media(max-width:720px)]:px-[18px] [@media(max-width:720px)]:pt-6 [@media(max-width:720px)]:pb-5",
          "animate-[eva-rise_var(--dur-3)_var(--ease)_backwards]",
        )}
      >
        <div className="flex flex-col gap-1.5 text-center">
          <h1 className="m-0 text-[20px] leading-[1.25] font-medium tracking-[-.02em] text-balance">{title}</h1>
          {subtitle ? (
            <p className="m-0 text-[14px] leading-[1.5] font-normal text-pretty text-t-sub">{subtitle}</p>
          ) : null}
        </div>
        {children ? <div className="flex min-w-0 flex-col gap-3">{children}</div> : null}
      </Panel>
      {footer ? <div className="text-center text-[13px] text-t-sub">{footer}</div> : null}
    </>
  );
}

/** The centred "or" between the form and the provider buttons. */
export function AuthDivider({ label = "or" }: { label?: string }) {
  return (
    <div className="flex justify-center text-[12px] leading-none text-t-meta" role="separator" aria-label={label}>
      <span aria-hidden>{label}</span>
    </div>
  );
}

/** "Log in with Google": a full-width secondary button with the provider's icon. Monochrome; never the accent. */
export function AuthProviderButton({
  icon,
  children,
  type = "button",
  className,
  ...button
}: { icon: ReactNode; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cn(
        buttonVariants({ variant: "secondary" }),
        "inline-flex min-h-11 w-full items-center justify-center gap-2.5 text-[14px]",
        className,
      )}
      {...button}
    >
      <span className="inline-flex shrink-0" aria-hidden>
        {icon}
      </span>
      <span>{children}</span>
    </button>
  );
}

/**
 * The Google "G". Google requires its own four colours on its sign-in button, so
 * these are the one place literal colours appear in the design system.
 */
export function GoogleIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable="false">
      <path
        fill="#4285F4" /* ds-allow: Google brand colours */
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 01-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"
      />
      <path
        fill="#34A853" /* ds-allow: Google brand colours */
        d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0012 24z"
      />
      <path
        fill="#FBBC05" /* ds-allow: Google brand colours */
        d="M5.3 14.3a7.2 7.2 0 010-4.6V6.6H1.3a12 12 0 000 10.8z"
      />
      <path
        fill="#EA4335" /* ds-allow: Google brand colours */
        d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 001.3 6.6l4 3.1c.9-2.8 3.6-4.9 6.7-4.9z"
      />
    </svg>
  );
}
