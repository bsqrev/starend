import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// Evacor v1.3 buttons: ink primary with the system's one shadow, a bordered
// secondary, and a ghost. Destructive actions use `danger` — wording carries the
// warning, the fill stays neutral.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ev-fg/20 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "rounded-[4px] bg-ev-btn text-ev-btn-fg shadow-[0_2px_8px_rgba(0,0,0,0.14)] hover:bg-ev-btn-hover",
        outline: "rounded-[3px] border border-ev-chip bg-ev-subtle text-ev-fg hover:border-ev-fg",
        ghost: "rounded-[3px] text-ev-muted hover:bg-ev-hover hover:text-ev-fg",
        danger: "rounded-[3px] border border-ev-chip bg-ev-subtle text-ev-danger hover:border-ev-danger",
      },
      size: {
        default: "h-9 px-3",
        sm: "h-8 px-2.5",
        lg: "h-10 px-4",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Shows a spinner and disables the button. */
    loading?: boolean;
  };

function Button({ className, variant, size, loading = false, disabled, children, ...props }: ButtonProps) {
  return (
    <button
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Loader2 className="animate-spin" />}
      {children}
    </button>
  );
}

export { Button, buttonVariants };
