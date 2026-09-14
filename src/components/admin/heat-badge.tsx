import type { Heat } from "@/lib/engagement";
import { cn } from "@/lib/utils";

const LABELS: Record<Heat, string> = { hot: "Hot", warm: "Warm", cold: "Cold", unopened: "Not opened" };

const STYLES: Record<Heat, { badge: string; dot: string }> = {
  hot: { badge: "bg-ev-btn text-ev-btn-fg", dot: "bg-[#F87171]" },
  warm: { badge: "bg-ev-chip text-ev-fg", dot: "bg-[#F59E0B]" },
  cold: { badge: "bg-ev-fill text-ev-muted", dot: "bg-ev-faint" },
  unopened: { badge: "border border-dashed border-ev-chip text-ev-faint", dot: "hidden" },
};

export function HeatBadge({ heat, reason, className }: { heat: Heat; reason?: string; className?: string }) {
  return (
    <span
      title={reason}
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[3px] px-2 py-[3px] text-[12px] font-medium",
        STYLES[heat].badge,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", STYLES[heat].dot)} aria-hidden />
      {LABELS[heat]}
    </span>
  );
}
