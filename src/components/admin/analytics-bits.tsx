import Link from "next/link";
import { buttonVariants } from "@/components/evacor-ui/button";
import { Status } from "@/components/evacor-ui/status";
import { RANGES, type RangeKey, type VisitEventSummary } from "@/lib/analytics";

/** The time-period switch. Monochrome: the chosen period is the secondary button, the others are ghosts. */
export function RangeTabs({ current, basePath }: { current: RangeKey; basePath: string }) {
  return (
    <div role="tablist" aria-label="Time period" className="flex flex-wrap items-center gap-1">
      {RANGES.map((range) => {
        const active = range.key === current;
        return (
          <Link
            key={range.key}
            role="tab"
            aria-selected={active}
            href={`${basePath}?range=${range.key}`}
            className={buttonVariants({ variant: active ? "secondary" : "ghost", size: "sm" })}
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

/** Pills for what a visit did. Clicking Book is the only one that wants attention (mint); the rest are plain. */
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

  if (items.length === 0) return <span className="text-t-faint">Viewed only</span>;
  return (
    <span className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <Status key={item.key} tone={item.emphasis ? "mint" : "slate"}>
          {item.label}
        </Status>
      ))}
    </span>
  );
}
