"use client";

import { useEffect, useRef, useState } from "react";
import Cal, { getCalApi } from "@calcom/embed-react";
import { useTrack } from "./tracker";

/** The strategy call on Cal.com. The namespace keeps this embed's settings apart from any other Cal embed. */
const NAMESPACE = "strategy";
const CAL_LINK = "khaledfarhad/strategy";
/** Height of the footer strip under the booker in Cal's frame (measured: the card ends 81px above the frame's bottom; 72 leaves a hair of margin). */
const CAL_FOOTER_PX = 72;

/** Cal takes colours as strings, so resolve the design-system tokens instead of writing hex. */
function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** The booking calendar, inline in the "Book a call" section: the meeting is booked on the page itself. */
function BookingFrame() {
  const track = useTrack();
  const trackRef = useRef(track);
  trackRef.current = track;
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Clicking into Cal's frame moves focus into it: that is the start of picking a time, and all a browser
  // lets the page see of it (the booker is another origin). Reported once per visit.
  useEffect(() => {
    let started = false;
    const check = () => {
      if (started) return;
      const frame = wrapperRef.current?.querySelector("iframe");
      if (frame && document.activeElement === frame) {
        started = true;
        trackRef.current({ type: "BOOKING_START", data: {} });
      }
    };
    // Focus lands in the frame just after the window blurs.
    const onBlur = () => window.setTimeout(check, 0);
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, []);

  useEffect(() => {
    let off: (() => void) | undefined;
    let cancelled = false;

    (async () => {
      const cal = await getCalApi({ namespace: NAMESPACE });
      if (cancelled) return;
      cal("ui", {
        theme: "dark",
        // Monochrome: the page's one accent is not spent on a third-party frame.
        cssVarsPerTheme: { light: { "cal-brand": token("--t1") }, dark: { "cal-brand": token("--t1") } },
        hideEventTypeDetails: true,
        layout: "month_view",
      });
      // Picking a slot is this page's equivalent of the old booking-link click.
      cal("on", {
        action: "bookingSuccessful",
        callback: () => trackRef.current({ type: "CTA_CLICK", data: { href: `cal:${CAL_LINK}`, where: "booking" } }),
      });
      off = () => cal("off", { action: "bookingSuccessful", callback: () => {} });
    })();

    return () => {
      cancelled = true;
      off?.();
    };
  }, []);

  // The "Cal.com" wordmark sits in a footer strip at the bottom of Cal's own frame, which the page cannot restyle
  // from outside. So the frame is cropped: the clip box hides the strip's height (CAL_FOOTER_PX) below the booker.
  return (
    <div ref={wrapperRef} className="min-h-[320px] w-full overflow-hidden">
      <div style={{ marginBottom: -CAL_FOOTER_PX }}>
        <Cal
          namespace={NAMESPACE}
          calLink={CAL_LINK}
          style={{ width: "100%", height: "100%", overflow: "auto" }}
          config={{ layout: "month_view", useSlotsViewOnSmallScreen: "true", theme: "dark" }}
        />
      </div>
    </div>
  );
}

/**
 * Cal.com's script, frame and cookies load only when the visitor is within a screen or so of the booking section,
 * not on page open: it keeps a third party out of the first paint (it was holding up the largest paint) and
 * means a visitor who never reaches the section never talks to app.cal.com at all.
 */
export default function BookingCalendar() {
  const holder = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const node = holder.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "800px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={holder} className="min-h-[320px] w-full">
      {near ? <BookingFrame /> : null}
    </div>
  );
}
