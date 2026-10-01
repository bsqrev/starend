// Joins class names and lets a later Tailwind class win over an earlier one
// (shadcn/ui's `cn`). tailwind-merge is taught the design system's theme names,
// so `text-t1` (a colour) and `text-[15px]` (a size) are never mistaken for each
// other and dropped.
import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const COLORS = [
  'page',
  'surface',
  'raised',
  'subtle',
  'muted',
  'fill1',
  'fill2',
  'fill3',
  'selected',
  'sel',
  'scrim',
  'avatar',
  'avatar-fg',
  'bd-panel',
  'bd-inner',
  'bd-input',
  'bd-chip',
  'bd-rule',
  'bd-dash',
  'bd-active',
  't1',
  't-hover',
  't-body',
  't-nav',
  't-muted',
  't-sub',
  't3',
  't-icon',
  't-meta',
  't-faint',
  't-chev',
  'btn-bg',
  'btn-fg',
  'btn-hover',
  'accent',
  'accent-text',
  'accent-a',
  'accent-fg',
  'accent-hover',
  ...['mint', 'sky', 'periwinkle', 'crimson', 'coral', 'slate'].flatMap((c) => [
    `ind-${c}`,
    `ind-${c}-a`,
    `ind-${c}-b`,
  ]),
];

const twMerge = extendTailwindMerge({ extend: { theme: { color: COLORS } } });

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
