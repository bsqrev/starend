import * as React from "react";
import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-20 w-full rounded-[3px] border border-ev-input bg-ev-subtle px-3 py-2.5 text-[14px] text-ev-fg outline-none transition-colors",
        "placeholder:text-ev-faint focus:border-ev-fg focus:bg-ev-surface",
        "disabled:cursor-not-allowed disabled:bg-ev-fill disabled:text-ev-faint",
        "aria-invalid:border-ev-danger",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
