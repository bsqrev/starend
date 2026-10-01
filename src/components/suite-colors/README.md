# suite-colors v3

The Evacor colour system on **Design System v2**, shared byte-for-byte by the console and
every Suite product. It lives in `bsqagency/evacor-design-system` (`colors/`) and the sync mirrors it,
unchanged, into every app at `src/components/suite-colors/`. Never edit a copy. Load `suite-colors.css` after `evacor-tokens.css` and `suite-chrome.css`:
it defines no colour of its own, it only names the tokens.

| File | What |
| --- | --- |
| `color-system.ts` | The six design-system colours, the accent, the nine slots and their 9 -> 6 map, stored-value resolution, label checks, colour maths. No imports. |
| `suite-colors.css` | `.ev-btn--accent`, the slot variables `--indicator-N`, `.ev-tag` (glass pill + variants), `.ev-dot`, `.ev-stripe` (for hand-written markup), brand overlays. |
| `load-indicators.ts` | Server only. The workspace's nine slots from the console (its labels; colours are fixed). Falls back to the defaults. |
| `indicator-ui.tsx` | `IndicatorsProvider`, `useIndicators`, `useIndicatorLabel`, `IndicatorTag`, `IndicatorDot`, `IndicatorPicker`, `indicatorVars`, `stripeClasses`. Drawn with Tailwind utilities: the app's Tailwind build must see this folder (it does when the folder is inside the project). |

## What changed from v2

- **Neutral mode is gone**, and so are the per-product family accents. The Suite has ONE
  accent, seafoam `--accent` (tokens.css), on **exactly one action per screen**:
  `class="ev-btn ev-btn--accent"`. Every other button stays monochrome.
- `data-product` / `data-accent` are still accepted and change nothing. `ACCENTS[slug]`,
  `accentGradient`, `onAccent`, `--accent-<slug>`, `--accent-grad-<slug>` all still exist and
  all answer seafoam, so product code compiles and never draws a retired colour.
- **Indicators: nine slots on six colours.** Slot colours are fixed; a workspace's colour
  overrides (M27 `customHex`) are ignored, its labels still apply. `/api/suite/indicators`
  keeps its nine-slot shape.

| Slot | v2 colour | Default meaning | Drawn in |
| --- | --- | --- | --- |
| 1 | Mint | Done / Completed | Mint |
| 2 | Sky Blue | Info / Note | Sky Blue |
| 3 | Periwinkle | In progress | Periwinkle |
| 4 | Orchid Pink | Feature / New | Periwinkle |
| 5 | Rose | Low priority | Slate |
| 6 | Crimson | Blocked / Critical | Crimson |
| 7 | Clay | Backlog / Draft | Slate |
| 8 | Coral | Urgent / High priority | Coral |
| 9 | Marigold | Pending / Review | Coral |

## Stored values

Products keep the colour column they already have. `indicatorValue(slot)` (what a picker
stores) is still the slot's **v2** hex: it is only an identifier, unique per slot, and every
existing hex column and CHECK accepts it. `slotOf(stored)` resolves `indicator:N`, a slot
number, either stop of the old nine, or either stop of a design-system colour (Mint 1,
Sky 2, Periwinkle 3, Crimson 6, Coral 8, Slate 7). `indicatorColor` / `indicatorGradient`
return the slot's variables; any other stored hex is drawn in the **nearest** of the six
(`var(--ind-<key>-b)`), never as stored.

## Drawing status

```tsx
<IndicatorsProvider indicators={await loadIndicators({ suiteOrigin, sessionToken })}>
  <IndicatorTag value={row.color}>{row.name}</IndicatorTag>          // glass pill (default)
  <IndicatorTag value={row.color} variant="dot">{row.name}</IndicatorTag>
  <IndicatorDot value={row.color} />                                 // dropdown option, dense cell
  <article className={stripeClasses} style={indicatorVars(row.color)}>…</article>   // card / row edge (or class "ev-stripe")
  <span className="ev-tag" data-indicator={3}><span>In progress</span></span>
  <span className="ev-tag" data-status="crimson"><span>Overdue</span></span>   // DS status by name
</IndicatorsProvider>
```

`.ev-tag` is the design system's **glass pill**: text = base (`-b`), background =
`linear-gradient(180deg, -a @10%, -b @6%)`, border = `-b @12%`, 3px radius, weight 500.
Variants: `ev-tag--outline`, `ev-tag--dot` (dot in a neutral pill), `ev-tag--label`
(dot + label), `ev-tag--bar` (left bar), `ev-tag--tint`; `.ev-dot` is the dot alone and
`.ev-stripe` a card's left edge. Status table (`STATUS_INDICATOR`): Open/Live sky,
Approved mint, Paid periwinkle, Review coral, Overdue crimson, Pending/Draft slate.

Indicator colours are for status and category only: never on buttons, links or surfaces.

`IndicatorPicker` chooses one of the nine **slots** for a record; each swatch is the slot's
fixed colour, named by the workspace's label. There is no free colour choice anywhere
(`readOnly` draws a legend). The console's `/w/settings` edits labels only.

`tests/colors.test.mts` in the console checks all of this against `evacor-tokens.css`.
