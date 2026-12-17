"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import BookingCalendar from "@/components/preview/booking-calendar";
import { KHALED_PHOTO } from "./prospect-content";

/**
 * "Book a walkthrough": the booking calendar in a popup. Any link to #book opens it (the intro, the
 * audit, the process and the closing call), as does the audit modal's "Book 15 minutes". Escape and the
 * close button close it; Tab stays inside while it is open, and focus returns to what opened it.
 */
export default function BookingPopup() {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const lastRef = useRef<HTMLElement | null>(null);
  const openRef = useRef(false);

  const show = () => {
    if (openRef.current) return;
    openRef.current = true;
    lastRef.current = document.activeElement as HTMLElement | null;
    setOpen(true);
    requestAnimationFrame(() => {
      setShown(true);
      const pop = document.getElementById("bkPop");
      if (pop) pop.scrollTop = 0;
      pop?.querySelector<HTMLButtonElement>(".bkp-x")?.focus();
    });
  };

  const hide = () => {
    if (!openRef.current) return;
    openRef.current = false;
    setShown(false);
    window.setTimeout(() => setOpen(false), 220);
    lastRef.current?.focus?.();
  };

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const link = target?.closest?.('a[href="#book"]');
      if (link) {
        e.preventDefault();
        show();
        return;
      }
      if (openRef.current && (target === e.currentTarget || target?.closest?.(".bkp-x"))) hide();
    };
    const onBookEvent = () => show();
    const onKey = (e: KeyboardEvent) => {
      if (!openRef.current) return;
      if (e.key === "Escape") {
        hide();
        return;
      }
      if (e.key !== "Tab") return;
      const pop = document.getElementById("bkPop");
      const box = boxRef.current;
      if (!pop || !box) return;
      const items = Array.from(box.querySelectorAll<HTMLElement>("button,a[href],input,select,textarea")).filter((el) => !(el as HTMLButtonElement).disabled);
      if (!items.length) return;
      const i = items.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        items[items.length - 1]?.focus();
      } else if (!e.shiftKey && i === items.length - 1) {
        e.preventDefault();
        items[0]?.focus();
      }
    };
    window.addEventListener("click", onClick, true);
    window.addEventListener("bsq:open-book", onBookEvent);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("bsq:open-book", onBookEvent);
      document.removeEventListener("keydown", onKey);
    };
    // The handlers only read refs, so they are registered once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      id="bkPop"
      className={`bkp${open ? " open" : ""}${shown ? " on" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Book a walkthrough"
      onClick={(e) => {
        if (e.target === e.currentTarget) hide();
      }}
    >
      <div className="bkp-box" ref={boxRef}>
        <button type="button" className="bkp-x" aria-label="Close" onClick={hide}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
          <Image src={KHALED_PHOTO} alt="" width={44} height={44} style={{ borderRadius: 4, objectFit: "cover" }} />
          <div>
            <b style={{ display: "block", fontWeight: 500, fontSize: 14 }}>Khaled Farhad</b>
            <span style={{ fontSize: 12, color: "#9DA3A4" }}>Founder &amp; CEO</span>
          </div>
        </div>
        <BookingCalendar />
      </div>
    </div>
  );
}
