"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/evacor-ui/button";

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
        <div className="mb-3 flex flex-wrap gap-1.5">
          {pages.map((p) => (
            <Button
              key={p.path}
              type="button"
              size="sm"
              variant={p.path === page.path ? "secondary" : "ghost"}
              onClick={() => setPath(p.path)}
              aria-pressed={p.path === page.path}
              className="font-mono"
            >
              {p.path} <span className="text-t-faint">· {p.clicks.length}</span>
            </Button>
          ))}
        </div>
      )}
      {/* The rebuild is a page of its own, shown in a frame: it keeps a hairline edge. */}
      <div ref={boxRef} className="relative max-h-[720px] overflow-x-hidden overflow-y-auto rounded border border-solid border-bd-rule bg-fill1">
        {width > 0 && (
          <div className="relative" style={{ height: pageHeight * scale }}>
            <iframe
              src={src}
              title={`Click map for ${page.path}`}
              tabIndex={-1}
              scrolling="no"
              className="pointer-events-none absolute top-0 left-0 origin-top-left border-0"
              style={{ width: FRAME_WIDTH, height: pageHeight, transform: `scale(${scale})` }}
            />
            {page.clicks.map((click, i) => {
              const top = (click.y / click.docHeight) * pageHeight;
              if (top > MAX_PAGE_HEIGHT) return null;
              return (
                <span
                  key={i}
                  aria-hidden="true"
                  className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-solid border-t1 bg-ind-crimson-b/70"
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
