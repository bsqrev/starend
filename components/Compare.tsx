"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Side } from "@/lib/types";

type Props = { before: Side; after: Side; domain: string };

const RENDER_WIDTHS = { desktop: 1440, phone: 430 } as const;
type WidthKey = keyof typeof RENDER_WIDTHS;

export default function Compare({ before, after, domain }: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState(50);
  const [widthKey, setWidthKey] = useState<WidthKey>("desktop");
  const [viewportWidth, setViewportWidth] = useState(0);
  const [dragging, setDragging] = useState(false);

  const hasLive = before.kind === "live" || after.kind === "live";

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

  const pctFrom = useCallback((clientX: number) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return 50;
    return Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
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
        className={`relative border border-rule bg-white shadow-[0_30px_60px_-40px_rgba(21,32,28,0.55)] ${
          dragging ? "cursor-ew-resize select-none" : ""
        }`}
      >
        <span className="pointer-events-none absolute left-3 top-3 z-20 rounded-sm bg-ink/85 px-2 py-1 font-[family-name:var(--font-display)] text-xs font-semibold text-paper">
          Your site today
        </span>
        <span className="pointer-events-none absolute right-3 top-3 z-20 rounded-sm bg-gold px-2 py-1 font-[family-name:var(--font-display)] text-xs font-semibold text-[#1a1405]">
          What we&rsquo;d build
        </span>

        <div
          ref={viewportRef}
          className={`relative bg-[#f4f4f2] ${
            scrolls ? "h-[75vh] min-h-[420px] overflow-y-auto overflow-x-hidden" : "h-[75vh] min-h-[420px] overflow-hidden"
          }`}
        >
          <div className="relative w-full">
            <div>{renderSide(before, "Current website")}</div>
            {/* clip-path also clips hit-testing, so clicks left of the divider reach the before side. */}
            <div className="split-after absolute inset-0 bg-[#f4f4f2]" style={{ ["--split" as string]: `${split}%` }}>
              {renderSide(after, "Proposed redesign")}
            </div>
          </div>
        </div>

        {/* Only the divider drags; both sites stay interactive. */}
        <div
          className="absolute inset-y-0 z-40 w-6 -translate-x-3 cursor-ew-resize touch-none"
          style={{ left: `${split}%` }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-px bg-ink" />
          <span className="absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-ink bg-paper font-[family-name:var(--font-display)] text-sm font-extrabold">
            ◀▶
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-rule px-4 py-2.5 text-sm text-moss">
          <label htmlFor="compare">Compare</label>
          <input
            id="compare"
            type="range"
            min={0}
            max={100}
            value={split}
            onChange={(e) => setSplit(Number(e.target.value))}
            className="min-w-36 flex-1 accent-ink"
            aria-label="Reveal the redesign from left to right"
          />
          {hasLive && (
            <span className="flex gap-1.5">
              {(Object.keys(RENDER_WIDTHS) as WidthKey[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setWidthKey(k)}
                  aria-pressed={widthKey === k}
                  className={`rounded-sm border px-3 py-1 text-[13px] capitalize ${
                    widthKey === k ? "border-ink bg-ink text-paper" : "border-rule text-moss"
                  }`}
                >
                  {k}
                </button>
              ))}
            </span>
          )}
        </div>
      </div>
      <p className="mt-2.5 text-sm text-moss">
        Drag the divider, or use the slider.
        {after.kind === "live" && " Both sides are live — scroll them, click around, try them."}
        {" "}Left is {domain}
        {before.kind === "live" ? ", loading live right now." : " as captured this week."}
      </p>
    </>
  );
}
