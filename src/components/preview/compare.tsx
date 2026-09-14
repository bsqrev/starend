"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronsLeftRight, Maximize2, Minimize2, Monitor, Smartphone } from "lucide-react";
import type { Side } from "@/lib/preview-model";
import { track } from "./track";

type Props = { before: Side; after: Side; domain: string };

const RENDER_WIDTHS = { desktop: 1440, phone: 430 } as const;
type WidthKey = keyof typeof RENDER_WIDTHS;
const WIDTH_ICONS = { desktop: Monitor, phone: Smartphone } as const;

/** Below this the 1440px desktop layout would shrink to about a quarter, so phones start in phone view. */
const PHONE_QUERY = "(max-width: 767px)";

export default function Compare({ before, after, domain }: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const splitRef = useRef(50);
  const [split, setSplitState] = useState(50);
  const [widthKey, setWidthKey] = useState<WidthKey>("desktop");
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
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
   * to fit otherwise. Phone renders at true size, centred (scaled down only on
   * screens narrower than 430px).
   */
  const baseWidth = RENDER_WIDTHS[widthKey];
  const scale = viewport.width ? Math.min(1, viewport.width / baseWidth) : 1;
  const renderWidth = widthKey === "desktop" ? Math.max(baseWidth, viewport.width) : baseWidth;
  const offsetX = Math.max(0, (viewport.width - renderWidth * scale) / 2);

  useEffect(() => {
    if (window.matchMedia(PHONE_QUERY).matches) setWidthKey("phone");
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

  const renderSide = (side: Side, alt: string) => {
    if (side.kind === "image") {
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={side.src} alt={alt} className="block w-full" draggable={false} />;
    }
    return (
      <iframe
        src={side.url}
        title={alt}
        // Don't let the iframe swallow pointer events mid-drag.
        className={`block origin-top-left border-0 bg-white ${dragging ? "pointer-events-none" : ""}`}
        style={{
          width: renderWidth,
          height: (viewport.height || 600) / scale,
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
        className={`flex flex-col overflow-hidden border border-bsq-line bg-bsq-panel shadow-[0_40px_100px_-24px_rgba(0,0,0,0.72)] ${
          fullscreen ? "h-screen" : "rounded-[8px]"
        } ${dragging ? "cursor-ew-resize select-none" : ""}`}
      >
        {/* The stage holds both sites and the divider; the controls sit below it, so the handle can never cover them. */}
        <div ref={stageRef} className={`relative ${fullscreen ? "min-h-0 flex-1" : ""}`}>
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
              <div>{renderSide(before, "Current website")}</div>
              {/* clip-path also clips hit-testing, so clicks left of the divider reach the before side. */}
              <div className="split-after absolute inset-0 bg-[#161817]" style={{ ["--split" as string]: `${split}%` }}>
                {renderSide(after, "Proposed redesign")}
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
            onPointerUp={() => track("compare_drag", `${Math.round(splitRef.current)}%`, "compare")}
            onKeyUp={(e) => {
              if (e.key.startsWith("Arrow") || e.key === "Home" || e.key === "End" || e.key.startsWith("Page")) {
                track("compare_drag", `${Math.round(splitRef.current)}%`, "compare");
              }
            }}
            className="h-8 w-full cursor-pointer accent-[#7ae7cf] sm:w-auto sm:min-w-32 sm:flex-1"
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
                    className={`flex min-h-9 items-center gap-1.5 rounded-[4px] px-3 text-[13px] capitalize transition-colors ${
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
              className="ml-auto grid h-10 w-10 place-items-center rounded-[6px] border border-bsq-line text-bsq-body transition-colors hover:border-bsq-line-strong hover:text-bsq-heading sm:ml-0"
            >
              {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>
      <p className="mt-3 px-1 text-[13.5px] leading-relaxed text-bsq-body sm:text-[14px]">
        Drag the divider or use the slider.
        {after.kind === "live" && " Both sides are live — scroll them, click around, try the forms."} Left is {domain}
        {before.kind === "live" ? ", loading live right now." : " as captured this week."}
      </p>
    </>
  );
}
