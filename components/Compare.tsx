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
  const [scale, setScale] = useState(1);
  const dragging = useRef(false);

  const hasLive = before.kind === "live" || after.kind === "live";
  const renderWidth = RENDER_WIDTHS[widthKey];

  /* Live sites render at a real device width, then scale down to fit. */
  useEffect(() => {
    if (!hasLive) return;
    const fit = () => {
      const el = viewportRef.current;
      if (el) setScale(el.clientWidth / renderWidth);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [hasLive, renderWidth]);

  const pctFrom = useCallback((clientX: number) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return 50;
    return Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    setSplit(pctFrom(e.clientX));
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (dragging.current) setSplit(pctFrom(e.clientX));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    dragging.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const renderSide = (side: Side, alt: string) => {
    if (side.kind === "image") {
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={side.src} alt={alt} className="block w-full" />;
    }
    const height = viewportRef.current?.clientHeight ?? 600;
    return (
      <iframe
        src={side.url}
        title={alt}
        scrolling="no"
        className="block origin-top-left border-0 bg-white"
        style={{
          width: renderWidth,
          height: height / (scale || 1),
          transform: `scale(${scale})`,
        }}
      />
    );
  };

  /* Image pairs scroll together; live pairs are fixed to the fold. */
  const scrolls = before.kind === "image" && after.kind === "image";

  return (
    <>
      <div ref={frameRef} className="relative border border-rule bg-white shadow-[0_30px_60px_-40px_rgba(21,32,28,0.55)]">
        <span className="pointer-events-none absolute left-3 top-3 z-20 rounded-sm bg-ink/85 px-2 py-1 font-[family-name:var(--font-display)] text-xs font-semibold text-paper">
          Your site today
        </span>
        <span className="pointer-events-none absolute right-3 top-3 z-20 rounded-sm bg-gold px-2 py-1 font-[family-name:var(--font-display)] text-xs font-semibold text-[#1a1405]">
          What we&rsquo;d build
        </span>

        <div
          ref={viewportRef}
          className={`relative bg-[#f4f4f2] ${
            scrolls ? "h-[70vh] min-h-[400px] overflow-y-auto overflow-x-hidden" : "h-[70vh] min-h-[400px] overflow-hidden"
          }`}
        >
          <div className="relative w-full">
            <div className="saturate-[0.4] contrast-[0.94]">{renderSide(before, "Current website")}</div>
            <div className="split-after absolute inset-0" style={{ ["--split" as string]: `${split}%` }}>
              {renderSide(after, "Proposed redesign")}
            </div>
          </div>

          {/* Captures drag and blocks clicks reaching either site. */}
          <div
            className="absolute inset-0 z-30 cursor-ew-resize touch-none"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
          />
        </div>

        <div className="pointer-events-none absolute inset-y-0 z-40 w-0.5 -translate-x-px bg-ink" style={{ left: `${split}%` }} />
        <div className="pointer-events-none absolute inset-y-0 z-40 grid w-14 -translate-x-7 place-items-center" style={{ left: `${split}%` }}>
          <span className="grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-paper font-[family-name:var(--font-display)] text-sm font-extrabold">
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
        Drag the divider, or use the slider. Left is {domain}
        {before.kind === "live" ? ", loading live right now." : " as captured this week."}
      </p>
    </>
  );
}
