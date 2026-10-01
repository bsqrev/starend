# Build an Evacor screen

Paste this into an AI coding tool together with `tokens.css`.

---

You are building a screen for an **Evacor** product. Evacor is a family of business apps that must all feel identical. Follow these rules exactly.

**Stack:** HTML/CSS (or React) using `tokens.css`. Set `<html data-theme="brand">`. Support `dark` and `light` via the same tokens.

**Shell (required, never change):** build it from the `tokens.css` classes, not new styles: `.ev-rail`, `.ev-brand` (`svg.ev-mark` + `.ev-wordmark`), `.ev-nav-group` > `.ev-nav` > `a.ev-nav-item[aria-current="page"]`, `.ev-workspace`, `header.ev-header` > `.ev-header-title` + `.ev-search` + `.ev-tray` (`button.ev-tray-btn`, `button.ev-avatar.ev-avatar-btn`), menus `.ev-menu.ev-menu--end` with `button.ev-menu-item`, app switcher `.ev-apps`, hero `.ev-panel.ev-hero` with `.ev-kpis`, status `.ev-status.ev-status--<colour>`.
1. Left rail, 300px: the Evacor mark (`evacor-mark.svg`, 24px tall, colour `var(--logo)`) + the product name as an uppercase wordmark (15px / 500 / letter-spacing .14em) — never a monogram tile; nav groups with Title Case labels, collapsible with a chevron, active item = `--fill1` background + 3px `--t1` bar on the left; workspace card pinned to the bottom (38px avatar with status dot, name, role, chevron; below a rule: Settings, Theme, Sign out icon buttons 36px).
2. Header, 56px, sticky, visually joined to the rail: page title only (no breadcrumb), 240–300px search input with a "Ctrl K" key chip, then ONE icon tray (40px tall, 32px buttons, 16px icons): Share, Notifications (with dot), App switcher (3×3 waffle), Profile avatar (opens Profile / Switch theme / Sign out — the only theme control; never a Light / Dark / Brand text switch).
3. Main column fills the viewport height. The last panel stretches to the bottom.
4. Below 1200px the rail is an off-canvas drawer and the header is a 56px compact bar: menu, mark + wordmark, search icon, notifications, avatar (same profile menu). Breakpoints 720 / 1200 / 1400. No sideways page scroll on any device; tables scroll inside their panel; icon buttons get a 44px hit area on touch; inputs are 16px on touch.

**Dashboard hero card:** "Good morning, <First name>" (22px / 500) + one-line subtitle; small status chip top-right; a single grouped KPI strip (shared shaded background, one border, no dividers) with label → big number → meta + trend (up = Mint, down = Crimson); max two buttons — the most important one is `.ev-btn.ev-btn--accent`, the other is secondary.

**Visual rules:**
- Only `var(--*)` tokens. No literal hex. No drop shadows. Radius 3px (999px only for avatars, dots, pills).
- Font Inter Display, weights 400 / 500 only. Min 12px text.
- Monochrome UI. Brand accent on at most one element per screen, only the main commit action; screens without a commit action have no accent. Never on links, focus, status, charts or surfaces. Indicator colours (Mint, Sky Blue, Periwinkle, Crimson, Coral, Slate) for status/category only — never buttons or links.
- Status uses the glass pill by default: text = base colour, bg = gradient light stop 10% → base 6%, border = base 12%.
- Cards in one row share height (`align-items: stretch`). Empty states are centred.
- Tables: no checkboxes by default; toolbar shows only two icons — Filter and Settings. Views (Table / Board / Grid / Calendar), column editing, reset and export live in the Settings dropdown.
- Charts: one settings icon opens a grouped dropdown of chart types. Glass fills with indicator gradients, 3px radius.
- Motion: `--ease` / `--spring` / `--ease-in`, 160/240/380ms, transform + opacity + filter only; buttons press to scale(.97) and release on the spring; menus scale .97 from their anchor and exit on `--ease-in`; dialogs and scrims fade out; switch knobs, checkbox ticks and tab indicators travel with transform on the spring; theme change is one `document.startViewTransition` crossfade; honour prefers-reduced-motion.
- Brand theme: containers are transparent glass (`rgba(255,255,255,.02–.07)` + `var(--glass)`, 14px) over a near-black page with a top green glow. The mark is accent-coloured here; that is the one non-action accent.

Output a single screen for: **<describe the screen>**.
