"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { KHALED_PHOTO } from "./prospect-content";

/**
 * "The full audit": the design's popup from the audit's Audit button. Escape, the close button or a
 * click on the backdrop closes it. "Book 15 minutes" closes it and opens the booking popup.
 * Tab stays inside the dialog while it is open, and focus returns to the button that opened it.
 */
export default function AuditModal({ open, onClose, total }: { open: boolean; onClose: () => void; total: number }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const shownRef = useRef(false);
  const lastRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      lastRef.current = document.activeElement as HTMLElement | null;
      shownRef.current = true;
      document.documentElement.style.overflow = "hidden";
      requestAnimationFrame(() => cardRef.current?.querySelector<HTMLButtonElement>(".ap-x")?.focus());
      return () => {
        document.documentElement.style.overflow = "";
      };
    }
    if (shownRef.current) {
      shownRef.current = false;
      lastRef.current?.focus?.();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !cardRef.current) return;
      const items = Array.from(cardRef.current.querySelectorAll<HTMLElement>("button,a[href]")).filter((el) => !(el as HTMLButtonElement).disabled);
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
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="ap on"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apH"
      onClick={(e) => {
        const target = e.target as HTMLElement;
        if (target === e.currentTarget || target.closest(".ap-x")) {
          onClose();
        } else if (target.closest(".ap-go")) {
          e.preventDefault();
          onClose();
          window.setTimeout(() => window.dispatchEvent(new Event("bsq:open-book")), 240);
        }
      }}
    >
      <div className="ap-card" ref={cardRef}>
        <button type="button" className="ap-x" aria-label="Close">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
        <div className="slabel" style={{ marginBottom: 28 }}>
          <b>001</b>
          <span>The full audit</span>
          <em>({total})</em>
        </div>
        <h2 id="apH">
          Hi, I’m Khaled.
          <br />
          <em>Let me show you the rest.</em>
        </h2>
        <p className="ap-p">
          What you see here is the first few of {total} things we found. On a short call, I go through all of them with you in plain words, so you know what matters and
          what can wait.
        </p>
        <ul className="ap-l">
          <li>
            <i aria-hidden="true" />
            All {total} findings, explained simply
          </li>
          <li>
            <i aria-hidden="true" />
            What to fix first, and what can wait
          </li>
          <li>
            <i aria-hidden="true" />
            Your design files, if you would like them
          </li>
        </ul>
        <div className="ap-f">
          <Image src={KHALED_PHOTO} alt="" width={40} height={40} />
          <div>
            <b>Khaled Farhad</b>
            <span>Co-Founder, Brandsquare</span>
          </div>
          <a href="#book" className="ap-go">
            Book 15 minutes
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}
