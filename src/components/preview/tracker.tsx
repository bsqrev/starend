"use client";

import { useEffect } from "react";
import { isSectionKey, type SectionKey } from "@/lib/sections";
import { MAX_EVENTS_PER_BEAT, type SectionMs, type TrackEvent, type TrackEventType } from "@/lib/validation/track";
import { TRACK_EVENT, type TrackDetail } from "./track";

const TICK_MS = 1_000;
const BEAT_MS = 10_000;
/** No scroll, pointer or key activity for this long and the visitor counts as away. */
const IDLE_MS = 60_000;
/** Inside a cross-origin iframe we can't see activity, so focus there counts for this long. */
const IFRAME_IDLE_MS = 5 * 60_000;
/** A reload in the same tab within this window continues the visit. */
const RESUME_MS = 30 * 60_000;

type VisitState = {
  visitId: string;
  activeMs: number;
  maxScroll: number;
  sectionMs: SectionMs;
  seen: SectionKey[];
  lastBeat: number;
};

function sectionOf(el: Element | null): SectionKey | null {
  const key = el?.closest("[data-section]")?.getAttribute("data-section") ?? null;
  return key && isSectionKey(key) ? key : null;
}

function visitorId(): string {
  const key = "bsq-visitor";
  try {
    const existing = localStorage.getItem(key);
    if (existing) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem(key, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

/**
 * Engagement tracking for a published preview: active time, time per section, scroll
 * depth, where the visitor stopped, and what they clicked. Renders nothing.
 */
export default function Tracker({ slug }: { slug: string }) {
  useEffect(() => {
    const storageKey = `bsq-visit:${slug}`;
    let state: VisitState | null = null;
    let queue: TrackEvent[] = [];
    let current: SectionKey | null = null;
    let lastInteraction = Date.now();
    let iframeFocusAt = 0;
    let lastSiteEvent = { label: "", at: 0 };
    let inFlight = false;
    let stopped = false;
    let sentActiveMs = -1;

    const save = () => {
      try {
        if (state) sessionStorage.setItem(storageKey, JSON.stringify(state));
      } catch {}
    };

    const push = (type: TrackEventType, label: string | null, section: SectionKey | null) => {
      queue.push({ type, label: label ? label.slice(0, 80) : null, section, at: Date.now() });
    };

    const beatBody = (events: TrackEvent[]) =>
      state &&
      JSON.stringify({
        kind: "beat",
        visitId: state.visitId,
        activeMs: Math.round(state.activeMs),
        maxScroll: state.maxScroll,
        section: current,
        sectionMs: state.sectionMs,
        events,
      });

    async function send() {
      if (!state || inFlight || stopped) return;
      const events = queue.slice(0, MAX_EVENTS_PER_BEAT);
      const body = beatBody(events);
      if (!body) return;
      inFlight = true;
      try {
        const res = await fetch("/api/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        });
        if (res.ok) {
          queue = queue.slice(events.length);
          sentActiveMs = state.activeMs;
          state.lastBeat = Date.now();
          save();
        } else if (res.status === 404 || res.status === 400) {
          // Unpublished, or a stale visit id: start over on the next load.
          stopped = true;
          sessionStorage.removeItem(storageKey);
        }
      } catch {
        // Offline: events stay queued for the next beat.
      } finally {
        inFlight = false;
      }
    }

    /** Last report as the page hides or unloads. sendBeacon survives the unload; text/plain avoids a preflight. */
    function flush() {
      if (!state || stopped) return;
      const events = queue.splice(0, MAX_EVENTS_PER_BEAT);
      const body = beatBody(events);
      if (!body) return;
      const sent = navigator.sendBeacon?.("/api/track", new Blob([body], { type: "text/plain" }));
      if (!sent) void fetch("/api/track", { method: "POST", body, keepalive: true }).catch(() => {});
      sentActiveMs = state.activeMs;
      state.lastBeat = Date.now();
      save();
    }

    async function begin() {
      try {
        const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "null") as VisitState | null;
        if (saved?.visitId && Date.now() - saved.lastBeat < RESUME_MS) {
          state = saved;
          return;
        }
      } catch {}

      try {
        const res = await fetch("/api/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: "start",
            slug,
            visitorId: visitorId(),
            referrer: document.referrer || undefined,
          }),
        });
        const data = (await res.json()) as { visitId?: string };
        if (!data.visitId) {
          // Signed-in admin, or the preview isn't published.
          stopped = true;
          return;
        }
        state = { visitId: data.visitId, activeMs: 0, maxScroll: 0, sectionMs: {}, seen: [], lastBeat: Date.now() };
        save();
      } catch {
        stopped = true;
      }
    }

    function tick() {
      if (stopped) return;
      const now = Date.now();

      // The section with the most pixels on screen is where the visitor is.
      let best: SectionKey | null = null;
      let bestPx = 0;
      for (const el of document.querySelectorAll<HTMLElement>("[data-section]")) {
        const rect = el.getBoundingClientRect();
        const px = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
        const key = el.dataset.section ?? "";
        if (px > bestPx && isSectionKey(key)) {
          bestPx = px;
          best = key;
        }
      }
      current = best;
      if (!state) return;

      const doc = document.documentElement;
      const scroll = Math.round(Math.min(100, ((window.scrollY + window.innerHeight) / doc.scrollHeight) * 100));
      state.maxScroll = Math.max(state.maxScroll, scroll);

      if (best && !state.seen.includes(best)) {
        state.seen.push(best);
        push("section_view", null, best);
      }

      // Focus isn't required for reading (a second screen, a shared screen on a call), only for
      // the iframe case, where it's the one signal that the visitor is still in there.
      const insideSite = document.activeElement?.tagName === "IFRAME" && document.hasFocus();
      const active =
        document.visibilityState === "visible" &&
        (now - lastInteraction < IDLE_MS || (insideSite && now - iframeFocusAt < IFRAME_IDLE_MS));
      if (active) {
        state.activeMs += TICK_MS;
        if (best) state.sectionMs[best] = (state.sectionMs[best] ?? 0) + TICK_MS;
      }
    }

    const onActivity = () => {
      lastInteraction = Date.now();
    };

    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("a, button, [data-track]");
      if (!el || el.closest("summary")) return;
      const label = el.dataset.track ?? el.getAttribute("aria-label") ?? el.textContent?.trim().replace(/\s+/g, " ") ?? null;
      push(el.closest("[data-cta]") ? "cta" : "click", label, sectionOf(el));
      // A booking click is the signal that matters most: report it before the page navigates away.
      if (el.closest("[data-cta]")) void send();
    };

    // Focus moving into a live site's iframe blurs this window.
    const onBlur = () => {
      setTimeout(() => {
        const frame = document.activeElement;
        if (frame?.tagName !== "IFRAME") return;
        const now = Date.now();
        iframeFocusAt = now;
        const label = frame.getAttribute("title") ?? "Live site";
        if (label !== lastSiteEvent.label || now - lastSiteEvent.at > 30_000) {
          push("site_interact", label, sectionOf(frame));
          lastSiteEvent = { label, at: now };
        }
      }, 0);
    };

    const onCustom = (e: Event) => {
      const { type, label, section } = (e as CustomEvent<TrackDetail>).detail;
      push(type, label ?? null, section ?? current);
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };

    const activityEvents = ["scroll", "pointermove", "pointerdown", "keydown", "touchstart", "wheel"] as const;
    activityEvents.forEach((name) => window.addEventListener(name, onActivity, { passive: true }));
    document.addEventListener("click", onClick, true);
    window.addEventListener("blur", onBlur);
    window.addEventListener(TRACK_EVENT, onCustom);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);

    void begin();
    const ticker = window.setInterval(tick, TICK_MS);
    const beater = window.setInterval(() => {
      if (state && (queue.length > 0 || state.activeMs !== sentActiveMs)) void send();
    }, BEAT_MS);

    return () => {
      window.clearInterval(ticker);
      window.clearInterval(beater);
      activityEvents.forEach((name) => window.removeEventListener(name, onActivity));
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener(TRACK_EVENT, onCustom);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [slug]);

  return null;
}
