// Row: a list row, drawn exactly as `.ev-row`. It keeps a constant 10px inset (and
// bleeds 10px past its column on each side), so only its background ever animates.
// Selected with `aria-selected` (a listbox option) or `selected`.
//
//   <div role="listbox">
//     <Row role="option" aria-selected>Acme Ltd</Row>
//     <Row role="option">Northwind</Row>
//   </div>
import type { HTMLAttributes } from 'react';
import { cn } from './cn';

export const rowClasses = cn(
  '-mx-2.5 flex cursor-pointer items-center gap-3 rounded-(--r) border-b border-solid border-fill3 px-2.5 py-3',
  'transition-[background] duration-(--dur-2) ease-(--ease) last:border-b-0 hover:bg-fill1',
  'aria-selected:border-b-transparent aria-selected:bg-fill1',
);

export type RowProps = HTMLAttributes<HTMLDivElement> & {
  /** Shorthand for `aria-selected`. */
  selected?: boolean;
};

export function Row({ className, selected, 'aria-selected': ariaSelected, ...props }: RowProps) {
  return <div className={cn(rowClasses, className)} aria-selected={selected ?? ariaSelected} {...props} />;
}
