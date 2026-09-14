"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronsLeftRight, Maximize2, Minimize2, Monitor, Smartphone } from "lucide-react";
import type { Side } from "@/lib/preview-model";
import { track } from "./track";

type Props = { before: Side; after: Side; domain: string };

const RENDER_WIDTHS = { desktop: 1440, phone: 430 } as const;
type WidthKey = keyof typeof RENDER_WIDTHS;
const WIDTH_ICONS = { desktop: Monitor, phone: Smartphone } as const;

const CONTROLS_HEIGHT = 56;

export default function Compare({ before, after, domain }: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const splitRef = useRef(50);
  const [split, setSplitState] = useState(50);
  const [widthKey, setWidthKey] = useState<WidthKey>("desktop");
  const [viewportWidth, setViewportWidth] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [touched, setTouched] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);

  const hasLive = before.kind === "live" || after.kind === "live";

  const setSplit = useCallback((value: number) => {
    splitRef.current = value;
    setSplitState(value);
  }, []);

  /*
   * Live sites never scale up — an enlarged iframe is blurry. Desktop renders
   * 1:1 when the frame is at least 1440px wide and shrinks the 1440px layout
   * to fit otherwise. Phone renders at true size, centred.
   */
  const baseWidth = RENDER_WIDTHS[widthKey];
  const scale = viewportWidth ? Math.min(1, viewportWidth / baseWidth) : 1;
  const renderWidth = widthKey === "desktop" ? Math.max(baseWidth, viewportWidth) : baseWidth;
  const offsetX = Math.max(0, (viewportWidth - renderWidth * scale) / 2);

  useEffect(() => {
    const el = viewportRef.current;
    if (!hasLive || !el) return;
    const observer = new ResizeObserver(() => setViewportWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasLive]);

  useEffect(() => {
    setCanFullscreen(Boolean(document.fullscreenEnabled));
    const onChange = () => setFullscreen(document.fullscreenElement === frameRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  /* A first-visit nudge: the divider sways once so it's obvious it moves. */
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
    // Runs once on mount; a touch before the timeout cancels it through the cleanup.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [touched]);

  const pctFrom = useCallback((clientX: number) => {
    const rect = frameRef.current?.getBoundingClientRect();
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
    if (dragging) track("compare_drag", `${Math.round(splitRef.current)}%`, "compare");
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void frameRef.current?.requestFullscreen();
    track("click", fullscreen ? "Exit full screen" : "Full screen", "compare");
  };

  const viewportHeight = fullscreen ? `calc(100vh - ${CONTROLS_HEIGHT}px)` : undefined;

  const renderSide = (side: Side, alt: string) => {
    if (side.kind === "image") {
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={side.src} alt={alt} className="block w-full" draggable={false} />;
    }
    const height = viewportRef.current?.clientHeight ?? 600;
    return (
      <iframe
        src={side.url}
        title={alt}
        // Don't let the iframe swallow pointer events mid-drag.
        className={`block origin-top-left border-0 bg-white ${dragging ? "pointer-events-none" : ""}`}
        style={{
          width: renderWidth,
          height: height / scale,
          marginLeft: offsetX,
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
        className={`relative overflow-hidden rounded-[8px] border border-bsq-line bg-bsq-panel shadow-[0_40px_100px_-24px_rgba(0,0,0,0.72)] ${
          dragging ? "cursor-ew-resize select-none" : ""
        }`}
      >
        <span className="pointer-events-none absolute left-3 top-3 z-20 rounded-[4px] border border-bsq-line bg-bsq-page/85 px-2.5 py-1 text-[12px] font-medium text-bsq-heading backdrop-blur">
          Your site today
        </span>
        <span className="pointer-events-none absolute right-3 top-3 z-20 rounded-[4px] bg-bsq-accent px-2.5 py-1 text-[12px] font-semibold text-bsq-on-accent">
          The rebuild
        </span>

        <div
          ref={viewportRef}
          className={`relative bg-[#161817] ${fullscreen ? "" : "h-[75vh] min-h-[420px]"} ${
            scrolls ? "overflow-y-auto overflow-x-hidden" : "overflow-hidden"
          }`}
          style={{ height: viewportHeight }}
        >
          <div className="relative w-full">
            <div>{renderSide(before, "Current website")}</div>
            {/* clip-path also clips hit-testing, so clicks left of the divider reach the before side. */}
            <div className="split-after absolute inset-0 bg-[#161817]" style={{ ["--split" as string]: `${split}%` }}>
              {renderSide(after, "Proposed redesign")}
            </div>
          </div>
        </div>

        {/* Only the divider drags; both sites stay interactive. */}
        <div
          className="absolute top-0 z-40 w-8 -translate-x-4 cursor-ew-resize touch-none"
          style={{ left: `${split}%`, bottom: CONTROLS_HEIGHT }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          data-track="Divider"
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

        <div
          className="flex flex-wrap items-center gap-3 border-t border-bsq-line bg-bsq-page px-4 text-sm text-bsq-body"
          style={{ minHeight: CONTROLS_HEIGHT }}
        >
          <label htmlFor="compare" className="text-[13px]">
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
            onPointerUp={() => track("compare_drag", `${Math.round(splitRef.current)}%`, "compare")}
            onKeyUp={(e) => {
              if (e.key.startsWith("Arrow") || e.key === "Home" || e.key === "End" || e.key.startsWith("Page")) {
                track("compare_drag", `${Math.round(splitRef.current)}%`, "compare");
              }
            }}
            className="min-w-32 flex-1 accent-[#7ae7cf]"
            aria-label="Reveal the redesign from left to right"
          />
          {hasLive && (
            <span className="flex rounded-[6px] border border-bsq-line p-0.5">
              {(Object.keys(RENDER_WIDTHS) as WidthKey[]).map((k) => {
                const Icon = WIDTH_ICONS[k];
                return (
                  <button
                    key={k}
                    type="button"
                    data-track={`View: ${k}`}
                    onClick={() => {
                      setWidthKey(k);
                      track("compare_view", k, "compare");
                    }}
                    aria-pressed={widthKey === k}
                    className={`flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-[13px] capitalize transition-colors ${
                      widthKey === k ? "bg-bsq-heading text-bsq-page" : "text-bsq-body hover:text-bsq-heading"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden />
                    {k}
                  </button>
                );
              })}
            </span>
          )}
          {canFullscreen && (
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={fullscreen ? "Exit full screen" : "Full screen"}
              className="grid h-9 w-9 place-items-center rounded-[6px] border border-bsq-line text-bsq-body transition-colors hover:border-bsq-line-strong hover:text-bsq-heading"
            >
              {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>
      <p className="mt-3 text-[14px] text-bsq-body">
        Drag the divider or use the slider.
        {after.kind === "live" && " Both sides are live — scroll them, click around, try the forms."} Left is {domain}
        {before.kind === "live" ? ", loading live right now." : " as captured this week."}
      </p>
    </>
  );
}
