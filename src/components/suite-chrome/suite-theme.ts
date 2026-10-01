/**
 * Evacor shell · vendored from bsqagency/evacor-design-system (shell/).
 * Do not edit this copy: change the design system and release; the sync updates every app.
 *
 * The three themes of Design System v2, as plain data and one pre-paint script,
 * so a server layout can import it (no "use client") and tests can load it.
 *
 *   brand   the default: a black page with a green glow and transparent glass panels
 *   dark    solid near-black surfaces
 *   light   warm grey page, white panels
 *
 * The toggle cycles brand -> dark -> light -> brand.
 *
 * On <html>: `data-theme="<theme>"`, and the `dark` class for brand AND dark (both
 * are dark surfaces, so an app on next-themes / Tailwind `dark:` variants gets its
 * dark styles in brand too), and `color-scheme`.
 */

export type SuiteTheme = "brand" | "dark" | "light";

export const SUITE_THEMES: readonly SuiteTheme[] = ["brand", "dark", "light"];

export const DEFAULT_SUITE_THEME: SuiteTheme = "brand";

export const SUITE_THEME_LABEL: Record<SuiteTheme, string> = { brand: "Brand", dark: "Dark", light: "Light" };

export function isSuiteTheme(value: unknown): value is SuiteTheme {
  return value === "brand" || value === "dark" || value === "light";
}

/** A stored value, from any version of the chrome: "light" and "dark" (v1) still mean themselves; anything else is the default. */
export function normalizeSuiteTheme(value: unknown): SuiteTheme {
  return isSuiteTheme(value) ? value : DEFAULT_SUITE_THEME;
}

/** brand -> dark -> light -> brand. */
export function nextSuiteTheme(current: SuiteTheme): SuiteTheme {
  return SUITE_THEMES[(SUITE_THEMES.indexOf(current) + 1) % SUITE_THEMES.length];
}

/** True for the themes drawn on dark surfaces (they carry the `dark` class). */
export function isDarkSuiteTheme(theme: SuiteTheme): boolean {
  return theme !== "light";
}

/**
 * The pre-paint script. Put it first in <head> so the page never flashes the
 * wrong theme:
 *
 *   <html lang="en" data-theme="brand" className="dark" suppressHydrationWarning>
 *     <head><script dangerouslySetInnerHTML={{ __html: suiteThemeScript("evacor-theme") }} /></head>
 *
 * It reads the app's own storage key, accepts the v1 values "light" and "dark"
 * as they are, and falls back to brand for anything else (including nothing).
 */
export function suiteThemeScript(storageKey: string): string {
  const key = JSON.stringify(storageKey);
  return (
    `try{var d=document.documentElement,t=null;try{t=localStorage.getItem(${key})}catch(e){}` +
    `if(t!=="brand"&&t!=="dark"&&t!=="light")t="brand";` +
    `d.setAttribute("data-theme",t);d.classList.toggle("dark",t!=="light");d.style.colorScheme=t==="light"?"light":"dark"}catch(e){}`
  );
}
