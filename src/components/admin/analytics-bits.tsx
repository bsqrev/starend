import Link from "next/link";
import { buttonVariants } from "@/components/evacor-ui/button";
import { Status } from "@/components/evacor-ui/status";
import { RANGES, type RangeKey, type VisitEventSummary } from "@/lib/analytics";
import { locationLabel } from "@/lib/visitor-geo";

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

type VisitPlace = { city: string | null; region: string | null; country: string | null; network: string | null; ipAddress: string | null };

/** Where a visit came from: "City, Country", with the network (a company name when it's an office) and IP underneath. */
export function VisitLocation({ visit, showIp = false }: { visit: VisitPlace; showIp?: boolean }) {
  const place = locationLabel(visit);
  const detail = [visit.network, showIp ? visit.ipAddress : null].filter(Boolean).join(" · ");
  if (!place && !detail) return <span className="text-t-faint">-</span>;
  return (
    <div className="flex flex-col">
      <span className="text-t-body">{place || "Unknown location"}</span>
      {detail && <span className="text-[12px] text-t-meta">{detail}</span>}
    </div>
  );
}

/** Pills for what a visit did. Clicking Book and starting to pick a time are the ones that want attention (mint); the rest are plain. */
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
  if (summary.startedBooking) items.push({ key: "booking", label: "Started picking a time", emphasis: true });
  if (summary.faqsOpened > 0) items.push({ key: "faq", label: `Opened ${summary.faqsOpened} FAQ${summary.faqsOpened === 1 ? "" : "s"}` });
  if (summary.copiedText) items.push({ key: "copied", label: "Copied text" });
  if (summary.usedBrowserTools) items.push({ key: "tools", label: "Searched, saved or printed" });
  if (summary.reRead) items.push({ key: "re-read", label: "Went back to re-read" });
  if (summary.tabSwitches > 0) items.push({ key: "tabs", label: `Switched tabs ${summary.tabSwitches} time${summary.tabSwitches === 1 ? "" : "s"}` });
  if (summary.rageClicks > 0) items.push({ key: "rage", label: "Clicked repeatedly on one spot" });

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
