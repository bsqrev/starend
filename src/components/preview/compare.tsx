"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronsLeftRight, Maximize2, Minimize2 } from "lucide-react";
import { snippetClickSchema } from "@/lib/analytics";
import type { Side } from "@/lib/preview-model";
import { useTrack } from "./tracker";

type Props = { before: Side; after: Side; domain: string };

/**
 * Our rebuilds are desktop sites at this stage, so both sides always render the
 * 1440px desktop layout, on every device. Narrower screens see it scaled down.
 */
const RENDER_WIDTH = 1440;

/** Clicking around inside one site counts as one interaction per this window. */
const INTERACTION_GAP_MS = 5000;
/** The divider is recorded where it ends up, once it has stopped moving. */
const DIVIDER_SETTLE_MS = 800;

export default function Compare({ before, after, domain }: Props) {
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
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);

  /*
   * While a mouse is over the sites, the wheel belongs to the site under it:
   * the page stops scrolling, so reaching the end of a site doesn't start
   * scrolling the page instead. Leaving the sites gives scrolling back.
   * Touch is left alone; there is no hover on a phone.
   */
  const lockPageScroll = useCallback((locked: boolean) => {
    document.documentElement.classList.toggle("bsq-scroll-lock", locked);
  }, []);
  useEffect(() => () => lockPageScroll(false), [lockPageScroll]);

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

  useEffect(() => {
    setCanFullscreen(Boolean(document.fullscreenEnabled));
    const onChange = () => setFullscreen(document.fullscreenElement === frameRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // Width and height both matter: rotation, full screen and resizes change the iframe size.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setViewport({ width: el.clientWidth, height: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // A first-visit nudge: the divider sways once so it's obvious it moves.
  useEffect(() => {
    if (touched || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const timeout = window.setTimeout(() => {
      const start = performance.now();
      const duration = 1600;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        setSplit(50 + Math.sin(t * Math.PI * 2) * 12 * (1 - t));
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }, 1400);
    return () => {
      window.clearTimeout(timeout);
      cancelAnimationFrame(frame);
    };
  }, [touched]);

  // Divider: one event per settled position the visitor chose (the nudge isn't recorded).
  const recordedSplitRef = useRef(50);
  useEffect(() => {
    if (!touched || dragging || split === recordedSplitRef.current) return;
    const timer = window.setTimeout(() => {
      recordedSplitRef.current = split;
      track({ type: "DIVIDER_MOVE", data: { split } });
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

  // Exact clicks on our rebuild, posted by /embed/track.js. Only trusted from
  // that frame and that origin.
  useEffect(() => {
    if (!afterUrl) return;
    let origin: string;
    try {
      origin = new URL(afterUrl).origin;
    } catch {
      return;
    }
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== origin || event.source !== afterFrameRef.current?.contentWindow) return;
      const parsed = snippetClickSchema.safeParse(event.data);
      if (!parsed.success) return;
      const { x, y, docWidth, docHeight, viewportWidth: clickViewport, path, tag, label, href } = parsed.data;
      track({
        type: "SITE_CLICK",
        side: "AFTER",
        data: { x, y, docWidth, docHeight, viewportWidth: clickViewport, path, tag, label, href, mode: "desktop" },
      });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [afterUrl, track]);

  const pctFrom = useCallback((clientX: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return 50;
    return Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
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

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void frameRef.current?.requestFullscreen();
  };

  const renderSide = (side: Side, alt: string, ref: React.RefObject<HTMLIFrameElement | null>) => {
    if (side.kind === "image") {
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={side.src} alt={alt} className="block w-full" draggable={false} />;
    }
    return (
      <iframe
        ref={ref}
        src={side.url}
        title={alt}
        // Don't let the iframe swallow pointer events mid-drag.
        className={`block origin-top-left border-0 bg-white ${dragging ? "pointer-events-none" : ""}`}
        style={{
          width: renderWidth,
          height: (viewport.height || 600) / scale,
          transform: scale < 1 ? `scale(${scale})` : undefined,
        }}
      />
    );
  };

  /* Image pairs scroll together; a live side scrolls inside its own iframe. */
  const scrolls = before.kind === "image" && after.kind === "image";

  return (
    <>
      <div
        ref={frameRef}
        className={`flex flex-col overflow-hidden border border-bsq-line bg-bsq-panel shadow-[0_40px_100px_-24px_rgba(0,0,0,0.72)] ${
          fullscreen ? "h-screen" : "rounded-[8px]"
        } ${dragging ? "cursor-ew-resize select-none" : ""}`}
      >
        {/* The stage holds both sites and the divider; the controls sit below it, so the handle never covers them. */}
        <div
          ref={stageRef}
          className={`relative ${fullscreen ? "min-h-0 flex-1" : ""}`}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") lockPageScroll(true);
          }}
          onPointerLeave={() => lockPageScroll(false)}
        >
          <span className="pointer-events-none absolute left-2.5 top-2.5 z-20 rounded-[4px] border border-bsq-line bg-bsq-page/85 px-2 py-1 text-[11.5px] font-medium text-bsq-heading backdrop-blur sm:left-3 sm:top-3 sm:px-2.5 sm:text-[12px]">
            Your site today
          </span>
          <span className="pointer-events-none absolute right-2.5 top-2.5 z-20 rounded-[4px] bg-bsq-accent px-2 py-1 text-[11.5px] font-semibold text-bsq-on-accent sm:right-3 sm:top-3 sm:px-2.5 sm:text-[12px]">
            The rebuild
          </span>

          <div
            ref={viewportRef}
            className={`relative bg-[#161817] ${
              // svh: the height with the phone's browser bars showing, so the frame never hides behind them.
              fullscreen ? "h-full" : "h-[72vh] min-h-[min(420px,85vh)] supports-[height:1svh]:h-[72svh] supports-[height:1svh]:min-h-[min(420px,85svh)]"
            } ${scrolls ? "overflow-y-auto overflow-x-hidden" : "overflow-hidden"}`}
          >
            <div className="relative w-full">
              <div>{renderSide(before, "Current website", beforeFrameRef)}</div>
              {/* clip-path also clips hit-testing, so clicks left of the divider reach the before side. */}
              <div className="split-after absolute inset-0 bg-[#161817]" style={{ ["--split" as string]: `${split}%` }}>
                {renderSide(after, "Proposed redesign", afterFrameRef)}
              </div>
            </div>
          </div>

          {/* Only the divider drags; both sites stay interactive. Wide enough for a thumb. */}
          <div
            className="absolute inset-y-0 z-40 w-11 -translate-x-1/2 cursor-ew-resize touch-none"
            style={{ left: `${split}%` }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-px bg-bsq-accent shadow-[0_0_24px_rgba(122,231,207,0.6)]" />
            <span
              className={`absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-bsq-accent text-bsq-on-accent ${
                touched ? "" : "bsq-pulse"
              }`}
            >
              <ChevronsLeftRight className="h-5 w-5" aria-hidden />
            </span>
            {!touched && (
              <span className="pointer-events-none absolute left-1/2 top-[calc(50%+36px)] -translate-x-1/2 whitespace-nowrap rounded-[4px] bg-bsq-page/90 px-2.5 py-1 text-[12px] font-medium text-bsq-heading">
                Drag to compare
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-bsq-line bg-bsq-page px-3 py-2.5 text-sm text-bsq-body sm:px-4">
          <label htmlFor="compare" className="sr-only text-[13px] sm:not-sr-only">
            Compare
          </label>
          <input
            id="compare"
            type="range"
            min={0}
            max={100}
            value={Math.round(split)}
            onChange={(e) => {
              setTouched(true);
              setSplit(Number(e.target.value));
            }}
            className="h-8 w-full cursor-pointer accent-[#7ae7cf] sm:w-auto sm:min-w-32 sm:flex-1"
            aria-label="Reveal the redesign from left to right"
          />
          {canFullscreen && (
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={fullscreen ? "Exit full screen" : "Full screen"}
              className="ml-auto grid h-10 w-10 place-items-center rounded-[6px] border border-bsq-line text-bsq-body transition-colors hover:border-bsq-line-strong hover:text-bsq-heading sm:ml-0"
            >
              {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>
      <p className="mt-3 px-1 text-[13.5px] leading-relaxed text-bsq-body sm:text-[14px]">
        Drag the divider or use the slider.
        {after.kind === "live" && " Both sides are live: scroll them, click around, try the forms."} Left is {domain}
        {before.kind === "live" ? ", loading live right now." : " as captured this week."}
      </p>
    </>
  );
}
