import { Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/evacor-ui/button";
import { cn } from "@/components/evacor-ui/cn";

/**
 * The system's Button with a pending state: a spinner before the label, disabled and
 * aria-busy while `loading`. Icons inside are sized and spaced here (layout only).
 */
export function BusyButton({
  loading = false,
  disabled,
  className,
  children,
  ...props
}: ButtonProps & { loading?: boolean }) {
  return (
    <Button
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn("inline-flex items-center justify-center gap-2 whitespace-nowrap [&_svg]:size-4 [&_svg]:shrink-0", className)}
      {...props}
    >
      {loading && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </Button>
  );
}
