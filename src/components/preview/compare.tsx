"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Maximize2 } from "lucide-react";
import { IconButton } from "@/components/evacor-ui/button";
import { cn } from "@/components/evacor-ui/cn";
import { snippetMessageSchema } from "@/lib/analytics";
import type { Side } from "@/lib/preview-model";
import RebuildPreview from "./rebuild-preview";
import { useTrack } from "./tracker";

type Props = { before: Side; after: Side; labels: { compare: string; fullPreview: string; scrollBelow: string } };

/**
 * Our rebuilds are desktop sites at this stage, so both sides always render the
 * 1440px desktop layout, on every device. Narrower screens see it scaled down.
 */
const RENDER_WIDTH = 1440;

/** Clicking around inside one site counts as one interaction per this window. */
const INTERACTION_GAP_MS = 5000;
/** The divider is recorded where it ends up, once it has stopped moving. */
const DIVIDER_SETTLE_MS = 800;
/** Resting the mouse on one of the sites for less than this isn't worth recording. */
const HOVER_MIN_MS = 1500;
/** Clicking the same spot of our rebuild this often, this close, in a second is a visitor expecting something to happen. */
const RAGE_CLICKS = 3;
const RAGE_WINDOW_MS = 1000;
const RAGE_RADIUS_PX = 60;

export default function Compare({ before, after, labels }: Props) {
  const track = useTrack();
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const beforeFrameRef = useRef<HTMLIFrameElement>(null);
  const afterFrameRef = useRef<HTMLIFrameElement>(null);
  const [split, setSplit] = useState(50);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [dragging, setDragging] = useState(false);
  const [touched, setTouched] = useState(false);
  const [fullPreview, setFullPreview] = useState(false);
  const previewFrameRef = useRef<HTMLIFrameElement>(null);
  const previewOpenedAtRef = useRef(0);

  /*
   * Scrolling belongs to the side-by-side by default: the page starts locked,
   * so the wheel scrolls the site under the mouse and the page stays put. A click
   * anywhere outside the box hands scrolling to the page for the rest of the visit. After that, the mouse over the sites still
   * keeps the wheel inside them.
   */
  const pageUnlockedRef = useRef(false);
  const lockPageScroll = useCallback((locked: boolean) => {
    document.documentElement.classList.toggle("pv-scroll-lock", locked);
  }, []);
  const unlockPage = useCallback(() => {
    pageUnlockedRef.current = true;
    lockPageScroll(false);
  }, [lockPageScroll]);

  useEffect(() => {
    lockPageScroll(true);
    const onPointerDown = (e: PointerEvent) => {
      if (pageUnlockedRef.current) return;
      // The full preview covers the page: what happens inside it says nothing about the page underneath.
      if (document.documentElement.classList.contains("pv-overlay-open")) return;
      const frame = frameRef.current;
      if (frame && e.target instanceof Node && !frame.contains(e.target)) unlockPage();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      lockPageScroll(false);
    };
  }, [lockPageScroll, unlockPage]);

  // Latest value for listeners that are registered once.
  const splitRef = useRef(split);
  useEffect(() => {
    splitRef.current = split;
  }, [split]);

  const afterUrl = after.kind === "live" ? after.url : null;

  /*
   * Live sites never scale up; an enlarged iframe is blurry. The desktop layout
   * renders 1:1 when the frame is at least 1440px wide and is shrunk to fit
   * otherwise, phones included.
   */
  const scale = viewport.width ? Math.min(1, viewport.width / RENDER_WIDTH) : 1;
  const renderWidth = Math.max(RENDER_WIDTH, viewport.width);

  /** What the full-preview button does, whichever way it is drawn. */
  const fullPreviewProps = {
    onClick: () => {
      previewOpenedAtRef.current = performance.now();
      setFullPreview(true);
      track({ type: "FULL_PREVIEW_OPEN", data: {} });
    },
    // It reports itself (FULL_PREVIEW_OPEN), so the page-wide link tracking leaves it out.
    "data-track-skip": true,
    "aria-label": labels.fullPreview,
    title: labels.fullPreview,
  };

  // Width and height both matter: rotation, full screen and resizes change the iframe size.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setViewport({ width: el.clientWidth, height: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  /*
   * Until the visitor moves the divider, it keeps swinging left and right from the
   * moment the page opens, to show it can be pulled. It holds still while the mouse
   * is over the sites (reading, or reaching for the handle) and stops for good once
   * they drag it or use the slider.
   */
  const hoveringRef = useRef(false);
  useEffect(() => {
    if (touched || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const SWING_MS = 2400;
    const REST_MS = 900;
    const AMPLITUDE = 16;
    let frame = 0;
    let elapsed = 0;
    let last = performance.now();
    let shown = 50;
    const step = (now: number) => {
      if (!hoveringRef.current) elapsed += now - last;
      last = now;
      const t = (elapsed % (SWING_MS + REST_MS)) / SWING_MS;
      // One swing right then left per cycle, easing out of and back into the centre.
      const next = t < 1 ? 50 + Math.sin(t * Math.PI * 2) * Math.sin(t * Math.PI) * AMPLITUDE : 50;
      if (Math.abs(next - shown) > 0.05) {
        shown = next;
        setSplit(next);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [touched]);

  // Divider: one event per settled position the visitor chose (the nudge isn't recorded).
  const recordedSplitRef = useRef(50);
  const splitViaRef = useRef<"drag" | "slider">("drag");
  useEffect(() => {
    if (!touched || dragging || split === recordedSplitRef.current) return;
    const timer = window.setTimeout(() => {
      recordedSplitRef.current = split;
      track({ type: "DIVIDER_MOVE", data: { split, via: splitViaRef.current } });
    }, DIVIDER_SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [split, dragging, touched, track]);

  // Clicking into a site moves focus into its iframe. That's all a browser
  // reveals about the lead's own site; our rebuild reports details itself.
  useEffect(() => {
    const lastAt = { BEFORE: 0, AFTER: 0 };
    let lastActive: Element | null = null;

    const check = () => {
      const active = document.activeElement;
      if (active === lastActive) return;
      lastActive = active;
      const side = active === beforeFrameRef.current ? "BEFORE" : active === afterFrameRef.current ? "AFTER" : null;
      if (!side) return;
      const now = Date.now();
      if (now - lastAt[side] < INTERACTION_GAP_MS) return;
      lastAt[side] = now;
      track({ type: "SITE_INTERACTION", side, data: { split: splitRef.current, mode: "desktop" } });
    };

    // Focus lands in the iframe just after the window blurs; the interval catches
    // moving straight from one site to the other, which doesn't blur the window again.
    const onBlur = () => window.setTimeout(check, 0);
    const timer = window.setInterval(check, 1000);
    window.addEventListener("blur", onBlur);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("blur", onBlur);
    };
  }, [track]);

  // What /embed/track.js reports from inside our rebuild: clicks, scrolling, pages, hovering, forms, selecting
  // and copying. Only trusted from that frame and that origin.
  useEffect(() => {
    if (!afterUrl) return;
    let origin: string;
    try {
      origin = new URL(afterUrl).origin;
    } catch {
      return;
    }
    let recentClicks: { t: number; x: number; y: number }[] = [];
    let lastRageAt = -Infinity;
    const onMessage = (event: MessageEvent) => {
      // The rebuild in the side-by-side, or the same rebuild in the full preview.
      const fromRebuild =
        event.source === afterFrameRef.current?.contentWindow || event.source === previewFrameRef.current?.contentWindow;
      if (event.origin !== origin || !fromRebuild) return;
      const parsed = snippetMessageSchema.safeParse(event.data);
      if (!parsed.success) return;
      const message = parsed.data;

      switch (message.type) {
        case "click": {
          const { x, y, docWidth, docHeight, viewportWidth: clickViewport, path, tag, label, href } = message;
          track({
            type: "SITE_CLICK",
            side: "AFTER",
            data: { x, y, docWidth, docHeight, viewportWidth: clickViewport, path, tag, label, href, mode: "desktop" },
          });
          const now = performance.now();
          recentClicks = recentClicks.filter((c) => now - c.t <= RAGE_WINDOW_MS);
          recentClicks.push({ t: now, x, y });
          const cluster = recentClicks.filter((c) => Math.hypot(c.x - x, c.y - y) <= RAGE_RADIUS_PX);
          if (cluster.length >= RAGE_CLICKS && now - lastRageAt > RAGE_WINDOW_MS * 2) {
            lastRageAt = now;
            recentClicks = [];
            track({ type: "RAGE_CLICK", data: { x, y, clicks: cluster.length, section: "compare", target: "rebuild" } });
          }
          break;
        }
        case "scroll":
          track({ type: "REBUILD_SCROLL", side: "AFTER", data: { path: message.path, pct: message.pct } });
          break;
        case "page":
          track({ type: "REBUILD_PAGE", side: "AFTER", data: { path: message.path, title: message.title } });
          break;
        case "hover":
          track({
            type: "REBUILD_HOVER",
            side: "AFTER",
            data: { path: message.path, tag: message.tag, label: message.label, href: message.href, ms: message.ms },
          });
          break;
        case "form":
          track({ type: "REBUILD_FORM", side: "AFTER", data: { path: message.path, action: message.action, field: message.field, form: message.form } });
          break;
        case "copy":
          track({ type: "TEXT_COPY", data: { where: "rebuild", section: "compare", text: message.text.slice(0, 120), length: message.length } });
          break;
        case "select":
          track({ type: "TEXT_SELECT", data: { where: "rebuild", section: "compare", text: message.text.slice(0, 120), length: message.length } });
          break;
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [afterUrl, track]);

  // Which site the mouse rests on, and for how long. Each side's layer only receives the pointer where that
  // site shows (the layer on top is clipped, and clipping clips hit-testing), so entering and leaving a layer
  // says which site they were looking at, without seeing inside either frame.
  const hoverRef = useRef<{ side: "BEFORE" | "AFTER"; at: number } | null>(null);
  const endCompareHover = useCallback(() => {
    const hover = hoverRef.current;
    hoverRef.current = null;
    if (!hover) return;
    const ms = performance.now() - hover.at;
    if (ms >= HOVER_MIN_MS) track({ type: "COMPARE_HOVER", side: hover.side, data: { ms } });
  }, [track]);
  const startCompareHover = useCallback(
    (side: "BEFORE" | "AFTER") => (e: React.PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      endCompareHover();
      hoverRef.current = { side, at: performance.now() };
    },
    [endCompareHover],
  );
  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === "hidden") endCompareHover();
    };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", endCompareHover);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", endCompareHover);
    };
  }, [endCompareHover]);

  const pctFrom = useCallback((clientX: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return 50;
    return Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    splitViaRef.current = "drag";
    setTouched(true);
    setDragging(true);
    setSplit(pctFrom(e.clientX));
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (dragging) setSplit(pctFrom(e.clientX));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const renderSide = (side: Side, alt: string, ref: React.RefObject<HTMLIFrameElement | null>) => {
    if (side.kind === "image") {
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={side.src} alt={alt} className="block h-full w-full object-cover object-top" draggable={false} />;
    }
    return (
      <iframe
        ref={ref}
        src={side.url}
        title={alt}
        // Don't let the iframe swallow pointer events mid-drag.
        className={cn("block origin-top-left border-0", dragging && "pointer-events-none")}
        style={{
          // The site's own canvas: a light document on a light canvas, whatever theme this page is in.
          colorScheme: "light",
          backgroundColor: "Canvas",
          width: renderWidth,
          height: (viewport.height || 600) / scale,
          transform: scale < 1 ? `scale(${scale})` : undefined,
        }}
      />
    );
  };

  /* Existing sits left of the divider, the rebuild right. The buttons jump the divider to either end. */
  const showExisting = () => {
    splitViaRef.current = "slider";
    setTouched(true);
    setSplit(100);
  };
  const showRebuild = () => {
    splitViaRef.current = "slider";
    setTouched(true);
    setSplit(0);
  };

  const cmpBtn =
    "inline-flex min-h-11 items-center rounded-full border border-[rgba(255,255,255,0.12)] px-[18px] text-[12px] uppercase tracking-[0.12em] text-[#9DA3A4] transition-colors duration-200 aria-pressed:border-[rgba(255,255,255,0.3)] aria-pressed:bg-[rgba(255,255,255,0.12)] aria-pressed:text-[#F7F6F2] max-sm:flex-1 max-sm:justify-center";

  return (
    <>
      <div className="relative">
        <div
          ref={frameRef}
          data-slot="panel"
          className={cn("overflow-hidden rounded-[8px] border border-[rgba(255,255,255,0.08)] bg-[#0D1110]", dragging && "cursor-ew-resize select-none")}
        >
          {/* The stage holds both sites and the divider; the controls sit below it, so the handle never covers them. */}
          <div
            ref={stageRef}
            className="relative aspect-[16/10] min-h-[280px] overflow-hidden bg-[#0A0C0B]"
            onPointerEnter={(e) => {
              if (e.pointerType !== "mouse") return;
              hoveringRef.current = true;
              lockPageScroll(true);
            }}
            onPointerLeave={() => {
              hoveringRef.current = false;
              // Leaving the sites only gives scrolling back once the visitor has clicked below the box.
              lockPageScroll(!pageUnlockedRef.current);
            }}
          >
            <div ref={viewportRef} className="absolute inset-0 overflow-hidden">
              <div className="absolute inset-0">
                <div className="absolute inset-0" onPointerEnter={startCompareHover("BEFORE")} onPointerLeave={endCompareHover}>
                  {renderSide(before, "Current website", beforeFrameRef)}
                </div>
                {/* clip-path also clips hit-testing, so clicks left of the divider reach the before side. */}
                <div
                  className="split-after absolute inset-0 bg-[#0A0C0B]"
                  style={{ ["--split" as string]: `${split}%` }}
                  onPointerEnter={startCompareHover("AFTER")}
                  onPointerLeave={endCompareHover}
                >
                  {renderSide(after, "Proposed redesign", afterFrameRef)}
                </div>
              </div>
            </div>

            <span className="pointer-events-none absolute left-4 top-4 z-20 rounded-full border border-[rgba(255,255,255,0.16)] bg-[rgba(10,12,11,0.85)] px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-[#F7F6F2]">
              Existing
            </span>
            <span className="pointer-events-none absolute right-4 top-4 z-20 rounded-full border border-[rgba(255,255,255,0.16)] bg-[rgba(10,12,11,0.85)] px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-[#F7F6F2]">
              Rebuild
            </span>

            {/* Only the divider drags; both sites stay interactive. Wide enough for a thumb. */}
            <div
              className="absolute inset-y-0 z-40 w-11 -translate-x-1/2 cursor-ew-resize touch-none"
              style={{ left: `${split}%` }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              <div className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-[#F7F6F2]" />
              {!touched && (
                // A ring that expands and fades from the handle, until the visitor pulls it.
                <span aria-hidden className="pv-ripple pointer-events-none absolute left-1/2 top-1/2 size-[44px] -translate-x-1/2 -translate-y-1/2 rounded-[4px] border border-solid border-[rgba(247,246,242,0.5)]" />
              )}
              <span className="absolute left-1/2 top-1/2 grid size-[44px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[4px] border border-[rgba(255,255,255,0.3)] bg-[#0A0C0B]">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" stroke="#F7F6F2" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-[rgba(255,255,255,0.08)] px-4 py-2">
            <label htmlFor="compare" className="sr-only">
              {labels.compare}
            </label>
            <button type="button" className={cn("btn-reset", cmpBtn)} aria-pressed={split >= 100} onClick={showExisting}>
              Existing
            </button>
            <input
              id="compare"
              type="range"
              min={0}
              max={100}
              value={Math.round(split)}
              onChange={(e) => {
                splitViaRef.current = "slider";
                setTouched(true);
                setSplit(Number(e.target.value));
              }}
              className="h-11 w-full min-w-[160px] flex-1 cursor-pointer accent-[#7AE7CF]"
              aria-label="Reveal the redesign from left to right"
            />
            <button type="button" className={cn("btn-reset", cmpBtn)} aria-pressed={split <= 0} onClick={showRebuild}>
              Rebuild
            </button>
            {afterUrl && (
              <IconButton {...fullPreviewProps}>
                <Maximize2 className="size-4" aria-hidden />
              </IconButton>
            )}
          </div>
        </div>
      </div>

      {fullPreview && afterUrl && (
        <RebuildPreview
          url={afterUrl}
          frameRef={previewFrameRef}
          onClose={() => {
            // Leaving full screen can call this a second time; only the first close is a close.
            if (previewOpenedAtRef.current > 0) {
              track({ type: "FULL_PREVIEW_CLOSE", data: { ms: performance.now() - previewOpenedAtRef.current } });
              previewOpenedAtRef.current = 0;
            }
            setFullPreview(false);
          }}
        />
      )}
    </>
  );
}
