import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// Two treatments only, per the design system: emphasis for a state that wants
// attention, neutral for one that is merely true.
const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[3px] px-2 py-[3px] text-[12px] font-medium",
  {
    variants: {
      variant: {
        emphasis: "bg-ev-btn text-ev-btn-fg",
        neutral: "bg-ev-fill text-ev-muted",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
