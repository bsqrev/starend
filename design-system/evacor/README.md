# Evacor Design System — v2.15.0

One system for every product in the Evacor family. Every app uses the same shell, the same components and the same tokens — only the product wordmark, the nav items and the content change.

## What's in this package

| Path | What it is |
|---|---|
| `README.md` | This file. Setup, rules, tokens at a glance. |
| `PROMPT.md` | A ready-to-paste prompt for building an Evacor screen with an AI tool. |
| `VISUALS.md` | The visual language in words + an index of every screenshot. |
| `CLAUDE.md` | Standing instructions for Claude Code working in an Evacor repo (vendored into every app). |
| `CHANGELOG.md` | What changed per version; copied into each app's update PR. |
| `shell/` | The shared app shell (React), mirrored into every app at `src/components/suite-chrome/`, with the Tailwind, shadcn/ui and Sonner adapters. |
| `ui/` | The Tailwind components (Button, Input, Switch, Checkbox, Menu, Select, Popover, Dialog, Tooltip...), drawn exactly as the `.ev-*` recipes. The sync mirrors them into every app with a shell, next to it at `src/components/evacor-ui/`, once the app has the packages they import. |
| `native/` | The design system for React Native (Expo + NativeWind): theme.ts, vars.css, EvacorMark.tsx, generated from tokens.json. |
| `brand/` | The favicon (Evacor mark in the accent colour), copied into every app's `src/app/`. |
| `colors/` | The shared colour system (accent, indicators, tags), mirrored into every app at `src/components/suite-colors/`. |
| `apps.json` | The apps that receive the design system, where their `tokens.css` and shell live. |
| `scripts/` | `check`, `build`, `release`, `sync-apps`, `app-lint`, `migrate-to-ui`: TypeScript, run directly by Node 24. |
| `tokens.css` | All CSS variables for Brand / Dark / Light + component recipes (`.ev-*`). |
| `tokens.json` | The same values for JS, native or Figma token plugins. |
| `screenshots/` | Every section of the handbook, in all three themes. Recapture with `node scripts/screenshots.ts` while `pnpm dev` runs. |
| `reference/` | The interactive handbook source. Live at https://system.evacor.io, or `pnpm dev` locally. It loads `tokens.css` and renders the `.ev-*` recipes, so it cannot drift from what apps receive. `Token Reference.dc.html` parses `tokens.css` live. |
| `reference/assets/evacor-mark.svg` | The Evacor mark, `fill: currentColor`. The one logo every product uses. |
| `reference/assets/evacor-logo.svg` | The same mark in its three colour modes, for brand work. |

## How updates reach the apps

This repo is the only place the design system is edited. Each app carries a vendored copy of `tokens.css` (at the path its layout already imports) and a read-only `design-system/evacor/` folder with this handbook, and never edits them.

1. Change the system here (with Claude Code: it follows `CLAUDE.md`).
2. Note it in `CHANGELOG.md`, run `pnpm check`, commit.
3. `pnpm release -- patch|minor|major`, then `git push origin main v<version>` (the release tag is lightweight, so `--follow-tags` would not push it).
4. The **Sync apps** workflow opens one pull request per app listed in `apps.json`, titled "Design system vX.Y.Z", with the changelog in the body. Each PR gets a Vercel preview.
5. Review the preview, merge. Merging is the production deploy for that app. Nothing changes in any app until its PR is merged, and each app can be rolled back on its own.

Locally, `pnpm sync` does the same as the workflow (needs `gh auth login` as bsqagency); `pnpm sync:dry` shows what would change without pushing. `node scripts/sync-apps.ts --local <app checkout> --only <name>` writes the design system into a checkout already on disk and nothing else (no clone, no commit, no PR), to try a release in an app before shipping it.

The sync also mirrors `ui/` into each app with a shell, at `evacor-ui/` next to the shell folder (`src/components/evacor-ui/`; never the app's own shadcn `components/ui`; `ui` in apps.json overrides the folder). The copy's relative imports lose their `.ts` / `.tsx` extensions (`./cn.ts` becomes `./cn`): this repo runs TypeScript directly with `allowImportingTsExtensions`, which an app's Next.js tsconfig does not have (TS5097), while every bundler resolves the extensionless form; an import that crosses into another mirrored folder (`../ui/button.tsx` from the shell) is re-pointed at that folder's place in the app. An app that lacks a package `ui/` imports (`@base-ui/react`, `class-variance-authority`, `clsx`, `tailwind-merge`) does not get `ui/` at all, because an unused file that cannot resolve its imports still fails its typecheck and `next build`; the sync says so in its output and in the app's PR, and lists what else the app lacks to draw the components (Tailwind CSS v4, Sonner, the `tailwind.css` adapter import). It never installs anything. The sync runs on Node built-ins only (no package runs next to its token); a unit test holds it to that.

Tooling: Node 24 (`.nvmrc`) and pnpm (pinned in `package.json`; `corepack enable`). `pnpm install` once, which also sets up the pre-commit hook (lint, format, and `pnpm check` when its files change). `pnpm check`, `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm test:e2e` are what CI runs.

The handbook itself is deployed from `main` to https://system.evacor.io on every push.

## The shared shell

`shell/` is the app shell every Evacor app uses: rail, header, tray, app switcher, profile menu and workspace card, as React components drawn from the handbook's recipes. The sync mirrors it into every app at `src/components/suite-chrome/`, so a change here changes the shell in all apps at once. Integration contract: `shell/README.md`. Apps never edit their copy and never build their own shell.

## Tailwind, shadcn/ui and Sonner

Apps on the standard stack must import the three adapters that ship in `shell/` (so in `src/components/suite-chrome/`), in their Tailwind stylesheet after Tailwind and the tokens: `tailwind.css` maps the tokens to Tailwind utilities and clamps radius to 3px, weights to 400/500 and shadows to none; `shadcn.css` points shadcn/ui's variables at the tokens (primary is the monochrome button, never the accent); `sonner.css` draws Sonner's toasts like `.ev-toast`. Import order and details: `shell/README.md`, section 9. The system's rules and app-lint still apply to app code, including shadcn's generated components.

## Rich text: BlockNote and Tiptap

Two more optional adapters ship in `shell/`, imported the same way as the three above, after tokens: `blocknote.css` points BlockNote's own theme variables (`--bn-colors-*`, `--bn-border-radius`, `--bn-font-family`) at the tokens, so the editor, side menu and slash menu draw the system in all three themes for free (pass `<BlockNoteView theme="light" />` so BlockNote's own dark-variable set doesn't override this file); `tiptap.css` is a hand-written skin for Tiptap's headless output (`.tiptap`), since Tiptap ships no theme of its own. Neither app draws its own toolbar chrome from these files — a Tiptap bubble/floating menu or a BlockNote custom UI is still built from `ui/` (`Button`, `IconButton`, `Menu`), never restyled ad hoc. Content-level colour (a highlight-colour picker, code-block language colours) is the document's own formatting and is left alone, the same way a font-colour picker in a word processor isn't a design-system concern.

## Code editor: Monaco

`shell/monaco-theme.ts` is generated from `tokens.json` (`node scripts/build-monaco.ts`; `pnpm check:fix` keeps it current, `pnpm check` fails when it drifts), because Monaco reads a plain JS theme object, not CSS custom properties — it carries resolved hex per theme instead of `var(--*)`, the one exception to how every other adapter works. It exports `evacorMonacoThemes` (three themes: `evacor-brand`, `evacor-dark`, `evacor-light`), `defineEvacorMonacoThemes(monaco)` to register them once, and `evacorMonacoTheme` to map Evacor's theme name to the one to pass as `<Editor theme={...} />`. Syntax colour reuses the six indicator hues (strings mint, numbers coral, keywords/tags periwinkle, types/attributes sky, errors crimson) rather than inventing a new palette; that is content colour, so it does not vary per app. Re-apply the theme on Evacor's own theme toggle — Monaco does not follow the tokens' View Transitions crossfade on its own.

## Forms: React Hook Form and Zod

`ui/form.tsx` wires React Hook Form to the system: `Form` is its own `FormProvider`; `FormField` wraps its `Controller`; `FormItem`, `FormLabel`, `FormControl`, `FormDescription` and `FormMessage` wire ids and `aria-describedby`/`aria-invalid` onto whatever single field you put in `FormControl` (`Input`, `Textarea`, `Select`, `Checkbox`, `Choice`...). Validation itself is Zod, through `@hookform/resolvers/zod` and `useForm({ resolver: zodResolver(schema) })` — outside this file's concern. `FormLabel` and `FormDescription` stay ink/neutral; only `FormMessage` takes a colour, `--ind-crimson-b`, the same "destructive text, monochrome control" split `shadcn.css` already documents for `--destructive` — an invalid field's border or background never turns an indicator colour. `Textarea` (`ui/textarea.tsx`) is the same frame as `Input`, block-level with vertical resize. Radio and its group already live in `ui/checkbox.tsx` (`Radio`, `RadioGroup`, `Choice`), not a separate file.

Because `ui/form.tsx` imports `react-hook-form`, and `ui/` is copied to an app only when it has every package the folder imports (see below), **every app now needs `react-hook-form` to keep receiving `ui/` updates**, whether or not it uses forms yet. An app that lacks it gets told so in its sync PR, the same as any other missing `ui/` package; nothing is installed for it.

Floating surfaces stack in one order, set in `ui/popup.ts` (`layer`): a dialog and its scrim at z-60, a menu, select or popover at z-70 (so a dropdown opened from inside a dialog is above it, with no CSS patch in the app), a tooltip at z-80. `Popover` (`ui/popover.tsx`) is the panel for content that is not a list of rows (a calendar, a searchable list, a filter form); `Menu` stays for rows and now has `MenuSeparator`. `Input`, `Textarea`, `Button` and `IconButton` take `ref` as a prop (React 19) and attach it to the `<input>`, `<textarea>` or `<button>`.

## Moving an app onto `ui/`

Two tools, both run from this repo against an app checkout:

- `node scripts/app-lint.ts <app dir> [<name>] --report` (read-only, `--json` for JSON): how often the app names each `.ev-*` recipe and which `ui/` component covers it, its Tailwind and React versions, whether its stylesheet imports the `tailwind.css` adapter, which `ui/` packages it lacks, and what the codemod would do.
- `node scripts/migrate-to-ui.ts <app dir> [--app <name>]` rewrites markup that uses the recipes into the components. It parses with TypeScript and only rewrites what it fully understands: `<button className="ev-btn ev-btn--accent ev-btn--sm">` becomes `<Button variant="accent" size="sm">`, icon buttons become `<IconButton>`, a link or another component styled as a button gets `className={buttonVariants(...)}`, an `ev-input` frame (`<label>`, `<span>` or `<div>`, the shape the shell README prescribes for sign-in pages) holding an optional icon and one `<input />` becomes `<Input icon={...} />`, and around a `<textarea />` becomes `<Textarea />`; the class on the field itself (`<input className="ev-input w-40">`, `<textarea className="ev-input">`) does too, with the other classes on the frame. A `ref` on the field moves across when the app is on React 19 and its vendored `ui/` forwards `ref` (2.15+), `ev-kbd` becomes `<Kbd>`, the tooltip chip gets `tooltipClasses`. The app's own classes stay (merged with `cn`, so they still win); a `<button>` without a `type` gets `type="submit"`, the default it had; `ev-press` next to a button goes (the button presses the same way). What it cannot convert is listed as manual, with the file, line and the reason: dynamic classNames, spreads after className, a field inside a `<label>` (Input draws its own `<label>` and labels cannot nest: make the outer element a `<div>` first), a `style` on a bare field (it would land on the `<input>`, not its frame), a native `<select>` (move it to `Select` by hand: `items`, and `onValueChange` receives the value, not the event) and the recipes that need new structure (switch, checkbox, radio, select, menu, dialog). Rules in the app's CSS that target `.ev-input` no longer match the new frame; check them. `app-lint` and the codemod skip the vendored `suite-chrome/`, `suite-colors/`, `evacor-ui/` and `design-system/` folders wherever they sit, including for a site entry in apps.json that has no `shell` key. The default is a dry run; `--write` applies, and refuses while the app lacks `ui/`, its packages or the adapter import (`--force` overrides). Run the app's formatter, typecheck and a visual check afterwards.

## Adopting the newer components (`ev-kit`)

Every component class added after v2.0.0 (the shell recipes `.ev-rail`, `.ev-header`, `.ev-tray`, `.ev-apps`, `.ev-hero`, `.ev-kpi`, `.ev-status`, `.ev-btn--accent`, `.ev-brand` and the rest) only applies inside an element with the class `ev-kit`. Apps already use some of these names for their own markup, so the recipes are opt-in: add `ev-kit` to the container you are converting (or to `<html>` once the whole app uses the recipes). Tokens and the v2.0.0 components apply everywhere, as before. `pnpm check` enforces this for every new class.

## Setup

```html
<html data-theme="brand">   <!-- "brand" | "dark" | "light" -->
<head>
  <link rel="stylesheet" href="tokens.css">
</head>
```

Font: `'Inter Display', 'Inter', sans-serif`. Weights **400 and 500 only**.

Theme toggle cycles **Brand → Dark → Light**. The only theme control is the **Switch theme** row in the profile menu (and the same icon button on the workspace card and on sign-in pages). Never a Light / Dark / Brand text control, on any screen size. The choice is remembered per product (`<app id>-theme`).

## Themes

- **Brand** — Dark tokens, near-black page (`#0A0C0B`) with a soft deep-green glow at the top. Every container is transparent glass (`rgba(255,255,255,.02–.07)` + `backdrop-filter: var(--glass)`, 14px) so the glow shows through. Borders stay 1px silver.
- **Dark** — Solid near-black surfaces, silver rim borders.
- **Light** — Warm grey page (`#F7F8F7`), white cards, single 1px borders (`#ECEEED`).

## Core rules

- Use `var(--token)`. Never a literal hex in product code.
- Radius: **3px** on every square shape. `999px` only for avatars, dots, pills, radio and the active nav bar.
- **No box in a box.** One frame per region: a panel or card inside a dialog, or a panel inside a panel, is not drawn again (tokens.css flattens it). Don't hand-build a bordered or filled band inside a dialog or panel; separate with a rule (`--bd-rule`) or spacing. Tables sit straight on their panel: no header fill, no row fills, no filled sticky column.
- **Focus.** Text fields show focus with their 1px border turning `--t1`; everything else uses the single 2px outline from tokens.css. No extra rings, glows or 2px borders (app-lint `focus-ring`).
- **Floating surfaces are opaque.** Anything that floats over the page (dialog, menu, dropdown, popover, date picker, drawer, sheet, toast) uses `--raised`, never `--surface`: in Brand, `--surface` is glass (2.5% white) for panels that sit ON the page, so a popup painted with it shows the page through. `.ev-dialog`, `.ev-menu`, `.ev-toast`, `.ev-drawer` already do; app-lint flags the rest (`overlay-surface`).
- **No drop shadows.** Depth comes from borders and surface fills.
- **Brand accent** `--accent` (`#7AE7CF`): at most one accent element per screen, and only on the main commit action (`.ev-btn.ev-btn--accent`). Never on links, focus rings, status, charts, surfaces or a second button. Screens without a commit action (settings that autosave, dialogs) have no accent. The Evacor mark in Brand theme is the one documented exception and does not count.
- **The logo** is the shared Evacor mark (`reference/assets/evacor-mark.svg`, 24px tall, colour `--logo`: dark on Light, light on Dark, accent on Brand) followed by the product wordmark: the product name in uppercase, 15px / 500 / .14em. Never a monogram tile, never a product-specific mark.
- **Indicator colours** are for status and category only — never surfaces, never actions. Actions are monochrome (`--btn-bg` / `--btn-fg`) or the accent.
- Motion: animate `transform`, `opacity` and `filter` only (colour crossfades for hover, press and theme). `--ease: cubic-bezier(.22,1,.36,1)`, `--spring: cubic-bezier(.34,1.3,.64,1)`, `--ease-in` for exits, durations 160 / 240 / 380ms. Buttons press to `scale(.97)` on `--ease` and release on `--spring`. Everything that opens also closes: menus exit on `--dur-1`, dialogs and scrims on `--dur-2`. Knobs, ticks and indicators travel with `transform`, never with `width`, `padding` or `justify-content`. Theme changes are one full-page crossfade (`document.startViewTransition`). Respect `prefers-reduced-motion`.
- Scrollbars: 5px, thumb only, `--bd-active`.
- Navigation labels are Title Case.

## Indicator colours

| Name | Light stop (-a) | Base (-b) |
|---|---|---|
| Mint | `#9AE0BD` | `#60CD96` |
| Sky Blue | `#8CCDED` | `#4AB0E3` |
| Periwinkle | `#9696E3` | `#5A5AD3` |
| Crimson | `#D94A4F` | `#B9272C` |
| Coral | `#F4B985` | `#EE913F` |
| Slate (neutral) | `#B7BCC2` | `#8A9099` |

Seven status treatments, all built from these two stops: Glass pill (default), Outline, Dot in pill, Dot + label, Left bar, Tint, Dot only.

## Status → colour
| Status | Token |
|---|---|
| Open, Live | `--ind-sky` |
| Approved | `--ind-mint` |
| Paid | `--ind-periwinkle` |
| Review | `--ind-coral` |
| Overdue | `--ind-crimson` |
| Pending, Draft | `--ind-slate` |

Glass pill (`.ev-status.ev-status--<colour>`): text `-b`, background `linear-gradient(180deg, -a @10%, -b @6%)`, border `-b @12%`, 11px / 500, padding 3×8, fully round.


## App shell (same in every app)

- **Rail** 300px: brand block (the Evacor mark, 24px, `--logo` + the product wordmark, uppercase 15px / 500 / .14em) → grouped nav (Title Case labels, 3px active bar) → workspace card at the bottom (avatar, name, role, Settings / Theme / Sign out).
- **Header** 56px, sticky, joined to the rail: page title (no breadcrumb) → search with Ctrl K → one icon tray: Share, Notifications, App switcher (waffle), Profile avatar.
- **Profile menu** opens from the avatar: Profile, Switch theme, Sign out. This is the only place the theme is switched from the header; there is no Light / Dark / Brand control in any header, including the compact one.
- **Main column**: hero card (greeting "Good morning, <Name>" + grouped KPI strip + max 2 actions; the primary is the screen's one accent) → content panels.
- **Below 1200px** the rail becomes an off-canvas drawer (opens on `--spring`, closes on `--ease-in`, scrim fades, page scroll locks) and the header becomes a 56px compact bar: menu, mark + wordmark, search icon (expands into the bar), notifications, avatar with the same profile menu. Nothing else is added or removed.

## Shell recipes (copy the markup, never restyle it)

Every piece of the shell is a class in `tokens.css`. The handbook renders these exact classes in the live shell, the product-family preview and the header preview, so what you see there is what an app gets. Only the wordmark text, the nav items and the content change.

| Part | Classes |
|---|---|
| Rail | `.ev-rail` (add `.ev-drawer` + `data-open` below 1200px), `.ev-rail-scroll` |
| Brand block | `.ev-brand` > `svg.ev-mark` (`reference/assets/evacor-mark.svg`) + `.ev-wordmark` |
| Navigation | `.ev-card.ev-nav-group` > `.ev-nav-label` + `.ev-nav` > `a.ev-nav-item[aria-current="page"]` (+ `.ev-nav-count`). Optional sliding highlight: `.ev-nav[data-slide]` + `.ev-nav-indicator` |
| Workspace card | `.ev-card.ev-workspace` > `.ev-workspace-row`, `.ev-presence` > `.ev-avatar.ev-avatar--lg`, `.ev-workspace-actions` > `button.ev-icon-btn.ev-icon-btn--sm` |
| Header | `header.ev-header` > `.ev-header-title` + `.ev-search` > `.ev-search-box` (input + `.ev-kbd`) + `.ev-tray` |
| Icon tray | `.ev-tray` > `button.ev-tray-btn` (Share, Notifications + `.ev-tray-dot`, App switcher) + `button.ev-avatar.ev-avatar-btn` |
| Menus | `.ev-menu` (dropdown), `.ev-menu--end` (profile, apps), `.ev-menu--up` (workspace), `.ev-menu-head`, `.ev-menu-label`, `button.ev-menu-item` |
| App switcher | `.ev-menu.ev-menu--end.ev-apps` > `.ev-app-grid` > `button.ev-app[aria-current]` > `.ev-app-tile` (mark) + `.ev-app-name` |
| Compact bar | `.ev-topbar` > `button.ev-topbar-btn` (menu), `.ev-brand`, search button, avatar with the same profile menu |
| Hero | `.ev-panel.ev-hero` > `.ev-hero-head` (`.ev-hero-title`, `.ev-hero-sub`, `.ev-chip`) + `.ev-kpis` > `a.ev-kpi` (`.ev-kpi-label`, `.ev-kpi-value`, `.ev-kpi-meta`, `.ev-kpi-trend--good/--bad`) + `.ev-hero-actions` |
| Status | `.ev-status.ev-status--sky` (`--mint`, `--periwinkle`, `--crimson`, `--coral`; slate by default) |
| Sign-in page | `shell/suite-auth.tsx`: `AuthFrame` (`.ev-kit.ev-signin` > `.ev-signin-top` with `.ev-brand` + theme icon button, `.ev-signin-main`) > `AuthCard` (`.ev-panel.ev-signin-card`, `.ev-signin-title`, `.ev-signin-sub`, `.ev-signin-body`, `.ev-signin-after`), `.ev-signin-row`, `.ev-signin-link`, `AuthDivider`, `AuthProviderButton` + `GoogleIcon` (Google's own colours, the one documented third-party exception). See `shell/README.md`. |
| Controls | `.ev-btn` (`--accent`, `--secondary`, `--ghost`, `--sm`), `.ev-icon-btn`, `.ev-input`, `.ev-select`, `button.ev-switch[role=switch][aria-checked]`, `.ev-choice` > `.ev-check` / `.ev-radio`, `.ev-row[aria-selected]`, `.ev-skeleton` |

Use real `<button type="button">` elements for every control, set `aria-expanded` on anything that opens a menu, and `aria-current` / `aria-selected` / `aria-checked` for state: the recipes style those attributes, so state and accessibility are the same thing.

## Layout
Rail 300px · header 56px · panel gap 16px · grid gap 12px · panel padding 20–28px · touch target 44px.
Breakpoints: phone 720, tablet 1200, laptop 1400. Below tablet the rail becomes an off-canvas drawer and the header the compact bar. On phones: panel padding 18/16, hero KPIs 2×2, tab rows scroll sideways, tables scroll inside their panel (never the page), inputs are 16px, every icon button has a 44px hit area, the Ctrl K chip is hidden.

## Layout rule: equal-height rows

Cards that sit side by side in one row always share the row's height.

- Row containers use `display:grid` (or flex) with `align-items:stretch` — never `start`.
- Each card is `display:flex; flex-direction:column; height:100%`.
- Short content stays at the top; empty space falls to the bottom of the card. Pin footers/actions with `margin-top:auto`.
- Empty states fill the card: centre the empty message vertically when the card is taller than its content.


## Layout rule: full-height screens

Every screen fills the viewport — no dead space below the content.

- The main column is `display:flex; flex-direction:column; min-height:calc(100dvh - 56px)`.
- The last content panel (table, board, list, empty state) takes the rest: `flex:1; min-height:0`.
- Inside that panel, the body (rows, kanban columns, empty state) is also `flex:1` so it stretches to the bottom.
- Empty states are centred vertically inside the stretched panel.
- Long content scrolls inside the panel body; the page itself never ends mid-screen.
