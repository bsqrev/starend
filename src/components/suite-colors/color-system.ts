/**
 * suite-colors v3 · vendored from bsqagency/evacor-design-system (colors/).
 * Do not edit this copy: change the design system and release; the sync updates every app.
 *
 * The Evacor colour system on Design System v2 (evacor-tokens.css). Two sets
 * that never mix:
 *
 *   ACCENT       ONE colour for the whole Suite: seafoam, `--accent` in the
 *                tokens. It goes on exactly ONE action per screen
 *                (`.ev-btn--accent`); every other button is monochrome. The
 *                per-product family accents of v2 are gone. The names
 *                (`ACCENTS`, `AccentSlug`, `accentGradient` ...) still exist so
 *                product code keeps compiling, and every slug now answers
 *                seafoam.
 *   INDICATORS   the design system's SIX status colours (Mint, Sky Blue,
 *                Periwinkle, Crimson, Coral, Slate), for status and category
 *                only. A workspace still has its NINE slots (the M27 table and
 *                GET /api/suite/indicators keep their shape, so older deploys
 *                keep working), and each slot is fixed to one of the six:
 *
 *                  1 Mint -> mint          4 Orchid Pink -> periwinkle   7 Clay     -> slate
 *                  2 Sky  -> sky           5 Rose        -> slate        8 Coral    -> coral
 *                  3 Periwinkle -> periwinkle  6 Crimson -> crimson      9 Marigold -> coral
 *
 *                A workspace's colour overrides are IGNORED; its labels still
 *                apply. Data a product stored with an old palette colour (either
 *                stop of the old nine) still resolves to its slot.
 *
 * Plain data and pure functions with no imports, so server components, client
 * components and the build's tests can all load it. The hex values here are the
 * same ones evacor-tokens.css carries (tests/colors.test.mts fails if they drift);
 * they exist in TypeScript only because the indicators API answers with hex.
 */

/* ---- the design system's own colours ------------------------------------ */

export type DsIndicator = "mint" | "sky" | "periwinkle" | "crimson" | "coral" | "slate";

export interface DsColor {
  name: string;
  /** The light stop, `--ind-<key>-a`. */
  a: string;
  /** The base, `--ind-<key>-b`: text, dots, bars, and what the eye reads as the colour. */
  b: string;
}

/** `--ind-*` in evacor-tokens.css, lowercase. In the design system's order. */
export const DS_INDICATORS: Readonly<Record<DsIndicator, DsColor>> = {
  mint: { name: "Mint", a: "#9ae0bd", b: "#60cd96" },
  sky: { name: "Sky Blue", a: "#8ccded", b: "#4ab0e3" },
  periwinkle: { name: "Periwinkle", a: "#9696e3", b: "#5a5ad3" },
  crimson: { name: "Crimson", a: "#d94a4f", b: "#b9272c" },
  coral: { name: "Coral", a: "#f4b985", b: "#ee913f" },
  slate: { name: "Slate", a: "#b7bcc2", b: "#8a9099" },
};

export const DS_INDICATOR_KEYS = ["mint", "sky", "periwinkle", "crimson", "coral", "slate"] as const satisfies readonly DsIndicator[];

/** The design system's status -> colour table (README "Status -> colour"). */
export const STATUS_INDICATOR: Readonly<Record<string, DsIndicator>> = {
  open: "sky",
  live: "sky",
  approved: "mint",
  paid: "periwinkle",
  review: "coral",
  overdue: "crimson",
  pending: "slate",
  draft: "slate",
};

/** The seafoam accent, `--accent-a` / `--accent` / `--accent-hover` / `--accent-fg`. */
export const ACCENT = { name: "Seafoam", top: "#b4f2e4", bottom: "#7ae7cf", hover: "#5fd6bb", fg: "#0b2e27" } as const;

/* ---- accents (kept names, one colour) ----------------------------------- */

export type AccentSlug = "evacor" | "evapad" | "evatok" | "evasel" | "evacal" | "evaple" | "evalog" | "evabil" | "evacas";

export interface Accent {
  name: string;
  /** The lighter end of the gradient. */
  top: string;
  /** The darker end, and the solid form of this accent. */
  bottom: string;
}

const SEAFOAM: Accent = { name: ACCENT.name, top: ACCENT.top, bottom: ACCENT.bottom };

/**
 * Every product answers the ONE Suite accent. Kept as a per-slug table only so
 * code written against v2 compiles; there is no per-product colour any more.
 */
export const ACCENTS: Readonly<Record<AccentSlug, Accent>> = {
  evacor: SEAFOAM,
  evapad: SEAFOAM,
  evatok: SEAFOAM,
  evasel: SEAFOAM,
  evacal: SEAFOAM,
  evaple: SEAFOAM,
  evalog: SEAFOAM,
  evabil: SEAFOAM,
  evacas: SEAFOAM,
};

/** v2 kept two non-Suite family colours here. The family palette is retired; always empty. */
export const FAMILY_ONLY: ReadonlyArray<{ key: string; name: string; top: string; bottom: string }> = [];

export function isAccentSlug(value: unknown): value is AccentSlug {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(ACCENTS, value);
}

/** `linear-gradient(...)` for the accent (the same for every slug). Prefer `var(--accent-grad)` in CSS. */
export function accentGradient(slug: AccentSlug): string {
  return gradient(ACCENTS[slug].top, ACCENTS[slug].bottom);
}

/** The system's gradient: straight down, the lighter stop on top. */
export function gradient(top: string, bottom: string): string {
  return `linear-gradient(180deg, ${top} 0%, ${bottom} 100%)`;
}

/* ---- indicator slots ---------------------------------------------------- */

export const INDICATOR_SLOTS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
export type IndicatorSlot = (typeof INDICATOR_SLOTS)[number];

export interface IndicatorDefault {
  slot: IndicatorSlot;
  /** The design-system colour's name, e.g. "Periwinkle" for slot 4. */
  name: string;
  /** The design-system token family, e.g. `ind-periwinkle` (`--ind-periwinkle-a` / `-b`). */
  token: string;
  /** Which of the six this slot is drawn in. Fixed: a workspace cannot change it. */
  color: DsIndicator;
  /** The light stop (`-a`). */
  top: string;
  /** The base (`-b`), the solid form. */
  bottom: string;
  /** What the slot means until the workspace gives it a label of its own. */
  meaning: string;
  /** The v2 palette colour this slot had, kept so stored data still resolves (and as the stored value, see indicatorValue). */
  legacyName: string;
  legacyTop: string;
  legacyBottom: string;
}

function slotDef(slot: IndicatorSlot, color: DsIndicator, meaning: string, legacyName: string, legacyTop: string, legacyBottom: string): IndicatorDefault {
  const c = DS_INDICATORS[color];
  return { slot, name: c.name, token: `ind-${color}`, color, top: c.a, bottom: c.b, meaning, legacyName, legacyTop, legacyBottom };
}

/** The nine slots on the six colours (the owner's decision of 2026-09-24). */
export const INDICATOR_DEFAULTS: readonly IndicatorDefault[] = [
  slotDef(1, "mint", "Done / Completed", "Mint", "#9ae0bd", "#60cd96"),
  slotDef(2, "sky", "Info / Note", "Sky Blue", "#8ccded", "#4ab0e3"),
  slotDef(3, "periwinkle", "In progress", "Periwinkle", "#9696e3", "#5a5ad3"),
  slotDef(4, "periwinkle", "Feature / New", "Orchid Pink", "#ecacec", "#e076e0"),
  slotDef(5, "slate", "Low priority", "Rose", "#f188b4", "#e94489"),
  slotDef(6, "crimson", "Blocked / Critical", "Crimson", "#d94a4f", "#b9272c"),
  slotDef(7, "slate", "Backlog / Draft", "Clay", "#c4988d", "#a86757"),
  slotDef(8, "coral", "Urgent / High priority", "Coral", "#f4b985", "#ee913f"),
  slotDef(9, "coral", "Pending / Review", "Marigold", "#f8e082", "#f4ce39"),
];

/** Where a design-system colour lands when data names it directly: the slot whose default meaning fits it. */
const CANONICAL_SLOT: Readonly<Record<DsIndicator, IndicatorSlot>> = { mint: 1, sky: 2, periwinkle: 3, crimson: 6, coral: 8, slate: 7 };

export function isIndicatorSlot(value: unknown): value is IndicatorSlot {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= INDICATOR_DEFAULTS.length;
}

export const LABEL_MAX = 40;

/** One slot as a product draws it: both stops, the words, after the workspace's label. */
export interface Indicator {
  slot: IndicatorSlot;
  /** The base stop, and the solid form. */
  hex: string;
  /** The light stop. */
  top: string;
  label: string;
  /** True when the workspace changed the label. (Colours are fixed; a stored colour override is ignored.) */
  custom: boolean;
}

/**
 * A row of public.evacor_indicator_colors (M27). The table keeps its shape;
 * `customHex` is still read and written as null-or-hex, but v3 ignores it.
 */
export interface IndicatorOverride {
  slot: IndicatorSlot;
  customHex: string | null;
  customLabel: string | null;
}

/** The slots for a workspace: its labels laid over the defaults. Always all nine, in slot order. Colours are fixed. */
export function resolveIndicators(overrides: readonly IndicatorOverride[]): Indicator[] {
  const bySlot = new Map(overrides.map((o) => [o.slot, o]));
  return INDICATOR_DEFAULTS.map((d) => {
    const custom = cleanLabel(bySlot.get(d.slot)?.customLabel);
    const label = custom && custom.length <= LABEL_MAX ? custom : d.meaning;
    return { slot: d.slot, hex: d.bottom, top: d.top, label, custom: label !== d.meaning };
  });
}

/**
 * The lighter stop for a colour the design system does not define. Kept for
 * code written against v2; v3 itself never draws such a colour (see nearestDs).
 */
export const LIFT = { L: 0.1, C: 0.045 } as const;

export function deriveTop(bottom: string): string {
  const { L, C, h } = toOklch(bottom);
  return fromOklch({ L: Math.min(1, L + LIFT.L), C: Math.max(0, C - LIFT.C), h });
}

/** A shape check for data that crossed the network. Anything else is treated as no data. */
export function isIndicatorList(value: unknown): value is Indicator[] {
  if (!Array.isArray(value) || value.length !== INDICATOR_DEFAULTS.length) return false;
  return value.every((v, i) => {
    if (typeof v !== "object" || v === null) return false;
    const r = v as Record<string, unknown>;
    return (
      r.slot === i + 1 &&
      typeof r.hex === "string" &&
      HEX.test(r.hex) &&
      typeof r.top === "string" &&
      HEX.test(r.top) &&
      typeof r.label === "string" &&
      r.label.length > 0 &&
      r.label.length <= LABEL_MAX &&
      typeof r.custom === "boolean"
    );
  });
}

/**
 * Inline style for a workspace's colours. Colours are fixed in v3, so this is
 * always empty; kept so v2 callers compile and add nothing to the page.
 */
export function indicatorStyle(indicators: readonly Indicator[]): Record<string, string> {
  void indicators;
  return {};
}

/** The same as a stylesheet. Always empty in v3 (see indicatorStyle). */
export function indicatorCss(indicators: readonly Indicator[]): string {
  void indicators;
  return "";
}

// ── A product's stored tag colour -> an indicator ───────────────────────────

/**
 * What a picker STORES for a slot: the slot's v2 palette colour. It is only an
 * identifier (it is never drawn), it is unique per slot, and it is a value every
 * existing hex column and CHECK constraint already accepts, so no product needs
 * a migration. `indicator:N` is accepted as well.
 */
export function indicatorValue(slot: IndicatorSlot): string {
  return INDICATOR_DEFAULTS[slot - 1].legacyBottom;
}

/** The slot a colour belongs to: either stop of a v2 palette colour, or either stop of a design-system colour. */
export function paletteEntry(color: unknown): IndicatorDefault | null {
  const hex = normalizeHex(color);
  if (!hex) return null;
  const legacy = INDICATOR_DEFAULTS.find((d) => d.legacyBottom === hex || d.legacyTop === hex);
  if (legacy) return legacy;
  const ds = DS_INDICATOR_KEYS.find((k) => DS_INDICATORS[k].a === hex || DS_INDICATORS[k].b === hex);
  return ds ? INDICATOR_DEFAULTS[CANONICAL_SLOT[ds] - 1] : null;
}

/** The slot a stored value means, or null for a colour outside the palette. */
export function slotOf(stored: unknown): IndicatorSlot | null {
  if (typeof stored === "number") return isIndicatorSlot(stored) ? stored : null;
  if (typeof stored !== "string") return null;
  const token = /^indicator:([1-9])$/.exec(stored.trim());
  if (token) {
    const slot = Number(token[1]);
    return isIndicatorSlot(slot) ? slot : null;
  }
  return paletteEntry(stored)?.slot ?? null;
}

/** The design-system colour nearest to any colour (OKLCH distance), for data stored before the palette existed. */
export function nearestDs(color: string): DsIndicator {
  const c = toOklch(color);
  let best: DsIndicator = "slate";
  let bestD = Infinity;
  for (const k of DS_INDICATOR_KEYS) {
    const d = toOklch(DS_INDICATORS[k].b);
    // A grey has no hue to speak of: compare it on lightness and chroma only.
    const hue = c.C < GREY_CHROMA || d.C < GREY_CHROMA ? 0 : (hueDistance(c.h, d.h) / 180) * 0.25;
    const dist = Math.hypot(c.L - d.L, c.C - d.C, hue);
    if (dist < bestD) {
      bestD = dist;
      best = k;
    }
  }
  return best;
}

/**
 * `var(--indicator-N)` for a slot's value; for any other stored colour, the
 * nearest design-system colour `var(--ind-<key>-b)` (never a new colour); null
 * for nothing usable.
 */
export function indicatorColor(stored: unknown): string | null {
  const slot = slotOf(stored);
  if (slot) return `var(--indicator-${slot})`;
  const hex = normalizeHex(stored);
  return hex ? `var(--ind-${nearestDs(hex)}-b)` : null;
}

/** The filled form: the slot's gradient, or the nearest design-system colour's gradient. */
export function indicatorGradient(stored: unknown): string | null {
  const slot = slotOf(stored);
  if (slot) return `var(--indicator-grad-${slot})`;
  const hex = normalizeHex(stored);
  if (!hex) return null;
  const k = nearestDs(hex);
  return `linear-gradient(180deg, var(--ind-${k}-a) 0%, var(--ind-${k}-b) 100%)`;
}

// ── Checking what an owner typed ────────────────────────────────────────────

const HEX = /^#[0-9a-f]{6}$/;

export type Checked<T> = { ok: true; value: T } | { ok: false; error: string };

/** `#rgb` and `#rrggbb`, any case, becomes lowercase `#rrggbb`. Anything else is refused. */
export function normalizeHex(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const s = raw.trim().toLowerCase();
  if (HEX.test(s)) return s;
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(s);
  return short ? `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}` : null;
}

/** A label's whitespace, control characters and length, the way every other name in the console is cleaned. */
export function cleanLabel(raw: unknown): string {
  return typeof raw === "string" ? raw.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() : "";
}

/**
 * One slot's label as chosen in the settings form. The colour argument is
 * accepted for v2 callers and IGNORED: slot colours are fixed, so the result
 * always carries `customHex: null`.
 *
 * An empty label, or the slot's own default, means "no override" (null), so the
 * row is deleted rather than stored and "Reset to default" and "typed the
 * default back in" are the same thing.
 */
export function checkIndicatorInput(slot: IndicatorSlot, rawHex: unknown, rawLabel: unknown): Checked<IndicatorOverride> {
  void rawHex;
  const def = INDICATOR_DEFAULTS[slot - 1];
  const label = cleanLabel(rawLabel);
  if (label.length > LABEL_MAX) return { ok: false, error: `Colour ${slot}: a label can be at most ${LABEL_MAX} characters.` };
  const customLabel = label && label !== def.meaning ? label : null;
  return { ok: true, value: { slot, customHex: null, customLabel } };
}

/** Lightness range (OKLCH L, 0..1) in which a colour reads on white and on near-black. */
export const VISIBLE = { min: 0.4, max: 0.95 } as const;

// ── Colour maths (used by the helpers above and by tests/tooling) ───────────

export interface Oklch {
  L: number;
  C: number;
  /** Degrees, 0..360. Meaningless when C is near zero (a grey). */
  h: number;
}

const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** Read `#rrggbb` or `oklch(L% C H)`. */
export function toOklch(color: string): Oklch {
  const ok = /^oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(color);
  if (ok) return { L: Number(ok[1]) / 100, C: Number(ok[2]), h: Number(ok[3]) };
  const hex = normalizeHex(color);
  if (!hex) throw new Error(`Not a colour this system reads: ${color}`);
  const r = lin(parseInt(hex.slice(1, 3), 16) / 255);
  const g = lin(parseInt(hex.slice(3, 5), 16) / 255);
  const b = lin(parseInt(hex.slice(5, 7), 16) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    C: Math.hypot(a, bb),
    h: ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360,
  };
}

/** sRGB channels 0..1, clipped to the gamut. */
function toRgb(color: Oklch | string): [number, number, number] {
  const { L, C, h } = typeof color === "string" ? toOklch(color) : color;
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return rgb.map((c) => Math.min(1, Math.max(0, gam(c)))) as [number, number, number];
}

/** `#rrggbb` for an OKLCH colour, clipped to sRGB. */
export function fromOklch(color: Oklch): string {
  return `#${toRgb(color)
    .map((c) => Math.round(c * 255).toString(16).padStart(2, "0"))
    .join("")}`;
}

function luminance(color: string): number {
  const [r, g, b] = toRgb(color).map(lin) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.x contrast ratio, 1..21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Text on the accent fill: the design system's `--accent-fg` (deep seafoam),
 * or white where that would read better (it never does on seafoam).
 */
export const ON_ACCENT = { dark: ACCENT.fg, light: "#ffffff" } as const;
export function onAccent(slug: AccentSlug): string {
  const { top, bottom } = ACCENTS[slug];
  const dark = Math.min(contrast(top, ON_ACCENT.dark), contrast(bottom, ON_ACCENT.dark));
  const light = Math.min(contrast(top, ON_ACCENT.light), contrast(bottom, ON_ACCENT.light));
  return dark >= light ? ON_ACCENT.dark : ON_ACCENT.light;
}

/** Shortest distance between two hues, in degrees (0..180). */
export function hueDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return Math.min(d, 360 - d);
}

/** Below this chroma a colour is a grey, and its hue is noise. */
export const GREY_CHROMA = 0.05;

/**
 * Every accent whose hue is within `within` degrees of a colour, nearest first.
 * With one accent this answers every slug or none; kept for v2 tooling.
 */
export function accentsNearHue(color: string, within: number): Array<{ slug: AccentSlug; degrees: number }> {
  const c = toOklch(color);
  if (c.C < GREY_CHROMA) return [];
  const near: Array<{ slug: AccentSlug; degrees: number }> = [];
  for (const slug of Object.keys(ACCENTS) as AccentSlug[]) {
    const a = toOklch(ACCENTS[slug].bottom);
    if (a.C < GREY_CHROMA) continue;
    const degrees = hueDistance(c.h, a.h);
    if (degrees <= within) near.push({ slug, degrees });
  }
  return near.sort((x, y) => x.degrees - y.degrees);
}
