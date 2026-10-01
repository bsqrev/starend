// Badge: the count badge, drawn exactly as `.ev-badge`: an ink dot and a short count.
//
//   <Badge>12 new</Badge>
import type { HTMLAttributes } from 'react';
import { cn } from './cn';

export const badgeClasses = cn(
  'inline-flex items-center gap-2 rounded-(--r) bg-muted px-3.5 py-[7px] text-[14px] font-medium text-t-nav',
  'before:size-[7px] before:rounded-full before:bg-t1',
);

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn(badgeClasses, className)} {...props} />;
}
