"use client";

import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { HEARTBEAT_MS, type SectionMs, type TrackableEvent } from "@/lib/analytics";
import { isSectionKey, type SectionKey } from "@/lib/sections";

type Track = (event: TrackableEvent) => void;

const TrackerContext = createContext<Track>(() => {});

/** How often the visible section is sampled for time per section. */
const SECTION_TICK_MS = 1000;

/** No-op outside a tracked preview (the admin's draft view), so components can call it unconditionally. */
export function useTrack(): Track {
  return useContext(TrackerContext);
}

/** sendBeacon survives the page closing or navigating to the booking link; fetch keepalive is the fallback. */
function send(path: string, body: unknown) {
  const payload = JSON.stringify(body);
  try {
    if (navigator.sendBeacon?.(path, new Blob([payload], { type: "text/plain" }))) return;
  } catch {
    // fall through
  }
  fetch(path, { method: "POST", body: payload, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(() => {});
}

/** Anonymous id kept in this browser, so a lead who comes back shows as returning. */
function browserVisitorId(): string | undefined {
  try {
    const key = "bsq-visitor";
    const existing = localStorage.getItem(key);
    if (existing) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem(key, id);
    return id;
  } catch {
    return undefined;
  }
}

/** The [data-section] block with the most pixels on screen. */
function sectionOnScreen(): SectionKey | null {
  let best: SectionKey | null = null;
  let bestPx = 0;
  for (const el of document.querySelectorAll<HTMLElement>("[data-section]")) {
    const key = el.dataset.section ?? "";
    if (!isSectionKey(key)) continue;
    const rect = el.getBoundingClientRect();
    const px = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
    if (px > bestPx) {
      bestPx = px;
      best = key;
    }
  }
  return best;
}

/**
 * Opens a visit, reports time on page, scroll depth and time per section, and
 * gives children a `track` function for interactions. Events that happen before
 * the visit id arrives are queued (up to 20) and sent once it does.
 */
export default function PreviewTracker({
  slug,
  enabled,
  children,
}: {
  slug: string;
  enabled: boolean;
  children: React.ReactNode;
}) {
  const viewIdRef = useRef<string | null>(null);
  const queueRef = useRef<TrackableEvent[]>([]);

  const track = useCallback<Track>(
    (event) => {
      if (!enabled) return;
      const viewId = viewIdRef.current;
      if (viewId) send("/api/track/event", { ...event, viewId });
      else if (queueRef.current.length < 20) queueRef.current.push(event);
    },
    [enabled],
  );

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let activeMs = 0;
    let visibleSince: number | null = document.visibilityState === "visible" ? performance.now() : null;
    let maxScrollPct = 0;
    let section: SectionKey | null = null;
    let lastTick = performance.now();
    const sectionMs: Record<string, number> = {};
    const seen = new Set<SectionKey>();

    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, visitorId: browserVisitorId() }),
    })
      .then((res) => res.json())
      .then((res: { viewId?: string }) => {
        if (cancelled || !res.viewId) return;
        viewIdRef.current = res.viewId;
        for (const event of queueRef.current) send("/api/track/event", { ...event, viewId: res.viewId });
        queueRef.current = [];
      })
      .catch(() => {});

    // Credits the time since the last tick to the section that was on screen, then looks again.
    const tickSection = () => {
      const now = performance.now();
      if (document.visibilityState === "visible" && section) sectionMs[section] = (sectionMs[section] ?? 0) + (now - lastTick);
      lastTick = now;
      section = sectionOnScreen();
      if (section && !seen.has(section)) {
        seen.add(section);
        track({ type: "SECTION_VIEW", data: { section } });
      }
    };

    const addVisibleTime = () => {
      if (visibleSince === null) return;
      const now = performance.now();
      activeMs += now - visibleSince;
      visibleSince = document.visibilityState === "visible" ? now : null;
    };

    const ping = () => {
      tickSection();
      addVisibleTime();
      const viewId = viewIdRef.current;
      if (!viewId) return;
      const rounded: SectionMs = {};
      for (const [key, ms] of Object.entries(sectionMs)) if (isSectionKey(key)) rounded[key] = Math.round(ms);
      send("/api/track/ping", { viewId, activeMs: Math.round(activeMs), maxScrollPct, section, sectionMs: rounded });
    };

    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const pct = scrollable <= 0 ? 100 : Math.round((window.scrollY / scrollable) * 100);
      maxScrollPct = Math.max(maxScrollPct, Math.min(100, pct));
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        ping();
        visibleSince = null;
      } else {
        visibleSince = performance.now();
        // Time away isn't section time.
        lastTick = performance.now();
      }
    };

    onScroll();
    tickSection();
    const heartbeat = window.setInterval(() => {
      if (document.visibilityState === "visible") ping();
    }, HEARTBEAT_MS);
    const sectionTimer = window.setInterval(tickSection, SECTION_TICK_MS);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", ping);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(heartbeat);
      window.clearInterval(sectionTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", ping);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [enabled, slug, track]);

  return <TrackerContext.Provider value={track}>{children}</TrackerContext.Provider>;
}
