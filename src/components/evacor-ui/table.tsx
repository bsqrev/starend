// Table: the system's data table, drawn exactly as `.ev-table`: small uppercase-spaced
// headers over one rule, dashed row dividers, no fills. Give a numeric column's cells
// the class `num` (right-aligned, tabular figures, 500). Put a wide table in a flush
// panel (SuitePanel `flush`) so it scrolls inside it.
//
//   <Table>
//     <thead><tr><th>Customer</th><th className="num">Amount</th></tr></thead>
//     <tbody><tr><td>Acme Ltd</td><td className="num">12,500</td></tr></tbody>
//   </Table>
import type { TableHTMLAttributes } from 'react';
import { cn } from './cn';

export const tableClasses = cn(
  'w-full border-collapse',
  '[&_th]:border-b [&_th]:border-solid [&_th]:border-bd-panel [&_th]:pt-0 [&_th]:pr-3.5 [&_th]:pb-2.5 [&_th]:pl-0 [&_th]:text-left',
  '[&_th]:text-[11px] [&_th]:font-medium [&_th]:tracking-[.12em] [&_th]:text-t-faint',
  '[&_td]:border-b [&_td]:border-dashed [&_td]:border-bd-dash [&_td]:py-[13px] [&_td]:pr-3.5 [&_td]:pl-0 [&_td]:text-[14px]',
  '[&_tr:last-child_td]:border-b-0',
  '[&_.num]:text-right [&_.num]:font-medium [&_.num]:tabular-nums',
);

export function Table({ className, ...props }: TableHTMLAttributes<HTMLTableElement>) {
  return <table className={cn(tableClasses, className)} {...props} />;
}
