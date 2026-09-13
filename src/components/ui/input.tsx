import * as React from "react";
import { cn } from "@/lib/utils";

/** The `.ev-input` recipe: 1px input border on the subtle fill at 3px; the border goes to ink on focus. */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-10 w-full rounded-[3px] border border-ev-input bg-ev-subtle px-3 text-[14px] text-ev-fg outline-none transition-colors",
        "placeholder:text-ev-faint focus:border-ev-fg focus:bg-ev-surface",
        "disabled:cursor-not-allowed disabled:bg-ev-fill disabled:text-ev-faint",
        "aria-invalid:border-ev-danger",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
