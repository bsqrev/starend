# CLAUDE.md — Evacor design system

You are working on an Evacor product. All Evacor apps must look and behave the same. Before writing UI, read `README.md` next to this file and the app's copy of `tokens.css` (its path is in `SOURCE.md` next to this file). When in doubt, open the handbook at https://system.evacor.io and copy the pattern exactly.

This file is vendored from https://github.com/bsqagency/evacor-design-system. Do not edit the vendored copy; change the design system and it propagates to every app.

## Always
- Import the app's `tokens.css`; style with `var(--*)` only. Default theme `data-theme="brand"`; toggle cycles brand → dark → light.
- Websites (public marketing or directory pages) use the website shell from the same folder (`suite-site.tsx`: `SiteHeader`, `SiteFooter`, `SitePage`), never a hand-built header or footer. Native apps use the vendored `native/` theme (see its README.md).
- Use the shared shell, never your own: `SuiteShell` from the vendored `src/components/suite-chrome/` (see its README.md). It draws the 300px rail (Evacor mark + uppercase wordmark, Title Case nav groups, workspace card at the bottom) and the 56px header (title, Ctrl K search, one tray: Share, Notifications, App switcher, Profile); the profile menu is Profile / Switch theme / Sign out; below 1200px the drawer rail and the compact bar. Nothing else goes in the header: an app's own actions go in the page. Never restyle the shell from app CSS.
- Build the shell and controls from the `tokens.css` recipes, never from hand-written styles: `.ev-rail`, `.ev-brand` (mark + wordmark), `.ev-nav-group` / `.ev-nav-item`, `.ev-workspace`, `.ev-header`, `.ev-search`, `.ev-tray`, `.ev-menu--end`, `.ev-apps`, `.ev-topbar`, `.ev-hero` / `.ev-kpis`, `.ev-status`, `.ev-btn`, `.ev-icon-btn`, `.ev-input`, `.ev-switch`. The README has the full table. Use real `<button>`s with `aria-expanded` / `aria-current` / `aria-checked`; the recipes style those states.
- Radius 3px (999px only for avatars, dots, pills, radio, active nav bar).
- Inter Display, weights 400 / 500.
- At most one brand-accent element per screen, only on the main commit action (`.ev-btn.ev-btn--accent`). Every other action is monochrome. Screens with no commit action have no accent. The Evacor mark in Brand theme is the one exception and does not count.
- Status = indicator colours via the glass pill (or one of the seven documented treatments).
- Cards in a row are equal height; screens fill the viewport; empty states are centred.
- The newer recipes (added after v2.0.0: shell, hero, KPI, status, accent button, brand block) only apply inside an element with the class `ev-kit`. Add `ev-kit` to the container you are building before using them.
- Motion via `--ease` / `--spring` / `--ease-in` and `--dur-1/2/3`; transform, opacity, filter only; everything that opens also closes (exit on `--ease-in`); buttons press to scale(.97); knobs, ticks and indicators move with transform; theme change is one View Transitions crossfade; honour reduced motion.
- Responsive on every device: breakpoints 720 / 1200 / 1400, tables scroll inside their panel, 44px touch targets, 16px inputs on touch, no sideways page scroll ever.

## Never
- Literal hex values, new colours, gradients outside the documented ones.
- Drop shadows.
- Indicator colours on buttons, links or surfaces.
- More than one accent element on a screen, or the accent on a link, focus ring, status, chart or surface.
- A Light / Dark / Brand text control anywhere, at any screen size.
- A monogram tile, a product-specific logo, or any brand block other than mark + wordmark. (A separate Brandsquare product that uses this system but is not an Evacor product, e.g. Masle, Wasle, Opency, Adtory, passes its OWN mark to the shell's `brand` prop and keeps its own favicon and its own sign-in; it never shows the Evacor mark or signs in through accounts.evacor.io.)
- Font weights above 500.
- A second copy of a component that looks different from the original. If a component appears twice (e.g. the workspace card in the rail and in a preview), both must be identical.
- Checkboxes or extra toolbar buttons on tables by default — only Filter + Settings, everything else in the Settings dropdown.
- Editing the vendored `tokens.css`, `src/components/suite-chrome/` or the `design-system/evacor/` folder in an app. Fix it upstream.
- A second rail, header, app switcher, profile menu or workspace card. Every app uses the shared shell.
- Restyling a design system component from app CSS (colour, border, padding, font, radius on `.ev-panel`, `.ev-card`, `.ev-btn*`, `.ev-input`, `.ev-menu*`, `.ev-table`, `.ev-hero*`, `.ev-kpi*` ...). Build pages from `SuiteHero`, `SuitePanel`, `SuiteEmpty` (`src/components/suite-chrome/suite-page.tsx`). Layout-only rules are fine.
- In an Evacor app: any favicon other than the vendored Evacor mark (`src/app/icon.svg`, `favicon.ico`, `apple-icon.png`).

## When unsure
Ask. Don't invent a new pattern.
