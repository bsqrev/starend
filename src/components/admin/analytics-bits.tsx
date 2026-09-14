import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { RANGES, type RangeKey, type VisitEventSummary } from "@/lib/analytics";
import { cn } from "@/lib/utils";

export function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[8px] border border-ev-panel bg-ev-surface px-5 py-4">
      <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ev-muted">{label}</p>
      <p className="mt-2 text-[24px] font-medium tabular-nums tracking-[-0.02em] text-ev-fg">{value}</p>
      {hint && <p className="mt-1 text-[12.5px] text-ev-muted">{hint}</p>}
    </div>
  );
}

export function RangeTabs({ current, basePath }: { current: RangeKey; basePath: string }) {
  return (
    <div role="tablist" aria-label="Time period" className="inline-flex rounded-[4px] border border-ev-panel bg-ev-surface p-0.5 text-[13px]">
      {RANGES.map((range) => {
        const active = range.key === current;
        return (
          <Link
            key={range.key}
            role="tab"
            aria-selected={active}
            href={`${basePath}?range=${range.key}`}
            className={cn(
              "rounded-[3px] px-3 py-1.5 transition-colors",
              active ? "bg-ev-fill font-medium text-ev-fg" : "text-ev-muted hover:text-ev-fg",
            )}
          >
            {range.label}
          </Link>
        );
      })}
    </div>
  );
}

const DEVICE_LABEL: Record<string, string> = { phone: "Phone", tablet: "Tablet", desktop: "Desktop" };

export function deviceLabel(device: string | null | undefined): string {
  return DEVICE_LABEL[device ?? ""] ?? "Unknown";
}

/** Badges for what a visit did. Clicking Book is the only one that wants attention. */
export function VisitActivity({ summary }: { summary: VisitEventSummary }) {
  const items: { key: string; label: string; emphasis?: boolean }[] = [];
  if (summary.clickedCta) items.push({ key: "cta", label: "Clicked Book", emphasis: true });
  if (summary.rebuildClicks > 0) {
    items.push({ key: "rebuild", label: `${summary.rebuildClicks} click${summary.rebuildClicks === 1 ? "" : "s"} on our rebuild` });
  } else if (summary.triedOurSite) {
    items.push({ key: "ours", label: "Tried our rebuild" });
  }
  if (summary.triedTheirSite) items.push({ key: "theirs", label: "Tried their site" });
  if (summary.dividerMoves > 0) items.push({ key: "divider", label: "Moved the divider" });
  if (summary.viewedOnPhoneMode) items.push({ key: "phone", label: "Phone view" });
  if (summary.openedFullPreview) items.push({ key: "full-preview", label: "Opened full preview" });

  if (items.length === 0) return <span className="text-ev-faint">Viewed only</span>;
  return (
    <span className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <Badge key={item.key} variant={item.emphasis ? "emphasis" : "neutral"}>
          {item.label}
        </Badge>
      ))}
    </span>
  );
}
