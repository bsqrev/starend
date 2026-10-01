# Evacor shell

The one app shell every Evacor app draws around its pages: the handbook's rail, header, tray and workspace card, as React components. It lives in `bsqagency/evacor-design-system` (`shell/`) and the sync vendors it, unchanged, into every app at `src/components/suite-chrome/`. **Never edit a vendored copy.** Change it in the design system, release, and every app gets the same shell.

Only three things change per app: the wordmark (`appName`), the nav items, and the page content.

| File | What |
| --- | --- |
| `suite-chrome.tsx` | Client. `SuiteShell`, `SuiteRail`, `SuiteTopBar`, `SuiteSearch`, `SuiteWorkspaceSwitcher`, `SuiteProfileMenu`, `SuiteThemeButton`, `EvacorMark`, `setSuiteTheme`, `useSuiteTheme`, `beginThemeCrossfade`, `useSuiteDrawerToggle`, `SUITE_DRAWER_EVENT`, `Disclosure`, and the types. |
| `app-launcher.tsx` | Client. The app switcher. |
| `suite-apps.ts` | Plain. The Evacor apps in menu order (`SUITE_APPS`), `suiteHref` (every cross-app link), `SuiteChromeData`, `SuiteChromeLinks`, `isSuiteChromeData`. |
| `suite-theme.ts` | Plain (server-safe). `SuiteTheme`, `nextSuiteTheme`, `normalizeSuiteTheme`, `suiteThemeScript(storageKey)`. |
| `load-suite-chrome.ts` | Server only. `loadSuiteChrome({ suiteOrigin, sessionToken })` from `GET /api/suite/chrome`. |
| `suite-page.tsx` | Server-safe. `SuiteHero` (greeting, subtitle, chip, one grouped KPI strip, two actions), `SuiteKpis`, `SuitePanel` (the standard panel header; `flush` for tables), `SuiteEmpty` (centred empty state). |
| `suite-site.tsx` | Client. The website shell: `SiteHeader` (brand, nav links, Sign in, one CTA; menu below 720px), `SiteFooter` (brand + line, link columns, legal row), `SitePage` (the 1120px page column). |
| `suite-auth.tsx` | Client. The sign-in frame: `AuthFrame` (brand block, theme switch, one centred column), `AuthCard`, `AuthDivider`, `AuthProviderButton`, `GoogleIcon`, `SuiteThemeToggle`. |
| `suite-styles.ts`, `suite-menus.ts` | Internal. The shell's shared Tailwind classes (brand block, tray and compact-bar buttons) and where its menus open. |
| `suite-chrome.css` | No longer styles the shell. The classes an app puts on its own markup (the sign-in form's `.ev-signin-body` / `-row` / `-link` / `-block`, the `.ev-shell-*` helpers) and the theme-change rule. |
| `tailwind.css` | Tailwind CSS v4 adapter: the tokens as Tailwind colours, radius, weights and shadows clamped to the system. See 9. |
| `shadcn.css` | shadcn/ui adapter: shadcn's variables on the tokens, in all three themes. See 9. |
| `sonner.css` | Sonner adapter: toasts drawn like `.ev-toast`. See 9. |

## 1. CSS load order

The shell is drawn with Tailwind CSS v4 and the components in `ui/` (the sync copies them to `src/components/evacor-ui/`), so an app needs Tailwind v4 with the adapters, loaded as in 9, and the packages `ui/` imports (`@base-ui/react`, `class-variance-authority`, `clsx`, `tailwind-merge`). Tailwind finds the shell's classes in the vendored folders on its own (they are inside the project); a setup that limits its sources must list `suite-chrome/` and `evacor-ui/`.

```css
@import "tailwindcss";
@import "../styles/evacor-tokens.css" layer(base);
@import "../components/suite-chrome/suite-chrome.css";
@import "../components/suite-chrome/tailwind.css";
/* the app's own CSS last */
```

Your app's CSS must not restyle the shell, and must not redefine the classes the shell's content still draws with (`.ev-card`, `.ev-menu-item`, `.ev-menu-sub` in notification rows and context cards). If it does, that app's shell stops matching the others. `<main>` keeps the class `ev-shell-main` (`ev-site-main` on a website) for the app's own layout rules; it draws nothing.

## 2. Theme: brand (default) → dark → light

`<html>` carries `data-theme`, the `dark` class for brand and dark, and `color-scheme`. Render the default on the server and put the pre-paint script first in `<head>`:

```tsx
import { suiteThemeScript } from "@/components/suite-chrome/suite-theme";

<html lang="en" data-theme="brand" className="dark" suppressHydrationWarning>
  <head>
    <script dangerouslySetInnerHTML={{ __html: suiteThemeScript("<app>-theme") }} />
  </head>
```

The theme is switched from the profile menu (Switch theme) and the workspace card. The header has no theme button.

## 3. The frame

```tsx
<SuiteShell
  appName="Evabil"                    // the wordmark, next to the Evacor mark
  homeHref="/"
  nav={[{ label: "Overview", items: [{ key: "home", label: "Dashboard", href: "/", icon: <IconHome /> }] }]}
  active="home"
  title="Dashboard"                   // the page title in the header
  data={chrome}                       // loadSuiteChrome(...) on the server, or null
  links={{ suiteOrigin, app: "evabil", appHome: "/" }}
  fallbackUser={{ name, email, image }}
  signOut={{ action: "/api/auth/sign-out" }}
  themeStorageKey="evabil-theme"
  notifications={{ unread: count > 0, content: <MyNotificationRows />, href: "/notifications" }}
>
  {page}
</SuiteShell>
```

- **Header**: page title, search (Ctrl K), one tray: Share, Notifications, App switcher, Profile. Nothing else.
- **Share** copies the page's link by default. Pass `share={{ url }}` or `share={{ onShare }}` to change what it shares.
- **Notifications** is in every app. Pass `notifications={{ unread, content, href, onOpen }}`; `content` is rows of `.ev-menu-item`. Without it the menu says there is nothing new.
- **Your app's own actions** (New, Invite, Filters...) do not go in the header. Put them in the page: the hero's actions (at most two, one accent) or a panel toolbar. The `actions` prop is accepted for compatibility and is not drawn.
- **Rail**: the Evacor mark and wordmark, Title Case nav groups (at most seven items each), optional `context` cards, the workspace card. `footer` is not drawn: every app shows the same workspace card.
- **Search**: omit `search` for the built-in search over the rail's destinations, pass `{ placeholder, items, href, onSubmit }` to extend it, `false` to hide it.
- Below 1200px the compact bar (menu, wordmark, search, notifications, profile) replaces the header and the rail becomes a drawer.

## 4. An app with its own sign-in

An app whose people do not sign in through the console (Evavet, whose candidates and staff sign in with its own login) has no console session, so `data` is `null`. Three optional props keep the same shell honest for it; an app on the console passes none of them and nothing changes:

```tsx
<SuiteShell
  links={{ suiteOrigin, app: "evavet", appHome: "/admin" }}   // its own tile in the apps menu leads to appHome
  data={null}
  workspace={{ name: "Brandsquare", detail: "Super Admin", href: "/admin/settings" }} // the workspace card, instead of "Evacor workspace"
  profileHref="/admin/security"        // where Profile leads, instead of the console's profile
  apps={isStaff}                        // false hides the app switcher for people with no other Evacor app
  ...
/>
```

The pieces (`SuiteRail`, `SuiteTopBar`, `SuiteWorkspaceSwitcher`, `SuiteProfileMenu`) can be used on their own for a screen with its own layout, but a page that shows a rail or a header must show these ones.

## 4. Page content

Build pages from the same blocks so content looks the same in every app:

```tsx
import { SuiteHero, SuitePanel, SuiteEmpty } from "@/components/suite-chrome/suite-page";

<SuiteHero
  title={`Good morning, ${firstName}`}
  subtitle="No bookings yet, share your link to start taking meetings."
  chip="1 event live"
  kpis={[{ label: "Upcoming", value: 0, meta: "Next 30 days" }, { label: "Event types", value: 1, meta: "Bookable now" }]}
  actions={<><a className="ev-btn ev-btn--accent ev-btn--sm" href="/event-types/new">New event type</a><a className="ev-btn ev-btn--secondary ev-btn--sm" href="/bookings">View bookings</a></>}
/>
<SuitePanel title="Awaiting your decision (0)" action={<a href="/leave/approvals">Open approvals →</a>} flush>
  {rows.length ? <Table rows={rows} /> : <SuiteEmpty title="Nothing waiting on you." />}
</SuitePanel>
```

- KPI labels are sentence case (12px/500), never uppercase. KPIs live in ONE grouped strip, not separate boxes.
- Panel titles are 20px/500 and always padded, including `flush` panels.
- Your app's CSS must not restyle design system components (`.ev-panel`, `.ev-card`, `.ev-btn*`, `.ev-input`, `.ev-menu*`, `.ev-table`, `.ev-hero*`, `.ev-kpi*` ...): no colours, borders, padding, fonts or radius. Layout (grid, gap, width, margin, position) is fine. The sync refuses an app that does (`node scripts/app-lint.ts <app dir>` in the design system shows the rules). A true layout exception may carry `/* ds-allow: <reason> */` right before the rule.

## 5. Favicon

Every app uses the Evacor mark in the accent colour. The sync copies `icon.svg`, `favicon.ico` and `apple-icon.png` into `src/app/`, where Next.js picks them up. Do not add other favicons (`public/favicon.*`, `metadata.icons`).

## 6. Websites

A public website (marketing site, directory, landing pages) uses the website shell instead of `SuiteShell`: the same brand block, tokens and recipes, laid out as a general website.

```tsx
import { SiteHeader, SiteFooter, SitePage } from "@/components/suite-chrome/suite-site";

<SiteHeader name="Opency" links={[{ label: "Services", href: "/services" }, { label: "Pricing", href: "/pricing" }]}
  signIn={{ href: "https://app.opency.io/login" }} cta={{ label: "Get started", href: "/start" }} />
<SitePage>{page}</SitePage>
<SiteFooter name="Opency" tagline="..." columns={[...]} legal={[{ label: "Privacy", href: "/privacy" }]} note="© 2026 ..." />
```

- The CTA is monochrome unless it is the page's one commit action (`ctaAccent`).
- A website with members (a social network, a directory with accounts): pass `account={{ user, signOut, themeStorageKey, profileHref }}` when signed in, and the bar shows their account menu (Profile, Switch theme, Sign out) instead of Sign in and the CTA. `search={{ placeholder, items, href }}` puts the search in the bar. Links may carry an `icon` (drawn above the label) and a `badge` (unread dot). `tabs` turns the icon links into a bottom tab bar below 720px, like a social app.
- Page sections use the same blocks as apps (`SuitePanel`, `.ev-card`, `.ev-btn`, `.ev-hero`...), inside `.ev-kit` where they are newer recipes.
- A product with a public side AND an admin panel (a directory, a network) uses `SiteHeader`/`SiteFooter` for the public pages and `SuiteShell` (own sign-in: `data={null}`, `workspace`, `profileHref`, `apps={false}`) for the admin panel.

## 7. Brandsquare products that are not Evacor

Masle, Wasle, Opency, Adtory and other Brandsquare products use this design system (tokens, recipes, shell, website shell, page blocks, rules) with their OWN brand and their OWN sign-in:

- `brand={{ mark: <TheirMark />, wordmark: true }}` on `SuiteShell` / `SuiteRail` / `SuiteTopBar` / `SiteHeader` / `SiteFooter` replaces the Evacor mark. `wordmark: false` when the mark is a full logo that already spells the name. The mark is about 24px tall and coloured with `currentColor` / `var(--logo)`.
- Their own favicon (the sync copies no Evacor icons to an `ownBrand` app).
- Their own auth, never accounts.evacor.io: `data={null}`, `links={{ suiteOrigin: "", app: "<slug>", appHome: "/" }}`, `workspace={{ name, detail, href }}`, `profileHref` and `settingsHref` to their own pages, `signOut` = their own sign-out, `apps={false}` (no Evacor app switcher).

## 8. Sign-in pages

Every page a person meets before they are signed in (sign in, sign up, forgot and reset password, invitations) uses the sign-in frame, never a hand-built split screen or a Light / Dark / Brand text control:

```tsx
import { AuthFrame, AuthCard, AuthDivider, AuthProviderButton, GoogleIcon } from "@/components/suite-chrome/suite-auth";

<AuthFrame appName="Evacor" themeStorageKey="evacor-theme">
  <AuthCard
    title="Log in"
    subtitle="One account for every Evacor product."
    footer={<>Don&apos;t have an account? <a className="ev-signin-link" href="/signup">Sign up</a></>}
  >
    <form className="ev-signin-body" onSubmit={...}>
      <label>Email <span className="ev-input"><input type="email" autoComplete="username" /></span></label>
      <label>Password <span className="ev-input"><input type="password" autoComplete="current-password" /></span></label>
      <div className="ev-signin-row ev-signin-row--end"><a className="ev-signin-link" href="/forgot-password">Forgot password</a></div>
      <button type="submit" className="ev-btn ev-btn--accent ev-signin-block">Log in</button>
    </form>
    <AuthDivider />
    <AuthProviderButton icon={<GoogleIcon />} onClick={...}>Log in with Google</AuthProviderButton>
  </AuthCard>
</AuthFrame>
```

- **Frame**: full viewport on the page background (the Brand glow comes from `body`), the brand block (mark + uppercase wordmark) top left, `SuiteThemeToggle` top right: the same icon button that cycles brand → dark → light in the apps, on the product's own theme key. `footer` is an optional small line at the bottom of the page. `ev-kit` is on the frame's root.
- **Card**: one `.ev-panel` (glass in Brand), 380px wide, centred; title and subtitle centred; `footer` is the line under the card. On phones the card is full width with a 16px gutter, buttons are 44px and inputs 16px.
- **One accent**: the card's commit button (`.ev-btn.ev-btn--accent.ev-signin-block`). Provider buttons, links (`.ev-signin-link`) and everything else are monochrome.
- **Remember me** (`.ev-choice` > `.ev-check` in `.ev-signin-row`) only where the product really offers a shorter session. Never a checkbox that does nothing.
- **Evacor apps vs own-brand products**: an Evacor product signs in at accounts.evacor.io and its frame shows the Evacor mark. A Brandsquare product that is not Evacor (Masle, Wasle, Opency, Adtory) passes `brand={{ mark, wordmark }}` and its own `appName`, and keeps its own sign-in.
- **The app name**: when accounts.evacor.io knows which Evacor app the person came from (the `next` chain it already keeps, e.g. `/launch?app=evatok`), the wordmark is that app (`EVATOK`), the title "Sign in to Evatok" and the tab title the same. The app is looked up in an allow-list of the Suite apps; text from the URL is never shown. Otherwise it is Evacor.
- **Google**: `AuthProviderButton` with `GoogleIcon`. The Google "G" keeps Google's four brand colours: the one documented third-party exception to "no literal colours" (marked `ds-allow: Google brand colours` in `suite-auth.tsx`). The button shows a clear error when the provider is not set up.

## 9. Tailwind, shadcn/ui and Sonner

An app on the standard stack (Tailwind CSS v4, shadcn/ui, Sonner) must import the adapters in this folder, so utilities and third-party components draw the system instead of their own defaults. Import them in the app's Tailwind stylesheet, not from `layout.tsx` (Tailwind has to process them), after Tailwind and the tokens:

```css
@import "tailwindcss";
@import "../styles/evacor-tokens.css" layer(base);    /* or imported first in layout.tsx */
@import "../components/suite-chrome/suite-chrome.css";
@import "../components/suite-chrome/tailwind.css";
@import "../components/suite-chrome/shadcn.css";      /* apps on shadcn/ui */
@import "../components/suite-chrome/sonner.css";      /* apps on Sonner */
/* the app's own CSS last */
```

- **`tailwind.css`**: the tokens as utilities (`bg-page`, `bg-surface`, `bg-raised`, `bg-fill1`, `text-t1`, `text-t-meta`, `border-bd-panel`, `bg-btn-bg`, `bg-ind-mint-a`, `text-ind-crimson` ...), and the scales clamped: every `rounded-*` is 3px and `rounded-full` stays round, `font-semibold` and `font-bold` draw 500, every `shadow-*` and `drop-shadow-*` draws nothing, `font-sans` is Inter Display. Each utility reads the token itself, so it follows the theme. Remove the app's own `@theme` mapping of colours, radius, weights and shadows (or the `tailwind.config` doing the same) when it imports this.
- **`shadcn.css`**: replaces the `:root` / `.dark` colour blocks and the `@theme inline` block that `shadcn init` wrote. `primary` is the monochrome button (`--btn-bg` / `--btn-fg`), never the accent; `card` is `--surface`, `popover` is `--raised`; `accent` (shadcn's hover fill) is `--fill1`; `destructive` is crimson, for destructive text and indicators; `border` / `input` / `ring` are `--bd-panel` / `--bd-input` / `--t1`; `radius` is 3px; `chart-1..5` are the indicator colours; `sidebar-*` follow the rail. `dark:` follows the `.dark` class the shell puts on `<html>`. `--accent` and `--muted` are design tokens, so this file never redefines them: with it, `bg-accent` is the hover fill, and the one commit action is still `.ev-btn.ev-btn--accent`.
- **`sonner.css`**: `<Toaster position="bottom-center" />` draws like `.ev-toast`: `--raised`, a 1px `--bd-active` border, 3px, no shadow, 14px/500, in every theme. `richColors` stays monochrome; only the type's icon takes its indicator colour (success Mint, info Sky, warning Coral, error Crimson).

The Tailwind components (`ui/` in the design system: `Button`, `Input`, `Switch`, `Checkbox`, `Menu`, `Select`, `Dialog`, `Tooltip`...) arrive next to this folder, at `evacor-ui/` (`@/components/evacor-ui/button`), once the app has the packages they import (`@base-ui/react`, `class-variance-authority`, `clsx`, `tailwind-merge`). They draw with the utilities `tailwind.css` defines, so they need this import. Never edit that copy either. To move existing `.ev-*` markup onto them, see "Moving an app onto `ui/`" in the design system's README.

The rules still apply. The clamps are a safety net, not permission: app-lint still flags `rounded-lg`, `font-semibold`, `shadow-sm`, palette colours (`bg-slate-500`), literal colours and `focus-visible:ring-*` in app code, including the components shadcn generates into `components/ui`, so take those classes out when you add a component. A destructive action is still a monochrome button: no indicator colours on buttons.
