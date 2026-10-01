# Changelog

Every entry here is copied into the pull request that the sync opens in each app, so write it for the person reviewing that PR: what changed, and what they should look at in the preview.

## Unreleased

- **The hero KPI strip is an outlined box again, with room around the text.** `.ev-kpis` (the hero's KPIs and `SuiteKpis`) draws a 1px `--bd-rule` outline with the 3px radius and no fill, instead of a single rule above it, and `.ev-kpi` has 12px padding on every side. Before, the hover fill started at the text's left edge so the first number looked cut off. The box's left edge still lines up with the hero title and the KPI text sits inside it. In the preview, check the hero on a dashboard and hover each KPI: the fill stays inside the box.

## 2.15.0 — 2026-10-01

Fixes the design system gaps the Wave 3 pilot (evalog, PR 116) found. Nothing changes in an app's look; apps get new components and a fix.

- **A dropdown opened from inside a dialog now opens above it.** `Menu` and `Select` stacked at z-50 and `Dialog` at z-60, so a status menu or a select in a dialog opened behind it. The layers are named in `ui/popup.ts` (`layer`): dialog z-60, menu, select and popover z-70, tooltip z-80 (it was z-70; it stays above the dropdown it labels). An app that lifted `div:has(> [role=menu])` and `div:has(> [role=listbox])` to z-70 in its own CSS (evalog's `design-system.css`) can delete those four lines. In the preview, open a menu and a select from a dialog and check they sit on top and can be picked.
- **`Popover` in `ui/popover.tsx`.** A panel of other controls (a calendar, a searchable list, a filter form) on Base UI, with the frame and motion of `Menu` and `Select`: `Popover`, `PopoverTrigger`, `PopoverClose`, `PopoverContent` (`side`, `align`, `sideOffset`, `alignOffset`, `anchor`, `positionMethod`, `container`, `collisionAvoidance`, `glass`, `padding` menu | none | form, `width` content | trigger), `PopoverTitle`, `PopoverDescription`, and `popoverVariants`. It stacks above a dialog. An app with its own `components/ui/popover.tsx` built on the same pieces (evalog) can delete it and import this; pass `modal` to `<Popover>` where it opens from a table cell. No Combobox yet: it is not small, and a Popover with a field covers the searchable lists the pilot needed.
- **`MenuSeparator`**: a 1px `--bd-rule` rule between groups of rows in a `Menu` (`role="separator"`).
- **`Input`, `Textarea`, `Button` and `IconButton` take `ref`** (React 19: a plain prop). On `Input` and `Textarea` it is the `<input>` or `<textarea>` inside the frame, not the frame. An app that wrapped `Input` only to reach its field can drop the wrapper.
- **The codemod converts the field shapes the shell README prescribes.** `scripts/migrate-to-ui.ts` now rewrites a `<label>`, `<span>` or `<div className="ev-input">` around an optional icon and one `<input />` to `<Input>`, the same around a `<textarea />` to `<Textarea>`, and `<input className="ev-input ...">` or `<textarea className="ev-input">` to `Input` / `Textarea` (other classes go on the frame); a `ref` on the field moves across on React 19 once the app has this release's `ui/`. It reports, each with its reason: a native `<select>` (move it to `Select` by hand), a field inside a `<label>` (`Input` draws its own `<label>`, and labels cannot nest), a `style` or spread on a bare field, a non-text input type. Run it in the app after the sync; check any app CSS that targets `.ev-input`.
- **app-lint and the codemod skip vendored folders by name.** `suite-chrome/`, `suite-colors/`, `evacor-ui/` and `design-system/` are skipped wherever they sit, not only at the paths apps.json lists: the marketing site (`kind: site`, no `shell` key) had its `suite-chrome/` scanned as app code, 89 false findings, vendored recipes counted in `--report` and the codemod offering to rewrite `suite-auth.tsx`.
- Tooling only, in the design system repo: `shell/monaco-theme.ts` is generated as Prettier leaves it, so `pnpm check` no longer fails on main; `ui/form.tsx` is formatted and the pre-commit hook now formats `ui/` and `visual/`, so `pnpm format:check` passes.

## 2.14.5 — 2026-09-28

- **Hero KPI hover fill, actually fixed this time.** v2.14.4's fix (`margin-left: -12px; padding-left: 12px`) only shifted each `.ev-kpi`'s own box left — it never stopped one tile's hover fill from reaching all the way to the *next* tile's text, since the grid had no gap between columns and the fill filled the whole track right up to the neighbour's flush-left (`padding-left: 0`) content. `.ev-kpis` now has `column-gap: 20px` (and `row-gap: 4px` for the narrow two-per-row layout), and `.ev-kpi` is back to plain `padding: 16px 12px 4px 0` with no margin hack — the real gap between grid tracks is what keeps a hover fill off the next tile's label, and the first tile's text still lines up with the hero title since padding-left stays 0. In the preview, hover each hero KPI (handbook: Tokens/Components/Screens/Indicators) at desktop and at a phone width and check the fill never reaches the neighbouring tile's text.

## 2.14.4 — 2026-09-28

- **Hero KPI hover fill no longer touches the text.** `.ev-kpi` had `padding: 16px 18px 4px 0` — no left gutter, so the hover background sat flush against the label and value with zero breathing room. It's now `margin-left: -12px; padding-left: 12px`, giving the hover fill 12px of space on the left (matching the right's 18px) without moving the text off the hero's left edge. In the preview, hover a hero KPI (e.g. the handbook's Tokens/Components/Screens/Indicators row) and check the text sits inside the fill, not on its border.
- **Form primitives: React Hook Form, wired to the system.** `ui/form.tsx` — `Form` (`FormProvider`), `FormField` (wraps `Controller`), `FormItem`, `FormLabel`, `FormControl`, `FormDescription`, `FormMessage` — wires ids and `aria-describedby`/`aria-invalid` onto any single field (`Input`, `Textarea`, `Select`, `Checkbox`, `Choice`). Validation is Zod through `@hookform/resolvers/zod`, outside this file. Only `FormMessage` takes colour (`--ind-crimson-b`, destructive text, same split as shadcn.css's `--destructive`); a field's border/background never does. New `ui/textarea.tsx`, same frame as `Input`. Radio was already in `ui/checkbox.tsx` (`Radio`, `RadioGroup`) — no new file for it. **Consequence:** `ui/form.tsx` imports `react-hook-form`, and `ui/` is only copied to an app that has every package the folder imports, so every app now needs `react-hook-form` (added to this repo's own `package.json`) to keep receiving `ui/` updates — its sync PR says so if it doesn't have it yet, same as any other missing `ui/` package. README: "Forms: React Hook Form and Zod".
- **Monaco theme, generated from tokens.json.** `shell/monaco-theme.ts` (`node scripts/build-monaco.ts`; `pnpm check:fix` regenerates, `pnpm check` fails when stale) exports `evacorMonacoThemes` (`evacor-brand`, `evacor-dark`, `evacor-light`), `defineEvacorMonacoThemes(monaco)` and `evacorMonacoTheme`. Monaco can't read CSS custom properties, so this file carries resolved hex per theme rather than `var(--*)` — the one adapter that works this way. Syntax colour reuses the six indicator hues (strings mint, numbers coral, keywords/tags periwinkle, types/attributes sky, errors crimson) instead of a new palette. `scripts/lib.ts` gained `parseColor`/`solidColor`/`hex2`, factored out of `build-native.ts` so both generators share one hex resolver. README: "Code editor: Monaco". Repo only until the sync carries `shell/`'s new file into apps that import it.
- **Rich text on the system: BlockNote and Tiptap adapters.** Two new files in `shell/`: `blocknote.css` maps BlockNote's own theme variables to the tokens (editor surface, side menu, formatting toolbar, slash menu), so `<BlockNoteView theme="light" />` draws the system in all three themes; `tiptap.css` is a full skin for Tiptap's headless output (`.tiptap`) — typography, placeholder, headings capped at weight 500, links without an indicator colour, blockquote, code, task lists, tables — since Tiptap ships no theme of its own. Neither touches content-level colour (highlight picker, code-block language colours) or draws toolbar chrome; a toolbar is still built from `ui/`. Repo only until the sync carries `shell/`'s new files into apps that import them. README: "Rich text: BlockNote and Tiptap".
- `tokens.css`'s element defaults (`html, body`, `*`, `a`, `a:hover`, `::selection`, `input::placeholder`) now sit in `@layer base`, so they no longer beat Tailwind utilities when an app imports `tokens.css` unlayered (it made rail nav labels and button-styled links draw in `--t1`). Found moving evalog.
- `.ev-shell-icon` is back in `suite-chrome.css`: apps use it on their own markup.
- **Evavet is in the app switcher.** Evavet (evavet.app, the hiring and candidate vetting app) joined the Evacor Suite, so `SUITE_APPS` now lists it last, after Evadoc: name "Evavet", tooltip "Evavet • Brandsquare Hiring Platform", monogram "EH" ("EV" is Evacor's). Its tile opens `/launch?app=evavet` on the console, which accounts.evacor.io already serves; inside Evavet the tile leads to the app's own home. In the preview, open the app switcher: there is one more tile, Evavet, at the end.
- `Button variant="accent"` darkens on hover as a link too (`buttonVariants` on an `<a>`): the hover was `enabled:`-only and a link is never `:enabled`. `SiteHeader`'s own workaround for its accent CTA is gone.
- **The shell on Tailwind, drawn the same.** `SuiteShell`, `SuiteRail`, `SuiteTopBar`, `SuiteSearch`, `SuiteWorkspaceSwitcher`, `SuiteProfileMenu`, `SuiteThemeButton`, the app switcher, the website shell (`SiteHeader`, `SiteFooter`, `SitePage`) and the sign-in frame (`AuthFrame`, `AuthCard`, `AuthDivider`, `AuthProviderButton`, `SuiteThemeToggle`) keep every export, prop and default, and draw exactly as before at 375, 768, 1024, 1200 and 1440px in Brand, Dark and Light, at rest, hovered, focused and with every menu and the drawer open. They are now built from Tailwind utilities and the `ui/` components (Menu, Button, IconButton, Kbd, Avatar, Nav, Card, Panel), so an app needs Tailwind v4 with the adapters (shell README, sections 1 and 9) and the `ui/` folder and packages the sync carries. `suite-chrome.css` no longer styles the shell: it keeps the classes apps put on their own markup (the sign-in form's `.ev-signin-body` / `-row` / `-link` / `-block`, the `.ev-shell-*` helpers) and the theme-change rule; `<main>` keeps `ev-shell-main` / `ev-site-main` as hooks for layout rules. What behaves better: the tray's menus, the workspace menu and the website's phone menu are Base UI menus (arrow keys walk the rows, Escape and a pick give focus back to the button; the website menu did not before), and the drawer now really moves focus into itself when it opens (it tried to, too early, and focus stayed on the menu button). In the preview, open every tray menu, the workspace menu, the drawer on a phone, the search with results, and a sign-in page, in Brand, Dark and Light.
- **A search result that is highlighted reads in ink.** The header search's highlighted result had the fill and weight of a chosen row but kept the body text colour: a shell helper for menu links (`a.ev-menu-item`) outranked the recipe's selected state. It now draws as the recipe says (`--t1`), like the chosen row in every other menu. A small darkening of one row's text while searching.

- The sync stops an app that cannot take the ui/ components (the shell's page blocks are now built from them) before writing anything, and names the packages to install; app-lint's report counts the new components as covering their recipes.
- **The Tailwind components reach the apps.** The sync now copies `ui/` into every app with a shell, at `src/components/evacor-ui/` (next to `suite-chrome/`; the app's own `components/ui` is untouched), with its imports made extensionless so a Next.js tsconfig compiles it. Nothing imports it yet, so no screen changes. An app that lacks a package the components import (`@base-ui/react`, `class-variance-authority`, `clsx`, `tailwind-merge`) does not get the folder: its PR says which packages to add. In the preview: nothing to look at; check the PR's typecheck passes.
- Tooling: `scripts/migrate-to-ui.ts`, a codemod that moves `.ev-*` markup onto the components (dry run by default, conservative, lists what a person must move), and `app-lint --report`, a read-only readiness report per app. `sync-apps --local <checkout> --only <name>` writes a release into a local checkout without cloning or opening a PR. Nothing changes in the apps.
- `Button variant="accent"` reads the accent tokens directly. It painted `--accent-grad` (defined only in colors/suite-colors.css) over the theme colour `accent`, which shadcn.css remaps to its hover fill, so an app with shadcn.css and without suite-colors.css would have drawn the commit button grey. Repo only.
- **Page blocks and colour tags on Tailwind, drawn the same.** `SuiteHero`, `SuiteKpis`, `SuitePanel` and `SuiteEmpty` (`suite-page.tsx`) and `IndicatorTag`, `IndicatorDot` and `IndicatorPicker` (`suite-colors/indicator-ui.tsx`) keep their names and props, so app code does not change, and draw exactly as before; they are now built from Tailwind utilities (the page blocks from the new `ui/` components). An app therefore needs Tailwind v4 with the adapters (shell README, section 9) and the `ui/` folder the sync carries. The page-block rules (`.ev-sp-*`) and the picker rules (`.ev-indicator-*`) are gone, except `.ev-sp-title` and `.ev-sp-empty-icon`, which some apps put on their own markup; `SuitePanel` still carries `ev-sp-panel` / `ev-sp-panel--flush` / `ev-sp-panel--fill` as hooks for apps' layout CSS. `.ev-tag`, `.ev-dot` and `.ev-stripe` stay for hand-written markup, and `stripeClasses` is the Tailwind stripe. In the preview, check a dashboard hero with its KPIs, a panel with a table, an empty state, status tags and a colour picker, in Brand, Dark and Light.
- **The nesting rules see the new panel.** A `.ev-card` in a Brand panel drops its fill, and a `.ev-panel` in a panel draws no second frame; both rules in `tokens.css` now also match the Tailwind `Panel` (`[data-slot='panel']`), so old markup inside a new panel looks as it did. Nothing moves.
- **Tailwind components, step 4: surfaces, page blocks and small pieces.** `Panel` and `Card` (with `interactive`, and the no-box-in-a-box rule), `Row`, `Table`, `Hero` and `Kpis`, `Empty`, `Status`, `Pill`, `Chip`, `Badge`, `Avatar` / `Presence` / `AvatarButton`, `Skeleton`, `Nav` / `NavItem` / `NavGroup` / `NavLabel` / `NavCount`, and `Toaster` / `toast` on Sonner (bottom centre). They draw exactly as `.ev-panel`, `.ev-card`, `.ev-row`, `.ev-table`, `.ev-hero*`, `.ev-kpi*`, `.ev-status`, `.ev-pill`, `.ev-chip`, `.ev-badge`, `.ev-avatar*`, `.ev-presence`, `.ev-skeleton` and `.ev-nav*`, in every theme, at rest and hovered (a new `blocks` scene and hover shots prove the states the baseline did not show). Sonner keeps its own layout, so a toast has the `.ev-toast` look but not its exact place and width; `e2e/ui.spec.ts` checks it shows. Repo only until the sync carries `ui/`.
- **Menu rows read from the left.** `.ev-menu-item` is a `<button>`, and a button centres its text, so a row whose label filled the width (a select's options) was centred. Rows are now left-aligned, like every other menu. In the preview, check dropdown lists.
- **Tailwind components, step 3: overlays.** `Menu` (items, radio and checkbox items, group labels), `Select`, `Dialog` (title, description, actions, as the handbook draws them) and `Tooltip`, on Base UI. They draw exactly as `.ev-menu`, `.ev-select`, `.ev-dialog` on `.ev-scrim` and `.ev-tooltip`, and open where the recipes did: a menu or list 5px under its trigger and as wide as it, a dialog centred. They also flip above the trigger when there is no room below, close on Escape, give focus back and keep it inside a dialog. A `glass` option draws the Brand page-overlay glass for popups opened from page content. Repo only for now.
- **Tailwind components, step 2: form controls.** `Input` (with an optional icon; the frame is a `<label>`), `Switch`, `Checkbox`, `Radio` / `RadioGroup` and `Choice` (the labelled row) on Base UI, and `Kbd`. They draw exactly as `.ev-input`, `.ev-switch`, `.ev-check`, `.ev-radio`, `.ev-choice` and `.ev-kbd`, at rest and focused, in every theme. `e2e/ui.spec.ts` checks they behave: label clicks toggle, radios are exclusive, the switch works from the keyboard. Repo only for now.
- **Tailwind components, step 1: `Button` and `IconButton`** in the new `ui/` folder (`ui/button.tsx`, and `ui/cn.ts`, shadcn's class helper taught the system's theme names). They draw exactly as `.ev-btn` / `.ev-icon-btn` (solid, accent, secondary, ghost, small, disabled, as a link through `buttonVariants`, and hovered). The visual baseline proves it in every theme. Repo only for now: `ui/` reaches the apps once the sync carries it, later in the Tailwind move.

## 2.14.3 — 2026-09-26

- **The same look with or without Tailwind.** Tailwind's reset used to change how the system draws, so a Tailwind app and a plain-CSS app did not quite match. `tokens.css` now states the few things it had left to browser defaults, and the visual baseline proves the two identical, screenshot for screenshot:
  - Text is drawn at `line-height: normal` everywhere (Tailwind's reset made it 1.5, so buttons, inputs and labels grew taller).
  - **Text inputs are 45px, like the select and the disabled input.** They were 47px in apps without Tailwind: the browser's 1px padding inside `<input>` was never removed (`.ev-input > input`, `.ev-search-box input`).
  - **The hero title has no margin.** `SuiteHero` draws it as an `<h1>`, whose browser margin (about 15px above and below) the handbook's version never had; hero cards in apps without Tailwind were about 30px taller than the handbook's.
  - The presence dot on avatars keeps its 15px size (11px dot and 2px ring) under Tailwind's reset.

  In the preview, check: hero cards are shorter (the title sits closer to the subtitle), and text inputs line up with selects.

## 2.14.2 — 2026-09-26

- Repo only: the handbook preview server and the ESLint and lint-staged configs are TypeScript (`scripts/serve.ts`, `eslint.config.ts`, `lint-staged.config.ts`), and `.gitattributes` marks the generated files (`reference/support.js`, `reference/tokens.css`, `native/theme.ts`, `native/vars.css`) so GitHub's language bar shows the hand-written code. Nothing changes in the apps.

## 2.14.1 — 2026-09-26

- app-lint and the sync skip dot-folders (`.next`, `.husky`, compiled test runs such as the ERP's `.*-test/`): they held build output, which showed up as false findings after `pnpm test`. Tooling only.

## 2.14.0 — 2026-09-26

- **Tailwind, shadcn/ui and Sonner adapters.** `src/components/suite-chrome/` now also carries `tailwind.css`, `shadcn.css` and `sonner.css`. Nothing changes in an app until it imports them; apps on Tailwind v4, shadcn/ui or Sonner should, in their Tailwind stylesheet after the tokens (shell README, section 9), removing their own `@theme` mapping and shadcn `:root` / `.dark` blocks in the same PR. In that app's preview, check: shadcn's primary buttons are monochrome (never the accent), `bg-accent` is shadcn's hover fill (the commit action stays `.ev-btn--accent`), every rounded, shadow and bold utility draws 3px / nothing / 500, popovers and menus are opaque, and toasts look like `.ev-toast` in Brand, Dark and Light.
- **Shell source reformatted, nothing renders differently** (in the design system since 2.13.3; apps see it with this release). The shell's `.tsx` / `.ts` files went through Prettier (line breaks only), and a handful of type-level rewrites keep them clean under the React Compiler lint rules and under both React 18 and React 19 types. Expect a large diff in `src/components/suite-chrome/` with no visual change. The native theme's generated header now names `scripts/build-native.ts` (comment only).
- **Tooling only, in the design system repo** (since 2.13.3): Node 24, pnpm, the scripts in TypeScript, ESLint and Prettier, Vitest and Playwright tests, a pre-commit hook, CI, CodeQL and Dependabot. `tokens.css`, the recipes and the handbook are unchanged.

## 2.13.3 — 2026-09-26

- **Two checker gaps closed.** The `.ev-kit` scoping in `tokens.css` now also covers the first rule inside an `@media` / `@container` block: the touch rule that hides the Ctrl K chip (`.ev-kbd`) and the narrow-hero KPI layout (`.ev-kpis`) apply inside `ev-kit` only, like the rest of those recipes. Every app already renders both inside `ev-kit` (`SuiteShell`, `SuiteHero`, `SuiteKpis`), so nothing should move; in the preview, check the search chip is still hidden on a phone and a narrow hero's KPIs still wrap two per row. app-lint's `focus-ring` rule no longer flags `box-shadow: none` in a `:focus` rule (no app hit it; findings are unchanged in all 19).

## 2.13.2 — 2026-09-26

- **Handbook: the new sign-in.** Screen archetypes > Auth now shows the sign-in frame exactly as `AuthFrame` / `AuthCard` draw it (mark + wordmark top left, the theme icon button top right, one centred card with Email, Password, Forgot password, the accent Sign in, "or", Sign in with Google, and Sign up below), plus the app-named case (EVATOK, "Sign in to Evatok"). The old split screen with the gradient panel is gone; the Token Reference lists the `--auth-*` tokens as the old split sign-in, kept for apps. Handbook only: nothing changes in the apps.

## 2.13.1 — 2026-09-26

- **KPI strip without its own box.** `.ev-kpis` (the hero's KPIs and `SuiteKpis`) no longer draws a bordered, filled box inside its panel: the KPIs sit on the panel under one thin rule, aligned with the hero text. Check dashboards in the preview.

## 2.13.0 — 2026-09-26

- **Sign-in frame.** `shell/suite-auth.tsx`: `AuthFrame` (brand block top left, the apps' theme icon button top right, one centred card), `AuthCard`, `AuthDivider` ("or"), `AuthProviderButton` + `GoogleIcon` (Google's own colours are the one documented third-party exception) and `SuiteThemeToggle`. Sign-in, sign-up and password pages use it instead of a split screen with a Light / Dark / Brand text control. Only apps that draw sign-in pages (accounts.evacor.io) change; everywhere else nothing moves.

## 2.12.0 — 2026-09-26

- **No box in a box.** A panel or card inside a dialog, or a panel inside a panel, is no longer drawn as a second frame (border and fill removed, padding kept). The handbook states the rule for hand-built boxes and for tables (no header, row or sticky-column fills).
- app-lint adds `focus-ring`: extra focus rings, ring shadows or 2px focus borders (the double ring on fields). `overlay-surface` now looks only at a popup's own background (no hover/selected fills, no ternaries, no borders).

## 2.11.0 — 2026-09-26

- **Popups are opaque.** New token `--raised` (light #FFFFFF, dark #181818, brand #131817) for everything that floats over the page: dialogs, menus, dropdowns, popovers, date pickers, drawers, sheets, toasts. `.ev-dialog`, `.ev-menu`, `.ev-toast`, `.ev-drawer` and the shell's menus use it. In Brand, `--surface` is glass, so popups painted with it let the page show through (Evacas "Record a payment"). The scrim behind a dialog is darker in Dark and Brand (60%). app-lint adds `overlay-surface`: a floating element painted with `--surface` or an app alias of it; the sync refuses such an app. Check dialogs and menus in the preview: they are now solid.

## 2.10.1 — 2026-09-25

- Header search: live suggestions no longer reset state inside an effect, so apps whose ESLint enables `react-hooks/set-state-in-effect` pass again (Adtory and Opency had to switch the rule off for the vendored folder on v2.10.0). No visual change.

## 2.10.0 — 2026-09-25

- Search: `suggest(query)` on the search config lists live results as the person types (debounced 150ms, 2+ characters). Website header: with a search in the bar, section links fold into the menu below 1100px so they never run under it; the search shrinks on 320px phones.
- app-lint no longer touches `@font-face` weight descriptors (they say which file is which weight), and flags two files of one family claiming the same weight: capping those descriptors at 500 made the ERP render every medium-weight text in Inter Display Black. The sync refuses such an app.

## 2.9.0 — 2026-09-25

- **Signed-in websites.** `SiteHeader` takes `account` (the account menu replaces Sign in and the CTA), `search` (the same search as the app header), icon links with unread `badge`s, and `tabs` (a bottom tab bar below 720px, for social products). The tab bar sits outside the blurred header so it stays at the bottom of the screen.

## 2.8.1 — 2026-09-25

- **Own brand for non-Evacor products.** `brand={{ mark, wordmark }}` on the shell (`SuiteShell`, `SuiteRail`, `SuiteTopBar`) and the website shell (`SiteHeader`, `SiteFooter`) lets a separate Brandsquare product show its own mark instead of the Evacor mark. `apps.json` `ownBrand: true` (Masle, Adtory, Opency app and site, Wasle web, site and mobile): own logo, own favicon, own sign-in; the sync copies no Evacor icons. Settings in the workspace card defaults to the product's own workspace page when there is no Evacor console.

## 2.8.0 — 2026-09-25

- **Website shell.** `shell/suite-site.tsx`: `SiteHeader`, `SiteFooter`, `SitePage` for public websites, on the same brand block, tokens and recipes (menu below 720px, opaque menus, no sideways scroll). Apps with a public side and an admin panel use it for the public pages and `SuiteShell` for the admin.
- **Native.** `native/` (generated from tokens.json by `scripts/build-native.mjs`, kept current by `npm run check`): `theme.ts` (every colour per theme as solid hex, indicators, scale, font, motion), `vars.css` (NativeWind variables for Light / Dark / Brand) and `EvacorMark.tsx`.
- `apps.json` adds masle.io, adtory.io, app.opency.io, web.wasle.io (apps), opency.io, wasle.io (sites) and mobile.wasle.io (native). `kind` is `site` or `native` where it is not an app; the sync and the lint handle all three.

## 2.7.0 — 2026-09-25

- **Accessible secondary text.** `--t-meta`, `--t-faint` (labels, table headers, meta lines) now reach 4.5:1 and `--t-icon` / `--t-chev` 3:1 in every theme. Light changes most (`--t-faint` #A8AEAB → #747775, 2.26:1 → 4.53:1); Dark and Brand move a few steps.
- The sync now also refuses an app whose code breaks the system rules (`app-lint --rules`: literal colours, palette colours, shadows, weights above 500, radius other than 3px, gradients). All twelve apps and sites pass as of this release.
- app-lint no longer reads HTML entities (`&#8250;`) as colours. The shell drops an unused `no-console` directive.

## 2.6.1 — 2026-09-25

- app-lint: a `ds-allow` comment on a line now exempts it (the lint used to strip comments before looking). `apps.json` `colorsExtra` mirrors `colors/` into further folders (Evapad's Notes package) and the lint skips them.

## 2.6.0 — 2026-09-25

- `.ev-btn--sm`, `.ev-btn--accent` and `.ev-icon-btn--sm` now apply everywhere, not only inside `.ev-kit`: a small or accent button in a page toolbar looks the same as in a hero.
- `scripts/app-lint.mjs --rules` also checks component code (Tailwind classes, inline styles) for the system rules: literal colours, Tailwind palette colours, drop shadows, weights above 500, radius other than 3px, undocumented gradients. `--summary` prints counts.

## 2.5.2 — 2026-09-25

- **Fix: no double ring on text fields.** Inputs, textareas, selects and editable text showed the global focus outline (2px, offset 2px) around their own focus border. They now show focus with their border only, as in the handbook; buttons, links, checkboxes and other controls keep the keyboard focus ring.

## 2.5.1 — 2026-09-25

- Buttons: one disabled treatment for `.ev-btn`, `.ev-btn--secondary` and `.ev-btn--ghost` (40% opacity, no press); menu items also show as chosen with `aria-checked="true"` (for `menuitemcheckbox` / `menuitemradio`).
- `apps.json` now includes the ERP (`erp.bsq.ltd`, full app) and the marketing site (`evacor.io`, `kind: "site"`: tokens, favicon and docs, no shell).

## 2.5.0 — 2026-09-25

- **Page blocks for every app:** `SuiteHero` (one grouped KPI strip, sentence-case labels), `SuitePanel` (standard header, padded even when `flush`), `SuiteEmpty`, in `shell/suite-page.tsx`.
- **No more app restyling:** the sync now refuses an app whose CSS changes the look of a design system component (`scripts/app-lint.mjs`). Nine apps redefined panels, cards, buttons or inputs, which is why page content differed between apps (e.g. Evacal's lighter boxes).
- **Favicon:** the Evacor mark in the accent colour (`brand/`), copied into every app's `src/app/` as `icon.svg`, `favicon.ico`, `apple-icon.png`.

## 2.4.4 — 2026-09-25

- **Shell: apps with their own sign-in.** Additive; every app on the console renders exactly as before. `SuiteShell` / `SuiteTopBar` take `profileHref` (where Profile leads; default the console profile) and `apps` (default true; `false` hides the app switcher for people with no other Evacor app, such as Evavet's candidates). `SuiteShell` / `SuiteRail` / `SuiteWorkspaceSwitcher` take `workspace: { name, detail?, href, image? }`, drawn in the same workspace card when there is no console data instead of "Evacor workspace / Open in Evacor". `SuiteChromeLinks.app` accepts a slug outside `SUITE_APPS` (no tile of its own; the menu still links every Evacor app).
- **Fix: entrances no longer hold a transform.** `.ev-enter`, `.ev-menu`, `.ev-dialog` and `.ev-toast` animate with `backwards` instead of `both`. The keyframes only set a `from`, so nothing looks different; the finished element simply stops carrying an identity transform (and a filter), which made it the containing block for every `position: fixed` descendant, so a date picker or menu opened inside a panel or dialog landed offset by the page scroll.

## 2.4.3 — 2026-09-25

- Notifications menu closes when a notification (any link or button inside it) is chosen.

## 2.4.2 — 2026-09-25

- Glass blur: `-webkit-backdrop-filter` now comes before `backdrop-filter` everywhere, so apps whose CSS build keeps only the last of the pair (Next 16 / Tailwind 4) keep the blur in Chrome. `npm run check` enforces the order.

## 2.4.1 — 2026-09-25

- Below 1200px the compact bar also carries Notifications (menu, wordmark, search, notifications, profile), so notifications are reachable on phones. Handbook updated to match.
- Shell menus in the header and compact bar are opaque; the phone notifications menu spans the screen.

## 2.4.0 — 2026-09-25

- **One colour system for every app.** `suite-colors` (the accent button, the nine indicator slots, `.ev-tag` / `.ev-dot` / `.ev-stripe`, brand overlays) now lives in this repo (`colors/`) and is mirrored into every app at `src/components/suite-colors/`. Evalog moves from v2 to v3. Its brand overlay for menus, dialogs and toasts no longer applies inside the shared shell.

## 2.3.0 — 2026-09-25

- **One shell for every app.** The app shell (rail, header, tray, app switcher, profile menu, workspace card) now lives in this repo (`shell/`) and is mirrored into every app at `src/components/suite-chrome/`. It renders the handbook's own markup, so every app shows the same shell.
- Header: page title, search (Ctrl K) and one tray: Share, Notifications, App switcher, Profile. No theme button and no app controls in the header; app actions move into the page. Share copies the page link; Notifications is in every app (`notifications={{ unread, content, href }}`).
- Rail: the Evacor mark and the product wordmark replace the two-letter monogram; nav groups are cards; the workspace card is the same in every app (`footer` is no longer drawn).
- Profile menu: Profile, Switch theme, Sign out. Settings is in the workspace card.
- Below 1200px the compact bar (menu, wordmark, search, profile) and the drawer rail, as in the handbook.
- Evadoc is in the app switcher.

## 2.2.1 — 2026-09-25

- **Fix: the newer components no longer restyle existing app markup.** v2.2.0 introduced class names (`.ev-apps`, `.ev-rail`, `.ev-search`, `.ev-hero`, `.ev-header` and others) that the apps already used for their own elements, so their rules applied in production; in Evabil the app switcher wrapper became 300px wide and stretched the header tray. Every class added after v2.0.0 now only applies inside an element with the class `ev-kit`, so existing screens look as they did before v2.2.0. Tokens and the restyled v2.0.0 components are unchanged. To adopt the new recipes, add `ev-kit` to a container.

## 2.2.0 — 2026-09-25

- Responsive on every device: tablet breakpoint moved to 1200px; the compact bar (below 1200px) now carries search and the profile menu, so the theme switch is reachable on phones; no sideways page scroll (main column clips, tab rows and settings tabs scroll, tables scroll inside their panel, auto-fit grids use `min()`); phone panel padding 18/16 and a 2×2 hero KPI strip; 44px touch hit areas on icon buttons, 16px inputs on touch, Ctrl K chip hidden on touch; safe-area insets on notched phones.
- Motion: exits for every menu, dialog, scrim, toast and the drawer scrim; press feedback on every button-shaped control (in on `--ease`, release on `--spring`); switch knobs, checkbox ticks and tab indicators travel with transform; theme change is one View Transitions crossfade and the choice is remembered; scroll reveal no longer blurs, skips panels already on screen, and uses `--dur-3`; every literal duration now uses a token; chart bars settle on `--ease`; drawer bleeds 24px so the spring never shows the page and closes on `--ease-in` with a fading scrim; body scroll locks while a drawer or dialog is open.
- Accent: one shared recipe (`.ev-btn--accent`, hover via `filter`, press, disabled state); every archetype now shows its one commit action (Approve, Assign task, Create the first one, the shell's command row); auth links are monochrome; the handbook's own hero button downloads `tokens.css`.
- Tokens: `--scrim`; `--ease-in` and `--stagger`; sign-in tokens for Dark and Brand (the handbook no longer carries hard-coded fallbacks); `--shadow` and `--auth-logo-fg` kept as compatibility aliases (Evasel uses `--shadow`) and listed as aliases in the Token Reference; exit keyframes, brand rules for `.ev-panel` / `.ev-card` / `.ev-menu`, touch rules, `.ev-row` and `.ev-switch` animate with transform only, `.ev-toast` keyframe fixed, focus ring no longer changes an element's radius.
- Handbook: the fourth "default" theme and every dead theme binding removed; indicator colours read from one source (`INDICATORS`) and CSS variables; no literal hex in charts, donut rings, stars or the table menu; font weights above 500 and radii other than 3 / 999px fixed; product identity (wordmark, user, workspace) and storage keys come from one `APP` config; header is 56px as documented; Title Case nav in the product previews; `<title>` added.
- Token Reference page: Brand theme, the icon theme switch (no text control), current motion values, four accent tokens, `--logo`.
- **New shell recipes in tokens.css** (additive, nothing renamed): `.ev-rail`, `.ev-rail-scroll`, `.ev-nav-group`, `.ev-nav-label`, `.ev-nav`, `.ev-nav-count`, `.ev-nav-indicator` (sliding highlight), `.ev-workspace` and its parts, `.ev-avatar` (+ `--sm/--md/--lg`), `.ev-presence`, `.ev-avatar-btn`, `.ev-header`, `.ev-header-title`, `.ev-search`, `.ev-search-box`, `.ev-kbd`, `.ev-tray`, `.ev-tray-btn`, `.ev-tray-dot`, `.ev-topbar`, `.ev-topbar-btn`, `.ev-menu--end`, `.ev-menu--up`, `.ev-menu-head`, `.ev-menu-label`, `.ev-apps`, `.ev-app`, `.ev-hero` and parts, `.ev-chip`, `.ev-kpis`, `.ev-kpi` and parts, `.ev-status` (+ colour modifiers), `.ev-btn--sm`, `.ev-select`, `.ev-choice`, `.ev-skeleton`. Apps can adopt them screen by screen.
- **Recipes that look slightly different in the preview** (check these): `.ev-menu-item` is now 36px min height with a `--fill1` hover (was `--fill3`); `.ev-icon-btn` now has a `--bd-input` border on `--surface` with a `--fill1` hover (was `--bd-inner` on transparent); `.ev-btn--secondary` loses 1px of padding so it matches the solid button's height; menus open in 240ms instead of 220ms; the hero title and KPI numbers step down slightly on phones.
- Every `:hover` in tokens.css is now inside `@media (hover: hover)`, so taps never leave hover stuck on touch screens. `color-scheme` is set per theme so native controls and scrollbars match.
- Handbook: loads tokens.css and renders the live shell, the product-family preview, the header preview, the dashboard hero and the components section from the recipes, so all copies are identical by construction; the duplicated theme objects are gone (swatches read the live values); every shell control is a real button with ARIA state; clickable demo rows are keyboard-reachable; the rail nav highlight slides on the spring; hero numbers count up once; column and kanban resizing use Pointer Events (touch works); a tap reveals chart values; the runtime's generated hover rules only apply on devices that can hover.
- Token Reference now parses tokens.css at load: every token in Light, Dark and Brand side by side, motion, radius, indicators and the compatibility aliases.
- Screenshots recaptured at 1440×900 in all three themes (`node scripts/screenshots.mjs`).
- Docs: README, CLAUDE.md, PROMPT.md and VISUALS.md now state the accent rule, the logo rule, the breakpoints, the compact bar and the motion rules in one consistent way.

## 2.1.0 — 2026-09-25

- Added `.ev-btn--accent`, the one accent button per screen, and the `.ev-brand` / `.ev-mark` / `.ev-wordmark` brand block.
- Added the `--logo` token (mark colour per theme).
- `--accent-text` is kept as a compatibility alias; it was briefly removed and every app still uses it.
- Handbook: exit animations for menus, popovers and toasts; full-page crossfade on theme change; touch targets and reduced-motion fixes; profile menu is now the only place the theme is switched.
- New: this repo now syncs itself into every Evacor app (see README, "How updates reach the apps").

## 2.0.0

- Brand theme, glass surfaces, six indicator colours, seven status treatments, the shared shell. Apps on 1.0.2 (Evadoc, Evalog) get new `--ease` / `--spring` curves and 160 / 240 / 380ms durations with this update.
