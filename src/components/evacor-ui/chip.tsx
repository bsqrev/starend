// Chip: a short live status with an ink dot ("3 open", "1 event live"), drawn exactly as
// `.ev-chip`. The hero carries one (Hero `chip`).
//
//   <Chip>2 events live</Chip>
import type { HTMLAttributes } from 'react';
import { cn } from './cn';

export const chipClasses = cn(
  'inline-flex shrink-0 items-center gap-1.5 rounded-(--r) bg-muted px-2.5 py-[5px] text-[12px] font-medium text-t-nav',
  'before:size-1.5 before:rounded-full before:bg-t1',
);

export function Chip({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn(chipClasses, className)} {...props} />;
}
