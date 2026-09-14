"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

type Props = {
  url: string;
  /** Lets the side-by-side accept click reports from the rebuild shown here. */
  frameRef: RefObject<HTMLIFrameElement | null>;
  onClose: () => void;
};

/**
 * The rebuild on its own, filling the window: nothing else on screen. The close
 * button stays out of the way and only appears when the mouse reaches the top
 * edge. Touch screens have no hover, so there it sits in the corner. Escape closes too.
 */
export default function RebuildPreview({ url, frameRef, onClose }: Props) {
  const [revealed, setRevealed] = useState(false);
  const [touch, setTouch] = useState(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setTouch(window.matchMedia("(hover: none)").matches);
    const html = document.documentElement;
    html.classList.add("bsq-overlay-open");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      html.classList.remove("bsq-overlay-open");
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const visible = touch || revealed;

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Full preview of the rebuild" className="fixed inset-0 z-[200] bg-white">
      <iframe ref={frameRef} src={url} title="The rebuild, full preview" className="block h-full w-full border-0" />

      {/* A thin strip along the top edge reveals the button; it only grows while the mouse is up there. */}
      <div
        className={
          touch
            ? "absolute right-3 top-3"
            : `absolute inset-x-0 top-0 flex justify-center ${revealed ? "h-24 pt-4" : "h-3"}`
        }
        onPointerEnter={() => setRevealed(true)}
        onPointerLeave={() => setRevealed(false)}
      >
        <button
          type="button"
          onClick={() => onCloseRef.current()}
          onFocus={() => setRevealed(true)}
          onBlur={() => setRevealed(false)}
          aria-label="Close full preview"
          title="Close full preview"
          className={`grid h-11 w-11 place-items-center rounded-full bg-bsq-page/90 text-bsq-heading shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)] ring-1 ring-white/15 backdrop-blur transition-all duration-200 hover:bg-bsq-page focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bsq-accent ${
            visible ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-3 opacity-0"
          }`}
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </div>,
    document.body,
  );
}
