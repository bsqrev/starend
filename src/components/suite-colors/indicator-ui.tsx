"use client";

/**
 * suite-colors v3 · vendored from bsqagency/evacor-design-system (colors/).
 * Do not edit this copy: change the design system and release; the sync updates every app.
 *
 * The React side of the indicators. A product's server layout loads the
 * workspace's nine (load-indicators.ts) and wraps the app once:
 *
 *   <IndicatorsProvider indicators={indicators}>{children}</IndicatorsProvider>
 *
 * Below that, anything can draw a tag from a stored value (a slot's stored hex,
 * an old palette hex, or `indicator:N`, see color-system.ts slotOf) and read the
 * workspace's labels. The colours are fixed per slot (Design System v2); only the
 * labels come from the workspace. Presentation only.
 *
 * Drawn with Tailwind utilities (the app's Tailwind build picks this folder up), exactly
 * as the old `.ev-tag`, `.ev-dot` and picker recipes drew them. Self-contained on purpose:
 * this folder is also copied into packages inside apps, so it imports nothing from ui/.
 */

import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import {
  INDICATOR_DEFAULTS,
  INDICATOR_SLOTS,
  indicatorColor,
  indicatorCss,
  indicatorGradient,
  indicatorValue,
  resolveIndicators,
  slotOf,
  type Indicator,
  type IndicatorSlot,
} from "./color-system";

const IndicatorsContext = createContext<Indicator[]>(resolveIndicators([]));

/** Makes the workspace's labels available below it. (Colours are fixed; indicatorCss is empty in v3.) */
export function IndicatorsProvider({ indicators, children }: { indicators: Indicator[]; children: ReactNode }) {
  const css = indicatorCss(indicators);
  return (
    <IndicatorsContext.Provider value={indicators}>
      {css ? <style data-suite-indicators="">{css}</style> : null}
      {children}
    </IndicatorsContext.Provider>
  );
}

/** The workspace's nine, in slot order. The defaults outside a provider. */
export function useIndicators(): Indicator[] {
  return useContext(IndicatorsContext);
}

/** The workspace's label for a stored value's slot, or null for a colour outside the palette. */
export function useIndicatorLabel(stored: unknown): string | null {
  const indicators = useIndicators();
  const slot = slotOf(stored);
  return slot ? indicators[slot - 1].label : null;
}

/** The status treatments the design system documents. Glass is the default. */
export type IndicatorTagVariant = "glass" | "outline" | "dot" | "label" | "bar" | "tint";

const join = (...classes: (string | false | undefined)[]) => classes.filter(Boolean).join(" ");

/* Every tag: a 22px pill in the element's indicator (Slate when it carries none). Tailwind
   reads class names from the source, so each treatment is written out whole, and no two
   of a tag's classes set the same property. */
const TAG =
  "inline-flex h-[22px] max-w-full items-center gap-1.5 box-border whitespace-nowrap text-[12px] leading-none font-medium tracking-[-.01em] shadow-none " +
  "[--_ind:var(--indicator,var(--ind-slate-b))] [--_ind-top:var(--indicator-top,var(--ind-slate-a))] " +
  "[&>span]:min-w-0 [&>span]:overflow-hidden [&>span]:text-ellipsis";
/* The 6px dot the `dot` and `label` treatments lead with. */
const LEAD_DOT = "before:size-1.5 before:shrink-0 before:rounded-[var(--r-round,999px)] before:bg-(--_ind)";

const TAG_VARIANTS: Record<IndicatorTagVariant, string> = {
  /* The glass pill: text the base colour, a gradient of the light stop at 10% to the base at 6%, the base at 12% for the border. */
  glass:
    "rounded-[var(--r,3px)] border border-solid border-[color:color-mix(in_srgb,var(--_ind)_12%,transparent)] px-2 text-(--_ind) " +
    "bg-[image:linear-gradient(180deg,color-mix(in_srgb,var(--_ind-top)_10%,transparent),color-mix(in_srgb,var(--_ind)_6%,transparent))]",
  /* Outline: a ring in the colour, no fill. */
  outline:
    "rounded-[var(--r,3px)] border border-solid border-[color:color-mix(in_srgb,var(--_ind)_45%,transparent)] bg-transparent px-2 text-(--_ind)",
  /* Dot in pill: a neutral pill with a 6px dot in the colour. */
  dot: `rounded-[var(--r,3px)] border border-solid border-transparent bg-fill1 pr-2 pl-[7px] text-t-body ${LEAD_DOT}`,
  /* Dot + label: no pill at all. */
  label: `rounded-[var(--r,3px)] border-0 p-0 text-t-body ${LEAD_DOT}`,
  /* Left bar: a 2px bar in the colour on a neutral fill. */
  bar: "rounded-[0_var(--r,3px)_var(--r,3px)_0] border-0 border-l-2 border-solid border-l-(color:--_ind) bg-fill1 px-2 text-t-body",
  /* Tint: a flat 12% fill. */
  tint: "rounded-[var(--r,3px)] border border-solid border-transparent bg-[color:color-mix(in_srgb,var(--_ind)_12%,transparent)] px-2 text-(--_ind)",
};

/**
 * A coloured left edge for a card or a row (a child, not an inset shadow), in the
 * element's indicator: `<Card className={stripeClasses} style={indicatorVars(value)}>`.
 * The old `.ev-stripe`.
 */
export const stripeClasses =
  "relative before:pointer-events-none before:absolute before:inset-y-0 before:left-0 before:w-[3px] " +
  "before:rounded-ss-[inherit] before:rounded-es-[inherit] before:bg-[color:var(--indicator,transparent)]";

/**
 * A tag: the glass pill with words. `children` is the thing's own name (a label
 * called "VIP", a stage called "Won"); without it the tag shows the workspace's
 * label for the slot, for tags whose colour IS their meaning (priority, status).
 */
export function IndicatorTag({
  value,
  children,
  className,
  title,
  variant = "glass",
}: {
  value: unknown;
  children?: ReactNode;
  className?: string;
  title?: string;
  variant?: IndicatorTagVariant;
}) {
  const label = useIndicatorLabel(value);
  return (
    <span className={join(TAG, TAG_VARIANTS[variant], className)} style={indicatorVars(value)} title={title}>
      <span>{children ?? label ?? ""}</span>
    </span>
  );
}

/** The dot alone: a dropdown option, a dense cell. Decorative - put the words next to it. */
export function IndicatorDot({ value, className }: { value: unknown; className?: string }) {
  return (
    <span
      className={join(
        "inline-block size-2 shrink-0 rounded-[var(--r-round,999px)] bg-[color:var(--indicator,var(--t1))]",
        className,
      )}
      style={indicatorVars(value)}
      aria-hidden
    />
  );
}

/**
 * `style` for anything that carries an indicator: the solid colour, the light
 * stop and the gradient, for `stripeClasses`, the tags, the dots or the product's
 * own CSS. Always design-system colours: a slot's fixed colour, or the nearest of
 * the six for a colour stored before the palette.
 */
export function indicatorVars(value: unknown): CSSProperties | undefined {
  const color = indicatorColor(value);
  if (!color) return undefined;
  const slot = slotOf(value);
  const top = slot ? `var(--indicator-${slot}-top)` : color.replace(/-b\)$/, "-a)");
  return { "--indicator": color, "--indicator-top": top, "--indicator-grad": indicatorGradient(value) } as CSSProperties;
}

/* A slot's swatch: its fixed colour as a 22px dot; the chosen one ringed in ink. */
const SWATCH =
  "size-[22px] cursor-pointer rounded-[var(--r-round,999px)] border border-solid border-[color:color-mix(in_srgb,var(--indicator)_40%,transparent)] p-0 shadow-none " +
  "[background:var(--indicator-grad,var(--indicator))] transition-transform duration-(--dur-1,160ms) ease-(--ease,ease) " +
  "hover:scale-[1.08] active:scale-[.97] aria-checked:outline-2 aria-checked:outline-offset-2 aria-checked:outline-t1 aria-checked:outline-solid " +
  "aria-disabled:cursor-default aria-disabled:hover:scale-none";

/**
 * Choose one of the nine SLOTS for a record (a status, a label, a stage). There
 * is no free colour choice: each swatch is the slot's fixed design-system colour,
 * named by the workspace's label for it, so two slots that share a colour are
 * told apart by their words. `onChange` receives what to STORE (see
 * color-system.ts indicatorValue), so a product's existing colour column takes it
 * unchanged. With `name`, a hidden input carries it in a form.
 *
 * `readOnly` draws the swatches without a choice (a legend of the slots).
 */
export function IndicatorPicker({
  value,
  onChange,
  name,
  label = "Colour",
  readOnly = false,
}: {
  value: unknown;
  onChange?: (stored: string, slot: IndicatorSlot) => void;
  name?: string;
  label?: string;
  readOnly?: boolean;
}) {
  const indicators = useIndicators();
  const current = slotOf(value);
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label} aria-readonly={readOnly || undefined}>
      {name ? <input type="hidden" name={name} value={current ? indicatorValue(current) : typeof value === "string" ? value : ""} /> : null}
      {INDICATOR_SLOTS.map((slot) => {
        const words = indicators[slot - 1]?.label ?? INDICATOR_DEFAULTS[slot - 1].meaning;
        const title = `${words} (${INDICATOR_DEFAULTS[slot - 1].name})`;
        return (
          <button
            key={slot}
            type="button"
            role="radio"
            aria-checked={current === slot}
            aria-disabled={readOnly || undefined}
            aria-label={title}
            title={title}
            className={SWATCH}
            data-indicator={slot}
            onClick={readOnly ? undefined : () => onChange?.(indicatorValue(slot), slot)}
          />
        );
      })}
    </div>
  );
}
