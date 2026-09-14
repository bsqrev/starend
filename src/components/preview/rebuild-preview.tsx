"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import {
  ExternalLink,
  Keyboard,
  Laptop,
  Loader2,
  Maximize2,
  Minimize2,
  Monitor,
  RotateCcw,
  Smartphone,
  Tablet,
  X,
  type LucideIcon,
} from "lucide-react";

type Props = {
  url: string;
  /** Lets the side-by-side accept click reports from the rebuild shown here. */
  frameRef: RefObject<HTMLIFrameElement | null>;
  onClose: () => void;
};

type DeviceKey = "desktop" | "laptop" | "tablet" | "phone";
type Zoom = "fit" | "actual";

/** Sizes the rebuild renders at. Desktop and laptop fill the window's height; tablet and phone are fixed frames. */
const DEVICES: Record<DeviceKey, { label: string; width: number; height: number | null; icon: LucideIcon; shortcut: string }> = {
  desktop: { label: "Desktop", width: 1440, height: null, icon: Monitor, shortcut: "1" },
  laptop: { label: "Laptop", width: 1280, height: null, icon: Laptop, shortcut: "2" },
  tablet: { label: "Tablet", width: 768, height: 1024, icon: Tablet, shortcut: "3" },
  phone: { label: "Phone", width: 390, height: 844, icon: Smartphone, shortcut: "4" },
};
const ORDER: DeviceKey[] = ["desktop", "laptop", "tablet", "phone"];

/** Canvas around a framed device, like the space around a frame in Figma. */
const FRAME_PAD = 40;
const HIDE_DELAY_MS = 350;
const HINT_MS = 3500;

const SHORTCUTS: Array<[string, string]> = [
  ["Esc", "Close"],
  ["R", "Restart from the first page"],
  ["Z", "Fit to window or actual size"],
  ["F", "Full screen"],
  ["1-4", "Desktop, laptop, tablet, phone"],
  ["?", "Show shortcuts"],
];

const TOOL =
  "grid h-9 w-9 shrink-0 place-items-center rounded-[4px] text-[#e6e6e6] transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-bsq-accent [&_svg]:h-4 [&_svg]:w-4";

function ToolButton({
  label,
  title,
  onClick,
  pressed,
  children,
}: {
  label: string;
  title: string;
  onClick: () => void;
  pressed?: boolean;
  children: ReactNode;
}) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={title} aria-pressed={pressed} className={`${TOOL} ${pressed ? "bg-white/15" : ""}`}>
      {children}
    </button>
  );
}

/**
 * The rebuild on its own, presented like a Figma prototype: the site on a grey
 * canvas, a toolbar that slides in only when the mouse reaches the top edge
 * (device, zoom, restart, new tab, full screen, shortcuts, close), and keyboard
 * shortcuts. Touch screens have no hover, so there the toolbar stays visible.
 */
export default function RebuildPreview({ url, frameRef, onClose }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [device, setDevice] = useState<DeviceKey>("desktop");
  const [zoom, setZoom] = useState<Zoom>("fit");
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toolbar, setToolbar] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [hint, setHint] = useState(true);
  const [touch, setTouch] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });

  let host = url;
  try {
    host = new URL(url).host;
  } catch {
    // keep the raw URL
  }

  const showToolbar = useCallback((autoHideMs?: number) => {
    window.clearTimeout(hideTimer.current);
    setToolbar(true);
    if (autoHideMs) hideTimer.current = window.setTimeout(() => setToolbar(false), autoHideMs);
  }, []);
  const hideToolbarSoon = useCallback(() => {
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setToolbar(false), HIDE_DELAY_MS);
  }, []);

  const restart = useCallback(() => {
    setLoading(true);
    setReloadKey((key) => key + 1);
  }, []);
  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void rootRef.current?.requestFullscreen();
  }, []);
  const close = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    onCloseRef.current();
  }, []);
  const toggleZoom = useCallback(() => setZoom((z) => (z === "fit" ? "actual" : "fit")), []);

  useEffect(() => {
    setTouch(window.matchMedia("(hover: none)").matches);
    setCanFullscreen(Boolean(document.fullscreenEnabled));
    const html = document.documentElement;
    html.classList.add("bsq-overlay-open");
    const measure = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    measure();
    window.addEventListener("resize", measure);
    const onFullscreenChange = () => setFullscreen(document.fullscreenElement === rootRef.current);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    const hintTimer = window.setTimeout(() => setHint(false), HINT_MS);
    return () => {
      html.classList.remove("bsq-overlay-open");
      window.removeEventListener("resize", measure);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      window.clearTimeout(hintTimer);
      window.clearTimeout(hideTimer.current);
    };
  }, []);

  // Shortcuts work while focus is on this page. After a click inside the rebuild, keys
  // go to the rebuild (another site's frame) until focus comes back, e.g. via the toolbar.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (e.key === "Escape") {
        if (shortcutsOpen) setShortcutsOpen(false);
        else close();
        return;
      }
      const nextDevice = ORDER.find((key) => DEVICES[key].shortcut === e.key);
      const key = e.key.toLowerCase();
      if (nextDevice) setDevice(nextDevice);
      else if (key === "r") restart();
      else if (key === "z") toggleZoom();
      else if (key === "f" && document.fullscreenEnabled) toggleFullscreen();
      else if (e.key === "?") setShortcutsOpen((open) => !open);
      else return;
      e.preventDefault();
      // Show the toolbar for a moment so the change is visible.
      showToolbar(1500);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, restart, showToolbar, shortcutsOpen, toggleFullscreen, toggleZoom]);

  const spec = DEVICES[device];
  const framed = spec.height !== null;
  const availW = Math.max(1, size.w - (framed ? FRAME_PAD * 2 : 0));
  const availH = Math.max(1, size.h - (framed ? FRAME_PAD * 2 : 0));
  // Desktop grows to fill a wider window; the other devices keep their width.
  const renderW = device === "desktop" ? Math.max(spec.width, size.w) : spec.width;
  const fitScale = framed ? Math.min(1, availW / spec.width, availH / (spec.height ?? 1)) : Math.min(1, availW / renderW);
  const scale = zoom === "actual" || !size.w ? 1 : fitScale;
  const renderH = framed ? (spec.height ?? 0) : size.h / scale;
  const toolbarVisible = touch || toolbar || shortcutsOpen;

  return createPortal(
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Full preview of the rebuild"
      className="fixed inset-0 z-[200] bg-[#1e1e1e] font-display text-[#e6e6e6]"
    >
      <div className={`absolute inset-0 ${zoom === "actual" ? "overflow-auto" : "overflow-hidden"}`}>
        <div
          className="flex min-h-full min-w-full [align-items:safe_center] [justify-content:safe_center]"
          style={{ padding: framed ? FRAME_PAD : 0 }}
        >
          <div
            className={`relative shrink-0 overflow-hidden bg-white ${
              framed ? "rounded-[24px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] ring-[6px] ring-[#0b0b0b]" : ""
            }`}
            style={{ width: renderW * scale, height: renderH * scale }}
          >
            <iframe
              key={reloadKey}
              ref={frameRef}
              src={url}
              title="The rebuild, full preview"
              onLoad={() => setLoading(false)}
              className="absolute left-0 top-0 origin-top-left border-0 bg-white"
              style={{ width: renderW, height: renderH, transform: scale < 1 ? `scale(${scale})` : undefined }}
            />
          </div>
        </div>
      </div>

      {loading && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="flex items-center gap-2 rounded-full bg-black/75 px-4 py-2 text-[13px] text-white">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading the rebuild
          </span>
        </div>
      )}

      {/* The toolbar lives in a thin strip along the top edge and only slides in while the mouse is there. */}
      <div
        className={`absolute inset-x-0 top-0 z-10 ${touch ? "" : toolbarVisible ? "h-[72px]" : "h-3"}`}
        onPointerEnter={() => showToolbar()}
        onPointerLeave={() => {
          if (!shortcutsOpen) hideToolbarSoon();
        }}
        onFocus={() => showToolbar()}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null) && !shortcutsOpen) hideToolbarSoon();
        }}
      >
        <div
          role="toolbar"
          aria-label="Preview options"
          className={`flex h-14 items-center gap-1 overflow-x-auto border-b border-white/10 bg-[#2c2c2c]/95 px-2 text-[13px] shadow-[0_8px_24px_-12px_rgba(0,0,0,0.7)] backdrop-blur transition-all duration-200 sm:gap-2 sm:px-3 ${
            toolbarVisible ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-full opacity-0"
          }`}
        >
          <ToolButton label="Close full preview" title="Close (Esc)" onClick={close}>
            <X />
          </ToolButton>
          <span className="hidden min-w-0 max-w-[260px] truncate px-1 text-[#b3b3b3] md:block" title={url}>
            {host}
          </span>

          <div role="radiogroup" aria-label="Device" className="mx-auto flex shrink-0 items-center rounded-[6px] bg-black/30 p-0.5">
            {ORDER.map((key) => {
              const d = DEVICES[key];
              const Icon = d.icon;
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={device === key}
                  aria-label={d.label}
                  title={`${d.label} (${d.shortcut})`}
                  onClick={() => setDevice(key)}
                  className={`flex h-9 items-center gap-1.5 rounded-[4px] px-2.5 transition-colors ${
                    device === key ? "bg-white/15 text-white" : "text-[#b3b3b3] hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  <span className="hidden lg:inline">{d.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={toggleZoom}
            aria-label={zoom === "fit" ? "Show at actual size" : "Fit to window"}
            title="Fit to window or actual size (Z)"
            className="h-9 shrink-0 rounded-[4px] px-2.5 tabular-nums text-[#e6e6e6] transition-colors hover:bg-white/10"
          >
            {zoom === "fit" ? `Fit · ${Math.round(scale * 100)}%` : "100%"}
          </button>
          <ToolButton label="Restart" title="Restart from the first page (R)" onClick={restart}>
            <RotateCcw />
          </ToolButton>
          <a href={url} target="_blank" rel="noreferrer" aria-label="Open in a new tab" title="Open in a new tab" className={TOOL}>
            <ExternalLink />
          </a>
          {canFullscreen && (
            <ToolButton label={fullscreen ? "Exit full screen" : "Full screen"} title={fullscreen ? "Exit full screen (F)" : "Full screen (F)"} onClick={toggleFullscreen}>
              {fullscreen ? <Minimize2 /> : <Maximize2 />}
            </ToolButton>
          )}
          {!touch && (
            <div className="relative shrink-0">
              <ToolButton label="Keyboard shortcuts" title="Keyboard shortcuts (?)" onClick={() => setShortcutsOpen((open) => !open)} pressed={shortcutsOpen}>
                <Keyboard />
              </ToolButton>
            </div>
          )}
        </div>

        {shortcutsOpen && (
          <div className="absolute right-3 top-16 w-72 rounded-[8px] border border-white/10 bg-[#2c2c2c] p-4 text-[13px] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.8)]">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8c8c8c]">Keyboard shortcuts</p>
            <dl className="space-y-2">
              {SHORTCUTS.map(([keys, action]) => (
                <div key={keys} className="flex items-center justify-between gap-3">
                  <dt className="text-[#e6e6e6]">{action}</dt>
                  <dd>
                    <kbd className="rounded-[4px] border border-white/15 bg-black/30 px-1.5 py-0.5 font-mono text-[11.5px] text-white">{keys}</kbd>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[12px] leading-relaxed text-[#8c8c8c]">
              After clicking inside the site, keys go to the site. Use the toolbar to get them back.
            </p>
          </div>
        )}
      </div>

      {!touch && hint && (
        <div className="pointer-events-none absolute inset-x-0 bottom-6 z-10 flex justify-center px-4">
          <span className="rounded-full bg-black/80 px-4 py-2 text-center text-[13px] text-white shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)]">
            Move to the top edge for options · Esc to close · ? for shortcuts
          </span>
        </div>
      )}
    </div>,
    document.body,
  );
}
