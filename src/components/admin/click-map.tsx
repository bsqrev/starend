"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type ClickMapPage = {
  path: string;
  clicks: { x: number; y: number; docWidth: number; docHeight: number }[];
};

const FRAME_WIDTH = 1440;
/** Long pages are cut off here; clicks below it still count in the list. */
const MAX_PAGE_HEIGHT = 12_000;

/**
 * Our rebuild rendered at 1440px with a dot where each desktop click landed.
 * Positions are stored relative to the page size the visitor saw, so they're
 * approximate when their window wasn't 1440px wide.
 */
export default function ClickMap({ rebuildUrl, pages }: { rebuildUrl: string; pages: ClickMapPage[] }) {
  const [path, setPath] = useState(pages[0]?.path ?? "/");
  const [width, setWidth] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const page = pages.find((p) => p.path === path) ?? pages[0];
  const pageHeight = useMemo(
    () => Math.min(MAX_PAGE_HEIGHT, Math.max(900, ...(page?.clicks.map((c) => c.docHeight) ?? []))),
    [page],
  );

  if (!page) return null;

  const scale = width / FRAME_WIDTH;
  let src = rebuildUrl;
  try {
    src = new URL(page.path, rebuildUrl).toString();
  } catch {
    // keep the rebuild's root
  }

  return (
    <div>
      {pages.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-1.5 text-[12.5px]">
          {pages.map((p) => (
            <button
              key={p.path}
              type="button"
              onClick={() => setPath(p.path)}
              aria-pressed={p.path === page.path}
              className={cn(
                "rounded-[3px] border px-2.5 py-1 font-mono",
                p.path === page.path ? "border-ev-fg bg-ev-fill text-ev-fg" : "border-ev-chip text-ev-muted hover:text-ev-fg",
              )}
            >
              {p.path} <span className="text-ev-faint">· {p.clicks.length}</span>
            </button>
          ))}
        </div>
      )}
      <div ref={boxRef} className="relative max-h-[720px] overflow-y-auto overflow-x-hidden rounded-[4px] border border-ev-panel bg-ev-fill">
        {width > 0 && (
          <div className="relative" style={{ height: pageHeight * scale }}>
            <iframe
              src={src}
              title={`Click map for ${page.path}`}
              tabIndex={-1}
              scrolling="no"
              className="pointer-events-none absolute left-0 top-0 origin-top-left border-0 bg-white"
              style={{ width: FRAME_WIDTH, height: pageHeight, transform: `scale(${scale})` }}
            />
            {page.clicks.map((click, i) => {
              const top = (click.y / click.docHeight) * pageHeight;
              if (top > MAX_PAGE_HEIGHT) return null;
              return (
                <span
                  key={i}
                  aria-hidden="true"
                  className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-ev-danger/70 shadow-[0_1px_4px_rgba(0,0,0,0.3)]"
                  style={{ left: (click.x / click.docWidth) * FRAME_WIDTH * scale, top: top * scale }}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
