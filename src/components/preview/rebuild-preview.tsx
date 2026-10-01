"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import {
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
import { Button, IconButton } from "@/components/evacor-ui/button";
import { cn } from "@/components/evacor-ui/cn";
import { Kbd } from "@/components/evacor-ui/kbd";
import { labelClasses } from "@/components/evacor-ui/popup";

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
    <IconButton
      size="sm"
      onClick={onClick}
      aria-label={label}
      title={title}
      aria-pressed={pressed}
      className={cn("[&_svg]:size-4", pressed && "border-bd-active bg-fill1 text-t1")}
    >
      {children}
    </IconButton>
  );
}

/**
 * The rebuild on its own, presented like a Figma prototype: the site on the page's
 * near-black canvas, a toolbar that slides in only when the mouse reaches the top edge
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
    html.classList.add("pv-overlay-open");
    const measure = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    measure();
    window.addEventListener("resize", measure);
    const onFullscreenChange = () => setFullscreen(document.fullscreenElement === rootRef.current);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    const hintTimer = window.setTimeout(() => setHint(false), HINT_MS);
    return () => {
      html.classList.remove("pv-overlay-open");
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
      // Portalled to <body>, outside the page's own theme wrapper, so it states the Brand theme itself.
      data-theme="brand"
      className="fixed inset-0 z-[200] bg-page text-t-body"
    >
      <div className={`absolute inset-0 ${zoom === "actual" ? "overflow-auto" : "overflow-hidden"}`}>
        <div
          className="flex min-h-full min-w-full [align-items:safe_center] [justify-content:safe_center]"
          style={{ padding: framed ? FRAME_PAD : 0 }}
        >
          <div
            className={cn("relative shrink-0 overflow-hidden", framed && "rounded border border-solid border-bd-active")}
            // The 1px frame of a device sits outside the site's own pixels.
            style={{ width: renderW * scale + (framed ? 2 : 0), height: renderH * scale + (framed ? 2 : 0), backgroundColor: "Canvas", colorScheme: "light" }}
          >
            <iframe
              key={reloadKey}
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

      {/* The toolbar lives in a thin strip along the top edge and only slides in while the mouse is there. */}
      <div
        className={cn("absolute inset-x-0 top-0 z-10", !touch && (toolbarVisible ? "h-[72px]" : "h-3"))}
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
          // Floats over the site, so it is opaque. Slides in on --ease and out on --ease-in.
          className={cn(
            "flex h-14 items-center gap-1 overflow-x-auto border-b border-bd-active bg-raised px-2 text-[13px] transition-[transform,opacity] sm:gap-2 sm:px-3",
            toolbarVisible
              ? "translate-y-0 opacity-100 duration-(--dur-2) ease-(--ease)"
              : "pointer-events-none -translate-y-full opacity-0 duration-(--dur-1) ease-(--ease-in)",
          )}
        >
          <ToolButton label="Close full preview" title="Close (Esc)" onClick={close}>
            <X />
          </ToolButton>
          <div role="radiogroup" aria-label="Device" className="mx-auto flex shrink-0 items-center rounded border border-solid border-bd-chip bg-subtle p-0.5">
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
                  className={cn(
                    "flex h-9 cursor-pointer items-center gap-1.5 rounded border-0 px-2.5 text-[13px] transition-[background,color] duration-(--dur-1) ease-(--ease) pointer-coarse:min-h-11 pointer-coarse:min-w-11 pointer-coarse:justify-center",
                    device === key ? "bg-fill1 text-t1" : "bg-transparent text-t-muted hover:text-t1",
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  <span className="hidden lg:inline">{d.label}</span>
                </button>
              );
            })}
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={toggleZoom}
            aria-label={zoom === "fit" ? "Show at actual size" : "Fit to window"}
            title="Fit to window or actual size (Z)"
            className="shrink-0 tabular-nums pointer-coarse:h-11"
          >
            {zoom === "fit" ? `Fit · ${Math.round(scale * 100)}%` : "100%"}
          </Button>
          <ToolButton label="Restart" title="Restart from the first page (R)" onClick={restart}>
            <RotateCcw />
          </ToolButton>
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
          <div className="absolute right-3 top-16 w-72 rounded border border-solid border-bd-active bg-raised p-4 text-[13px]">
            <p className={cn(labelClasses, "mb-3 p-0")}>Keyboard shortcuts</p>
            <dl className="space-y-2">
              {SHORTCUTS.map(([keys, action]) => (
                <div key={keys} className="flex items-center justify-between gap-3">
                  <dt className="text-t-body">{action}</dt>
                  <dd className="m-0">
                    <Kbd>{keys}</Kbd>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[12px] leading-relaxed text-t-meta">
              After clicking inside the site, keys go to the site. Use the toolbar to get them back.
            </p>
          </div>
        )}
      </div>

      {!touch && hint && (
        <div className="pointer-events-none absolute inset-x-0 bottom-6 z-10 flex justify-center px-4">
          <span className="rounded-full border border-bd-active bg-raised px-4 py-2 text-center text-[13px] text-t1">
            Move to the top edge for options · Esc to close · ? for shortcuts
          </span>
        </div>
      )}
    </div>,
    document.body,
  );
}
