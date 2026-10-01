# Evacor — visual language

**Mood:** minimal, premium, monochrome, technical. Calm surfaces, precise 1px lines, one splash of seafoam where it matters.

## Surfaces
- **Brand:** near-black page `#0A0C0B`, soft deep-green glow concentrated at the top. Panels are transparent glass — the glow is always visible through them. 1px silver borders. The Evacor mark is seafoam here.
- **Dark:** near-black page `#0A0A0A`, panels `#141414`, silver rim border that is brighter on the top edge.
- **Light:** warm grey page `#F7F8F7`, white panels, a single 1px `#ECEEED` border, solid sticky header. The mark is near-black.

## Shape & line
- Radius 3px everywhere; round only for avatars, dots, pills, radio and the active nav bar.
- No shadows. Depth = border + fill contrast.
- Dividers are `--bd-rule`, used sparingly; groups prefer a shared shaded background over internal lines.

## Type
Inter Display. 400 for body, 500 for anything that needs emphasis. Page title 30px, section title 20–22px, body 13–15px, labels 11–12px (uppercase labels tracked .12em).

## Colour
Monochrome UI. Seafoam accent `#7AE7CF` on at most one element per screen, the main commit action; never on links, status, charts or surfaces. Six indicator colours for status only, as glass pills, dots or text.

## Logo
One mark for every product: the Evacor mark (`reference/assets/evacor-mark.svg`), 24px tall, coloured with `--logo` (near-black on Light, off-white on Dark, seafoam on Brand). Beside it the product name as an uppercase wordmark, 15px / 500 / .14em: EVATOK, CALENDAR, BILLING. The wordmark is the only thing that changes between products.

## Motion
Things rise 8–12px and settle on an ease-out curve; springs have a small controlled overshoot. Menus grow from the edge they're attached to and shrink back when they close; dialogs and scrims fade out. Buttons press in and release on the spring. Switch knobs, checkbox ticks and tab indicators travel. Theme changes crossfade the whole page at once. Nothing moves on hover except interactive cards.

## Screenshots

All captures live in `screenshots/`. File names are `<theme>-<nn>-<section>.jpg`.

| # | Section | What it shows |
|---|---|---|
| 01 | overview | Hero card: greeting, grouped KPI strip, two actions |
| 02 | principles | The six principles |
| 03 | tokens | Surface, border, text, accent and indicator tokens |
| 04 | indicator-usage | Seven status treatments × six colours |
| 05 | type | Type scale |
| 06 | components | Buttons, inputs, pills, menus, table, charts, calendar |
| 07 | interactions | Motion and state specs |
| 08 | shell | App shell anatomy |
| 09 | family | One shell across four products + waffle switcher |
| 10 | header | Header anatomy and icon tray |
| 11 | archetypes | Screen archetypes: dashboard, list, detail, settings, auth, empty/error |
| 12 | adding | Using the system: may / never |

Each is captured in `brand`, `dark` and `light`.

Captured at 1440×900 with reduced motion (no entrance mid-flight). After any visual change, run `pnpm dev` and `node scripts/screenshots.ts` to recapture all 36.
