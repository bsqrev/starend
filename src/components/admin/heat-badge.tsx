import type { Heat } from "@/lib/analytics";
import { Status } from "@/components/evacor-ui/status";

const LABELS: Record<Heat, string> = { hot: "Hot", warm: "Warm", cold: "Cold", unopened: "Not opened" };

// Interest, as a status pill. The words carry the meaning; the indicator colour only helps find it.
const TONES: Record<Heat, "crimson" | "coral" | "sky" | "slate"> = {
  hot: "crimson",
  warm: "coral",
  cold: "sky",
  unopened: "slate",
};

export function HeatBadge({ heat, reason, className }: { heat: Heat; reason?: string; className?: string }) {
  return (
    <Status tone={TONES[heat]} title={reason} className={className}>
      {LABELS[heat]}
    </Status>
  );
}
