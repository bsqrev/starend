/**
 * Evacor shell · vendored from bsqagency/evacor-design-system (shell/).
 * Do not edit this copy: change the design system and release; the sync updates every app.
 *
 * The shell's own Tailwind recipes, shared by suite-chrome, suite-site, suite-auth and
 * app-launcher: the brand block, the tray and compact-bar buttons, the unread dot and
 * the menus' rows. Internal to the shell: apps build with `ui/` and the page blocks.
 */

/** The brand block: the mark and the wordmark on one line. */
export const brandClasses = "flex min-w-0 items-center gap-2.5";

/** The Evacor mark, 24px tall, in --logo. */
export const markClasses = "block h-6 w-[11.42px] shrink-0 text-(--logo)";

/** A product's own mark (an <svg> or <img> next to the wordmark): 24px tall, in --logo. */
export const ownMarkClasses =
  "[&>img]:block [&>img]:h-6 [&>img]:w-auto [&>img]:shrink-0 [&>img]:text-(--logo) [&>svg:not([data-evacor-mark])]:block [&>svg:not([data-evacor-mark])]:h-6 [&>svg:not([data-evacor-mark])]:w-auto [&>svg:not([data-evacor-mark])]:shrink-0 [&>svg:not([data-evacor-mark])]:text-(--logo)";

/** The product name next to the mark: 15px/500, uppercase, spaced. */
export const wordmarkClasses = "truncate text-[15px] font-medium tracking-[.14em] uppercase";

/** A 32px button in the header's tray (Share, Notifications, Apps); filled while its menu is open. */
export const trayButtonClasses = [
  "relative m-0 flex size-8 cursor-pointer appearance-none items-center justify-center rounded-(--r) border-0 bg-transparent p-0 font-[family-name:inherit] leading-[inherit] text-t-nav",
  "[transition:background_var(--dur-1)_var(--ease),color_var(--dur-1)_var(--ease),scale_var(--dur-2)_var(--spring)]",
  "hover:bg-fill1 hover:text-t1 aria-expanded:bg-fill1 aria-expanded:text-t1",
  "active:scale-[.94] active:duration-(--dur-1) active:ease-(--ease)",
].join(" ");

/** A 44px button in the compact bar (and the website's menu button). */
export const topbarButtonClasses = [
  "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-(--r) border-0 bg-transparent p-0 text-t-nav",
  "[transition:background_var(--dur-1)_var(--ease),color_var(--dur-1)_var(--ease),scale_var(--dur-2)_var(--spring)]",
  "hover:bg-fill1 hover:text-t1 active:scale-[.94] active:duration-(--dur-1) active:ease-(--ease)",
].join(" ");

/** The unread dot on the bell: 6px, ringed in the tray's fill. */
export const unreadDotClasses =
  "absolute top-[7px] right-2 size-1.5 rounded-full border-[1.5px] border-solid border-subtle bg-t1";

/** A menu's head: the person's avatar, name and email over a rule. */
export const menuHeadClasses = "mb-1 flex items-center gap-2.5 border-b border-solid border-bd-rule px-2.5 pt-2.5 pb-3";

/** A row's main text: fills the row, one line. */
export const rowTextClasses = "min-w-0 flex-1 truncate";

/** A row's end note (a role, a section): 12px, faint. */
export const rowMetaClasses = "shrink-0 text-[12px] text-t-faint";
