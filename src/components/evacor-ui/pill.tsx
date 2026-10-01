// Pill: the neutral status pill, drawn exactly as `.ev-pill` (a code, a count, a plain
// category: anything whose colour means nothing). `emphasis` is the one to notice.
//
//   <Pill>Active</Pill>   <Pill emphasis>Owner</Pill>
import type { HTMLAttributes } from 'react';
import { cn } from './cn';

export function pillClasses({ emphasis = false }: { emphasis?: boolean } = {}): string {
  return cn(
    'inline-block rounded-(--r) bg-fill2 px-2.5 py-[5px] text-[13px] font-medium tracking-[-.01em] text-t-muted',
    emphasis && 'bg-fill1 text-t1',
  );
}

export type PillProps = HTMLAttributes<HTMLSpanElement> & { emphasis?: boolean };

export function Pill({ className, emphasis, ...props }: PillProps) {
  return <span className={cn(pillClasses({ emphasis }), className)} {...props} />;
}
