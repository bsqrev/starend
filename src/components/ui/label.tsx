import * as React from "react";
import { cn } from "@/lib/utils";

interface LabelProps extends React.ComponentProps<"label"> {
  required?: boolean;
}

/** Every input gets a label — no placeholder-only fields. */
function Label({ className, required, children, ...props }: LabelProps) {
  return (
    <label
      data-slot="label"
      className={cn("flex select-none items-center gap-1 text-[13px] font-medium text-ev-fg", className)}
      {...props}
    >
      {children}
      {required && (
        <span className="text-ev-danger" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

export { Label };
