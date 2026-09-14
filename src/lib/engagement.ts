// How interested a lead is, from their visits to the preview page. Shared by the
// dashboard and the preview's Engagement tab.
// Only relative imports: compiled into the plain-node test build.

export type Heat = "hot" | "warm" | "cold" | "unopened";

export type EngagementTotals = {
  visits: number;
  /** Distinct browsers (anonymous id in localStorage). */
  visitors: number;
  activeMs: number;
  /** Deepest scroll across visits, 0–100. */
  maxScroll: number;
  ctaClicks: number;
  /** Times they clicked into either live site inside the side-by-side. */
  siteInteractions: number;
};

export const HOT_ACTIVE_MS = 3 * 60_000;
export const HOT_RETURNING_ACTIVE_MS = 2 * 60_000;
export const WARM_ACTIVE_MS = 45_000;

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return seconds ? `${minutes}m ${seconds}s` : `${minutes}m`;
  return `${seconds}s`;
}

/** The rules are deliberately few, so the reason shown next to the badge explains the level fully. */
export function heatOf(t: EngagementTotals): { heat: Heat; reason: string } {
  if (t.visits === 0) return { heat: "unopened", reason: "Not opened yet" };
  const time = formatDuration(t.activeMs);

  if (t.ctaClicks > 0) {
    return { heat: "hot", reason: `Clicked the booking link${t.ctaClicks > 1 ? ` ${t.ctaClicks} times` : ""}` };
  }
  if (t.visits >= 2 && t.activeMs >= HOT_RETURNING_ACTIVE_MS) {
    return { heat: "hot", reason: `Opened ${t.visits} times, ${time} on the page` };
  }
  if (t.activeMs >= HOT_ACTIVE_MS) return { heat: "hot", reason: `${time} on the page` };

  if (t.siteInteractions > 0) return { heat: "warm", reason: "Clicked around inside the sites" };
  if (t.activeMs >= WARM_ACTIVE_MS) return { heat: "warm", reason: `${time} on the page` };
  if (t.maxScroll >= 60) return { heat: "warm", reason: `Scrolled ${t.maxScroll}% of the page` };

  return { heat: "cold", reason: `Opened, left after ${time}` };
}

export type Device = "phone" | "tablet" | "desktop";

export function deviceFromUserAgent(userAgent: string | null | undefined): Device {
  const ua = userAgent ?? "";
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return "tablet";
  if (/iPhone|iPod|Mobile/i.test(ua)) return "phone";
  return "desktop";
}
