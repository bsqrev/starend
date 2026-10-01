// Skeleton: loading, drawn exactly as `.ev-skeleton`: a quiet shimmer on --fill1, never a
// spinner in content. Size it with the text or box it stands in for.
//
//   <Skeleton className="h-3.5 w-[180px]" />
import type { HTMLAttributes } from 'react';
import { cn } from './cn';

export const skeletonClasses = cn(
  'relative overflow-hidden rounded-(--r) bg-fill1',
  // The shimmer: the `eva-shimmer` keyframes in tokens.css (transform, never translate:
  // the keyframes animate transform, and the two would add up).
  'after:absolute after:inset-0 after:[transform:translateX(-100%)]',
  'after:bg-[image:linear-gradient(90deg,transparent,var(--fill3),transparent)]',
  'after:animate-[eva-shimmer_calc(var(--dur-3)*4)_var(--ease-soft)_infinite]',
);

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn(skeletonClasses, className)} aria-hidden {...props} />;
}
