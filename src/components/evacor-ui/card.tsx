// Panel and Card: the system's two boxes in Tailwind, drawn exactly as `.ev-panel`
// and `.ev-card`: a silver rim for a border and a hairline highlight along the top;
// transparent glass in the Brand theme.
//
//   <Panel>...</Panel>                     the outer box of a page section (padding 26 28 28)
//   <Panel as="section">...</Panel>        the same box on another element
//   <Card>...</Card>                       the weaker inner box (padding 20 22 22)
//   <Card interactive>...</Card>           a clickable card: lifts 2px under a pointer
//   <a className={cardClasses({ interactive: true })} href="...">   a card that is a link
//
// No box in a box: a Panel inside a Panel or a dialog, or a Card inside a dialog, draws
// no second frame (it keeps its padding and layout). In Brand, a Card inside a Panel drops
// its fill. Both rules also hold next to the old recipes (.ev-panel, .ev-dialog).
// The shell's nav groups and workspace card are Cards (nav.tsx NavGroup).
import type { HTMLAttributes } from 'react';
import { cn } from './cn';

// Tailwind reads class names from the source, so every class is written out in full.

/** What the two boxes share. Brand's glass sits at the class's own weight (`:where`), so
 * the nesting rules, one selector heavier, win over it, as they do in tokens.css. */
const box = cn(
  'rounded-[var(--r-panel)] border border-solid border-transparent [box-shadow:inset_0_1px_0_var(--rim-hi)]',
  'bg-origin-border [background-clip:padding-box,border-box]',
  '[:where([data-theme=brand])_&]:border-bd-panel [:where([data-theme=brand])_&]:bg-surface [:where([data-theme=brand])_&]:bg-none',
  '[:where([data-theme=brand])_&]:[backdrop-filter:var(--glass)]',
);

export const panelClasses = cn(
  box,
  'bg-[image:linear-gradient(var(--surface),var(--surface)),var(--rim)] px-7 pt-[26px] pb-7',
  '[transition:box-shadow_var(--dur-2)_var(--ease),border-color_var(--dur-2)_var(--ease),background-color_var(--dur-3)_var(--ease-soft)]',
  // Inside a panel or a dialog: no second frame.
  '[:is(.ev-panel,[data-slot=panel],.ev-dialog,[role=dialog],[role=alertdialog])_&]:border-transparent',
  '[:is(.ev-panel,[data-slot=panel],.ev-dialog,[role=dialog],[role=alertdialog])_&]:bg-transparent',
  '[:is(.ev-panel,[data-slot=panel],.ev-dialog,[role=dialog],[role=alertdialog])_&]:bg-none',
  '[:is(.ev-panel,[data-slot=panel],.ev-dialog,[role=dialog],[role=alertdialog])_&]:[backdrop-filter:none]',
);

export type PanelProps = HTMLAttributes<HTMLElement> & {
  /** The element to draw: a `div` unless the panel is a page section. */
  as?: 'div' | 'section' | 'article' | 'aside' | 'header' | 'form';
};

export function Panel({ as: Tag = 'div', className, ...props }: PanelProps) {
  return <Tag data-slot="panel" className={cn(panelClasses, className)} {...props} />;
}

/** The classes of a card, for another element (a link, a button). */
export function cardClasses({ interactive = false }: { interactive?: boolean } = {}): string {
  return cn(
    box,
    'bg-[image:linear-gradient(var(--surface),var(--surface)),var(--rim-inner)] px-[22px] pt-5 pb-[22px]',
    '[transition:transform_var(--dur-2)_var(--ease),translate_var(--dur-2)_var(--ease),box-shadow_var(--dur-2)_var(--ease)]',
    // Brand: a card on a panel is the panel's glass, not a second layer of it.
    '[[data-theme=brand]_:is(.ev-panel,[data-slot=panel])_&]:bg-transparent',
    // Inside a dialog: no second frame.
    '[:is(.ev-dialog,[role=dialog],[role=alertdialog])_&]:border-transparent',
    '[:is(.ev-dialog,[role=dialog],[role=alertdialog])_&]:bg-transparent',
    '[:is(.ev-dialog,[role=dialog],[role=alertdialog])_&]:bg-none',
    '[:is(.ev-dialog,[role=dialog],[role=alertdialog])_&]:[backdrop-filter:none]',
    interactive && 'hover:-translate-y-0.5',
  );
}

export type CardProps = HTMLAttributes<HTMLDivElement> & {
  /** A card that opens something: it lifts 2px under a pointer. */
  interactive?: boolean;
};

export function Card({ className, interactive, ...props }: CardProps) {
  return <div data-slot="card" className={cn(cardClasses({ interactive }), className)} {...props} />;
}
