"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Loader2, X } from "lucide-react";
import { IconButton } from "@/components/evacor-ui/button";
import { cn } from "@/components/evacor-ui/cn";

type Props = {
  url: string;
  /** Lets the side-by-side accept click reports from the rebuild shown here. */
  frameRef: RefObject<HTMLIFrameElement | null>;
  onClose: () => void;
};

/** The sites are desktop designs, so the rebuild always renders at desktop width and grows to fill a wider window. */
const DESKTOP_WIDTH = 1440;

const HIDE_DELAY_MS = 350;

type Corner = "left" | "right";
const CORNERS: Corner[] = ["left", "right"];

/**
 * The rebuild on its own, presented like a Figma prototype: the site on the page's near-black canvas and
 * nothing else. One round glass cross shows in whichever top corner the mouse goes to, left or right, and
 * only there: the middle of the top edge stays the site's. A slight dark patch behind it makes it read over
 * any site. It sits well below the edge: in full screen, macOS slides its own menu bar down when the mouse
 * touches the very top, and the cross must stay clear of that. Touch screens have no hover, so there the
 * cross is always visible, in the right corner. Esc also closes.
 */
export default function RebuildPreview({ url, frameRef, onClose }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [loading, setLoading] = useState(true);
  const [corner, setCorner] = useState<Corner | null>(null);
  const [touch, setTouch] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const showCorner = useCallback((which: Corner) => {
    window.clearTimeout(hideTimer.current);
    setCorner(which);
  }, []);
  const hideCornerSoon = useCallback(() => {
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setCorner(null), HIDE_DELAY_MS);
  }, []);

  const close = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    onCloseRef.current();
  }, []);

  useEffect(() => {
    setTouch(window.matchMedia("(hover: none)").matches);
    const html = document.documentElement;
    html.classList.add("pv-overlay-open");
    const measure = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    measure();
    window.addEventListener("resize", measure);
    /*
     * The preview takes over the whole screen, so the browser's tabs, address bar and bookmarks are
     * out of the way. The click that opened it is still fresh enough to allow this. Leaving full
     * screen (Esc, or the browser's own exit) is going back to the page, so it closes the preview too.
     * Where full screen isn't available (iPhone), the preview fills the window instead.
     */
    const root = rootRef.current;
    let enteredFullscreen = false;
    const onFullscreenChange = () => {
      if (document.fullscreenElement === root) enteredFullscreen = true;
      else if (enteredFullscreen) onCloseRef.current();
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    if (document.fullscreenEnabled) root?.requestFullscreen().catch(() => {});
    return () => {
      html.classList.remove("pv-overlay-open");
      window.removeEventListener("resize", measure);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      if (document.fullscreenElement === root) void document.exitFullscreen();
      window.clearTimeout(hideTimer.current);
    };
  }, []);

  // Esc works while focus is on this page. After a click inside the rebuild, keys go to the rebuild
  // (another site's frame); the browser's own full-screen exit still closes the preview then.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  const renderW = Math.max(DESKTOP_WIDTH, size.w);
  const scale = size.w ? Math.min(1, size.w / renderW) : 1;
  const renderH = size.h / scale;

  return createPortal(
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Full preview of the rebuild"
      // Portalled to <body>, outside the page's own theme wrapper, so it states the Brand theme itself.
      data-theme="brand"
      className="fixed inset-0 z-[200] bg-page text-t-body"
    >
      <div className="absolute inset-0 overflow-hidden">
        <div className="flex min-h-full min-w-full [align-items:safe_center] [justify-content:safe_center]">
          <div
            className="relative shrink-0 overflow-hidden"
            style={{ width: renderW * scale, height: renderH * scale, backgroundColor: "Canvas", colorScheme: "light" }}
          >
            <iframe
              ref={frameRef}
              src={url}
              title="The rebuild, full preview"
              onLoad={() => setLoading(false)}
              className="absolute left-0 top-0 origin-top-left border-0"
              style={{
                colorScheme: "light",
                width: renderW,
                height: renderH,
                transform: scale < 1 ? `scale(${scale})` : undefined,
              }}
            />
          </div>
        </div>
      </div>

      {loading && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="flex items-center gap-2 rounded-full border border-bd-active bg-raised px-4 py-2 text-[13px] text-t1">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Loading the rebuild
          </span>
        </div>
      )}

      {/*
       * One catch area per top corner (the site is in a frame, so the page gets no pointer events from it).
       * While a corner's cross shows, its area grows to hold it, so moving down to it keeps it there.
       * Hidden, the areas stay small so they cover as little of the site as they can.
       */}
      {CORNERS.map((which) => {
        const visible = touch ? which === "right" : corner === which;
        const side = which === "left" ? "left-0" : "right-0";
        return (
          <div
            key={which}
            className={cn("absolute top-0 z-10", side, !touch && (visible ? "h-[170px] w-[200px]" : "h-16 w-[120px]"))}
            onPointerEnter={() => showCorner(which)}
            onPointerLeave={hideCornerSoon}
            onFocus={() => showCorner(which)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) hideCornerSoon();
            }}
          >
            {/* The dark patch behind the cross: the page colour, a light touch around the cross, fading out inside its box. */}
            <div
              aria-hidden
              className={cn(
                "pointer-events-none absolute top-0 h-[170px] w-[200px] transition-opacity",
                side,
                visible ? "opacity-100 duration-(--dur-2) ease-(--ease)" : "opacity-0 duration-(--dur-1) ease-(--ease-in)",
              )}
              style={{
                background: `radial-gradient(ellipse 150px 84px at ${which === "left" ? "44px" : "calc(100% - 44px)"} 84px, color-mix(in srgb, var(--page) 42%, transparent), transparent)`,
              }}
            />
            <div className={cn("absolute top-16", which === "left" ? "left-6" : "right-6")}>
              {/* A round glass button with a white cross: the page's glass blur over a translucent fill, so the site shows through. */}
              <IconButton
                onClick={close}
                aria-label="Close full preview"
                title="Close (Esc)"
                tabIndex={visible ? 0 : -1}
                className={cn(
                  "rounded-full border border-solid text-t1 transition-[transform,opacity] pointer-coarse:size-11",
                  "hover:text-t1 hover:[background:color-mix(in_srgb,var(--t1)_28%,transparent)]",
                  visible
                    ? "translate-y-0 opacity-100 duration-(--dur-2) ease-(--ease)"
                    : "pointer-events-none -translate-y-2 opacity-0 duration-(--dur-1) ease-(--ease-in)",
                )}
                style={{
                  background: "color-mix(in srgb, var(--t1) 18%, transparent)",
                  borderColor: "color-mix(in srgb, var(--t1) 30%, transparent)",
                  backdropFilter: "var(--glass)",
                  WebkitBackdropFilter: "var(--glass)",
                }}
              >
                <X className="size-4" aria-hidden />
              </IconButton>
            </div>
          </div>
        );
      })}
    </div>,
    document.body,
  );
}
