// Status: the glass pill, drawn exactly as `.ev-status`. The words are the status; the
// indicator colour only helps a reader find it. Slate (no colour meaning) by default.
//
//   <Status tone="mint">Paid</Status>   <Status tone="coral">Due</Status>   <Status>Draft</Status>
//
// Status table: Open / Live sky, Approved mint, Paid periwinkle, Review coral,
// Overdue crimson, Pending / Draft slate. Never on buttons, links or surfaces.
import type { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './cn';

const statusClasses = cva(
  [
    'inline-flex items-center gap-[5px] rounded-full border border-solid px-2 py-[3px] whitespace-nowrap',
    'text-[11px] font-medium tracking-[.01em] text-(--ind-b)',
    'border-[color-mix(in_srgb,var(--ind-b)_12%,transparent)]',
    'bg-[image:linear-gradient(180deg,color-mix(in_srgb,var(--ind-a)_10%,transparent),color-mix(in_srgb,var(--ind-b)_6%,transparent))]',
  ],
  {
    variants: {
      tone: {
        slate: '[--ind-a:var(--ind-slate-a)] [--ind-b:var(--ind-slate-b)]',
        mint: '[--ind-a:var(--ind-mint-a)] [--ind-b:var(--ind-mint-b)]',
        sky: '[--ind-a:var(--ind-sky-a)] [--ind-b:var(--ind-sky-b)]',
        periwinkle: '[--ind-a:var(--ind-periwinkle-a)] [--ind-b:var(--ind-periwinkle-b)]',
        crimson: '[--ind-a:var(--ind-crimson-a)] [--ind-b:var(--ind-crimson-b)]',
        coral: '[--ind-a:var(--ind-coral-a)] [--ind-b:var(--ind-coral-b)]',
      },
    },
    defaultVariants: { tone: 'slate' },
  },
);

/** The classes of a status pill of this tone, for another element. */
export function statusVariants(props?: VariantProps<typeof statusClasses>): string {
  return cn(statusClasses(props));
}

export type StatusProps = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof statusClasses>;

export function Status({ className, tone, ...props }: StatusProps) {
  return <span className={cn(statusVariants({ tone }), className)} {...props} />;
}
