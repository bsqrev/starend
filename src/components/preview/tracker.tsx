"use client";

import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { HEARTBEAT_MS, MAX_BATCH_EVENTS, SCROLL_MILESTONES, SHORTCUT_ACTIONS, type SectionMs, type TrackableEvent } from "@/lib/analytics";
import { isSectionKey, type SectionKey } from "@/lib/sections";

type Track = (event: TrackableEvent) => void;

const TrackerContext = createContext<Track>(() => {});

/** How often the visible section is sampled for time per section. */
const SECTION_TICK_MS = 1000;
/** Events wait this long to travel together, so a busy visitor makes a request every few seconds, not one per mouse move. */
const FLUSH_MS = 2500;
/** If the visit id never arrives (the request failed), this many events are kept; older ones are dropped. */
const MAX_QUEUE = 300;
/** These leave at once: they are the ones that matter if the visitor goes on to leave the page. */
const URGENT: ReadonlySet<TrackableEvent["type"]> = new Set(["CTA_CLICK", "BOOKING_START"]);

/** No mouse, key, touch or scroll for this long while the page is open counts as a pause. */
const IDLE_MS = 30_000;
/** A card, row or step has been read once it was mostly on screen this long. */
const ITEM_VIEW_MIN_MS = 2000;
/** ...and hovered once the mouse rested on it this long. */
const ITEM_HOVER_MIN_MS = 1000;
/** Switching away for less than this isn't worth recording. */
const TAB_AWAY_MIN_MS = 2000;
/** Scrolling back up this far from the deepest point reached is re-reading, not nudging. */
const SCROLL_BACK_PX = 600;
/** Three clicks within a second, this close together, is a visitor who expected something to happen. */
const RAGE_CLICKS = 3;
const RAGE_WINDOW_MS = 1000;
const RAGE_RADIUS_PX = 48;
/** Staying this long in a section they had already left is coming back to it, not scrolling past. */
const REVISIT_STAY_MS = 2000;
const EXIT_INTENT_GAP_MS = 10_000;
/** A selection is recorded once it has stopped changing for this long. */
const SELECT_SETTLE_MS = 800;
const MIN_SELECTED_CHARS = 3;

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

/** The section an element sits in, or null (the sticky bar, the full preview, anything outside the sections). */
function sectionOf(node: Node | null): SectionKey | null {
  const el = node instanceof Element ? node : (node?.parentElement ?? null);
  const key = el?.closest<HTMLElement>("[data-section]")?.dataset.section ?? "";
  return isSectionKey(key) ? key : null;
}

/** The full preview covers the page; whatever happens while it is open belongs to the rebuild, not to the page underneath. */
const overlayOpen = () => document.documentElement.classList.contains("pv-overlay-open");

const oneLine = (value: string | null | undefined, max: number) => (value ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** "scorecard|Speed Index" → { group: "scorecard", label: "Speed Index" }. */
function parseItem(el: Element): { group: string; label: string } | null {
  const raw = el.getAttribute("data-item") ?? "";
  const cut = raw.indexOf("|");
  if (cut < 1) return null;
  const label = oneLine(raw.slice(cut + 1), 80);
  return label ? { group: oneLine(raw.slice(0, cut), 30), label } : null;
}

const insideField = (node: Node | null) => {
  const el = node instanceof Element ? node : (node?.parentElement ?? null);
  return Boolean(el?.closest("input,textarea,select,[contenteditable='true']"));
};

/**
 * Opens a visit, reports time on page, scroll depth and time per section, and gives children a `track` function
 * for interactions. Interactions are queued and sent together every few seconds (and when the visitor leaves).
 *
 * It also watches the page itself for the small things a visitor does: coming back to a tab, pausing, reaching
 * for the tabs, scrolling back up, returning to a section, clicking links, clicking the same spot again and
 * again, reading and hovering the cards marked `data-item="group|label"`, selecting and copying text, and using
 * Find, Save, Bookmark or Print. Elements marked `data-track-skip` are left out of the generic link tracking
 * because they report themselves. It never reads what anyone types.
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
  const queueRef = useRef<{ event: TrackableEvent; at: number }[]>([]);
  const flushTimerRef = useRef<number | undefined>(undefined);

  const flush = useCallback(() => {
    window.clearTimeout(flushTimerRef.current);
    flushTimerRef.current = undefined;
    const viewId = viewIdRef.current;
    if (!viewId) return;
    const now = performance.now();
    while (queueRef.current.length > 0) {
      const batch = queueRef.current.splice(0, MAX_BATCH_EVENTS);
      send("/api/track/events", { viewId, events: batch.map(({ event, at }) => ({ ...event, ago: Math.round(now - at) })) });
    }
  }, []);

  const track = useCallback<Track>(
    (event) => {
      if (!enabled) return;
      queueRef.current.push({ event, at: performance.now() });
      if (queueRef.current.length > MAX_QUEUE) queueRef.current.shift();
      if (!viewIdRef.current) return;
      if (URGENT.has(event.type)) flush();
      else if (flushTimerRef.current === undefined) flushTimerRef.current = window.setTimeout(flush, FLUSH_MS);
    },
    [enabled, flush],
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
    // Sections they have been in and moved on from, and how long the current stay has lasted.
    const left = new Set<SectionKey>();
    let stayMs = 0;
    let stayRevisited = false;

    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, visitorId: browserVisitorId() }),
    })
      .then((res) => res.json())
      .then((res: { viewId?: string }) => {
        if (cancelled || !res.viewId) return;
        viewIdRef.current = res.viewId;
        flush();
      })
      .catch(() => {});

    track({
      type: "SESSION_CONTEXT",
      data: {
        viewportW: window.innerWidth,
        viewportH: window.innerHeight,
        screenW: window.screen?.width ?? 0,
        screenH: window.screen?.height ?? 0,
        dpr: window.devicePixelRatio || 1,
        touch: window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0,
        language: navigator.language ?? "",
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? "",
        darkMode: window.matchMedia("(prefers-color-scheme: dark)").matches,
        reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      },
    });

    // ---- Time per section, revisits ------------------------------------------------------------------

    // Credits the time since the last tick to the section that was on screen, then looks again.
    const tickSection = () => {
      const now = performance.now();
      const dt = now - lastTick;
      const visible = document.visibilityState === "visible";
      if (visible && section) sectionMs[section] = (sectionMs[section] ?? 0) + dt;
      lastTick = now;

      const next = sectionOnScreen();
      if (next === section) {
        if (visible) stayMs += dt;
      } else {
        if (section) left.add(section);
        stayMs = 0;
        stayRevisited = false;
      }
      section = next;

      if (section && !seen.has(section)) {
        seen.add(section);
        track({ type: "SECTION_VIEW", data: { section } });
      }
      if (section && left.has(section) && !stayRevisited && stayMs >= REVISIT_STAY_MS) {
        stayRevisited = true;
        track({ type: "SECTION_REVISIT", data: { section } });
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
      flush();
    };

    // ---- Scroll depth, scrolling back up --------------------------------------------------------------

    const milestones = new Set<number>();
    let peakY = 0;
    let lowY = 0;
    let scrolledBack = false;
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const pct = scrollable <= 0 ? 100 : Math.round((window.scrollY / scrollable) * 100);
      maxScrollPct = Math.max(maxScrollPct, Math.min(100, pct));
      if (scrollable <= 0) return;

      for (const milestone of SCROLL_MILESTONES) {
        if (pct >= milestone && !milestones.has(milestone)) {
          milestones.add(milestone);
          track({ type: "SCROLL_DEPTH", data: { pct: milestone } });
        }
      }

      const y = window.scrollY;
      if (y >= peakY) {
        peakY = y;
        scrolledBack = false;
      } else if (!scrolledBack && peakY - y >= SCROLL_BACK_PX) {
        scrolledBack = true;
        lowY = y;
        track({ type: "SCROLL_BACK", data: { section: sectionOnScreen(), px: peakY - y } });
      } else if (scrolledBack) {
        // Once they head back down, the next climb counts again.
        lowY = Math.min(lowY, y);
        if (y - lowY >= SCROLL_BACK_PX / 2) {
          peakY = y;
          scrolledBack = false;
        }
      }
    };

    // ---- Away, idle, about to leave -------------------------------------------------------------------

    let lastInputAt = performance.now();
    const onInput = () => {
      const now = performance.now();
      // Over the side-by-side and the full preview the visitor works inside frames, which this page can't hear.
      if (document.visibilityState === "visible" && now - lastInputAt >= IDLE_MS && section !== "compare" && !overlayOpen()) {
        track({ type: "IDLE", data: { ms: now - lastInputAt } });
      }
      lastInputAt = now;
    };

    let hiddenAt: number | null = document.visibilityState === "hidden" ? performance.now() : null;
    const onVisibilityChange = () => {
      const now = performance.now();
      if (document.visibilityState === "hidden") {
        hiddenAt = now;
        endAllItemViews();
        endHover();
        ping();
        visibleSince = null;
      } else {
        if (hiddenAt !== null && now - hiddenAt >= TAB_AWAY_MIN_MS) track({ type: "TAB_AWAY", data: { ms: now - hiddenAt } });
        hiddenAt = null;
        visibleSince = now;
        // Time away isn't section time or idle time.
        lastTick = now;
        lastInputAt = now;
        for (const el of intersecting) itemVisibleSince.set(el, now);
      }
    };

    let lastExitAt = -Infinity;
    const onMouseLeave = (e: MouseEvent) => {
      const now = performance.now();
      if (e.clientY > 0 || now - lastExitAt < EXIT_INTENT_GAP_MS) return;
      lastExitAt = now;
      track({ type: "EXIT_INTENT", data: { section } });
    };

    // ---- Clicks: links and buttons, the same spot again and again --------------------------------------

    let recent: { t: number; x: number; y: number }[] = [];
    let lastRageAt = -Infinity;
    const onClick = (e: MouseEvent) => {
      if (overlayOpen()) return;
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;
      const now = performance.now();

      // Keyboard and scripted clicks have no pointer position (detail 0), so they can't be a hand hammering one spot.
      if (e.detail > 0) {
        recent = recent.filter((c) => now - c.t <= RAGE_WINDOW_MS);
        recent.push({ t: now, x: e.clientX, y: e.clientY });
        const cluster = recent.filter((c) => Math.hypot(c.x - e.clientX, c.y - e.clientY) <= RAGE_RADIUS_PX);
        if (cluster.length >= RAGE_CLICKS && now - lastRageAt > RAGE_WINDOW_MS * 2) {
          lastRageAt = now;
          recent = [];
          track({
            type: "RAGE_CLICK",
            data: { x: e.pageX, y: e.pageY, clicks: cluster.length, section: sectionOf(target), target: "page" },
          });
        }
      }

      const el = target.closest("a[href],button,summary,[role=button]");
      if (!el || el.closest("[data-track-skip]")) return;
      const href = el instanceof HTMLAnchorElement ? el.getAttribute("href") : null;
      let kind: "internal" | "external" | "mailto" | "tel" | "button" = "button";
      if (href) {
        if (href.startsWith("mailto:")) kind = "mailto";
        else if (href.startsWith("tel:")) kind = "tel";
        else if (href.startsWith("#")) kind = "internal";
        else kind = (el as HTMLAnchorElement).origin === window.location.origin ? "internal" : "external";
      }
      track({
        type: "LINK_CLICK",
        data: {
          label: oneLine(el.getAttribute("aria-label") || el.textContent, 80) || null,
          href: href ? href.slice(0, 300) : null,
          kind,
          section: sectionOf(el),
        },
      });
    };

    // ---- Reading and hovering the cards, rows and steps --------------------------------------------------

    const itemVisibleSince = new Map<Element, number>();
    const intersecting = new Set<Element>();
    const endItemView = (el: Element) => {
      const since = itemVisibleSince.get(el);
      itemVisibleSince.delete(el);
      if (since === undefined) return;
      const ms = performance.now() - since;
      const item = parseItem(el);
      if (item && ms >= ITEM_VIEW_MIN_MS) track({ type: "ITEM_DWELL", data: { ...item, ms, via: "view" } });
    };
    function endAllItemViews() {
      for (const el of [...itemVisibleSince.keys()]) endItemView(el);
    }
    const itemObserver =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
                  intersecting.add(entry.target);
                  if (document.visibilityState === "visible" && !itemVisibleSince.has(entry.target)) {
                    itemVisibleSince.set(entry.target, performance.now());
                  }
                } else {
                  intersecting.delete(entry.target);
                  endItemView(entry.target);
                }
              }
            },
            { threshold: [0, 0.5] },
          );
    for (const el of document.querySelectorAll("[data-item]")) itemObserver?.observe(el);

    let hoverEl: Element | null = null;
    let hoverAt = 0;
    function endHover() {
      if (!hoverEl) return;
      const ms = performance.now() - hoverAt;
      const item = parseItem(hoverEl);
      hoverEl = null;
      if (item && ms >= ITEM_HOVER_MIN_MS) track({ type: "ITEM_DWELL", data: { ...item, ms, via: "hover" } });
    }
    const onPointerOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = e.target instanceof Element ? e.target.closest("[data-item]") : null;
      if (el === hoverEl) return;
      endHover();
      if (el) {
        hoverEl = el;
        hoverAt = performance.now();
      }
    };

    // ---- Selecting and copying text, browser shortcuts -----------------------------------------------------

    const selectedText = () => oneLine(window.getSelection()?.toString(), 4000);
    const onCopy = () => {
      const selection = window.getSelection();
      const text = selectedText();
      if (!text || insideField(selection?.anchorNode ?? null)) return;
      track({ type: "TEXT_COPY", data: { where: "page", section: sectionOf(selection?.anchorNode ?? null), text: text.slice(0, 120), length: text.length } });
    };
    let selectTimer: number | undefined;
    let lastSelected = "";
    const onSelectionChange = () => {
      window.clearTimeout(selectTimer);
      selectTimer = window.setTimeout(() => {
        const selection = window.getSelection();
        const text = selectedText();
        if (text.length < MIN_SELECTED_CHARS || insideField(selection?.anchorNode ?? null)) {
          lastSelected = "";
          return;
        }
        if (text === lastSelected) return;
        lastSelected = text;
        track({ type: "TEXT_SELECT", data: { where: "page", section: sectionOf(selection?.anchorNode ?? null), text: text.slice(0, 120), length: text.length } });
      }, SELECT_SETTLE_MS);
    };

    let lastPrintAt = -Infinity;
    const shortcut = (action: (typeof SHORTCUT_ACTIONS)[number]) => {
      if (action === "print") {
        if (performance.now() - lastPrintAt < 2000) return;
        lastPrintAt = performance.now();
      }
      track({ type: "SHORTCUT", data: { action } });
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "f") shortcut("find");
      else if (key === "s") shortcut("save");
      else if (key === "d") shortcut("bookmark");
      else if (key === "p") shortcut("print");
    };
    const onBeforePrint = () => shortcut("print");

    const onPageHide = () => {
      endAllItemViews();
      endHover();
      ping();
    };

    onScroll();
    tickSection();
    const heartbeat = window.setInterval(() => {
      if (document.visibilityState === "visible") ping();
    }, HEARTBEAT_MS);
    const sectionTimer = window.setInterval(tickSection, SECTION_TICK_MS);

    const passive = { passive: true, capture: true } as const;
    const inputEvents = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;
    for (const type of inputEvents) window.addEventListener(type, onInput, passive);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("beforeprint", onBeforePrint);
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("visibilitychange", onVisibilityChange);
    document.documentElement.addEventListener("mouseleave", onMouseLeave);
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerover", onPointerOver);
    document.addEventListener("copy", onCopy);
    document.addEventListener("selectionchange", onSelectionChange);

    return () => {
      cancelled = true;
      window.clearInterval(heartbeat);
      window.clearInterval(sectionTimer);
      window.clearTimeout(selectTimer);
      itemObserver?.disconnect();
      for (const type of inputEvents) window.removeEventListener(type, onInput, passive);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("beforeprint", onBeforePrint);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      document.documentElement.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("selectionchange", onSelectionChange);
    };
  }, [enabled, slug, track, flush]);

  return <TrackerContext.Provider value={track}>{children}</TrackerContext.Provider>;
}
