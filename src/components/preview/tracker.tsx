"use client";

import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { HEARTBEAT_MS, type TrackableEvent } from "@/lib/analytics";

type Track = (event: TrackableEvent) => void;

const TrackerContext = createContext<Track>(() => {});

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

/**
 * Opens a visit, reports time on page and scroll depth, and gives children a
 * `track` function for interactions. Events that happen before the visit id
 * arrives are queued (up to 20) and sent once it does.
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

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let activeMs = 0;
    let visibleSince: number | null = document.visibilityState === "visible" ? performance.now() : null;
    let maxScrollPct = 0;

    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
    })
      .then((res) => res.json())
      .then((res: { viewId?: string }) => {
        if (cancelled || !res.viewId) return;
        viewIdRef.current = res.viewId;
        for (const event of queueRef.current) send("/api/track/event", { ...event, viewId: res.viewId });
        queueRef.current = [];
      })
      .catch(() => {});

    const addVisibleTime = () => {
      if (visibleSince === null) return;
      const now = performance.now();
      activeMs += now - visibleSince;
      visibleSince = document.visibilityState === "visible" ? now : null;
    };

    const ping = () => {
      addVisibleTime();
      const viewId = viewIdRef.current;
      if (viewId) send("/api/track/ping", { viewId, activeMs: Math.round(activeMs), maxScrollPct });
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
      }
    };

    onScroll();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") ping();
    }, HEARTBEAT_MS);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", ping);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", ping);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [enabled, slug]);

  const track = useCallback<Track>(
    (event) => {
      if (!enabled) return;
      const viewId = viewIdRef.current;
      if (viewId) send("/api/track/event", { ...event, viewId });
      else if (queueRef.current.length < 20) queueRef.current.push(event);
    },
    [enabled],
  );

  return <TrackerContext.Provider value={track}>{children}</TrackerContext.Provider>;
}
