"use client";

import { useEffect, useRef } from "react";
import Cal, { getCalApi } from "@calcom/embed-react";
import { useTrack } from "./tracker";

/** The strategy call on Cal.com. The namespace keeps this embed's settings apart from any other Cal embed. */
const NAMESPACE = "strategy";
const CAL_LINK = "khaledfarhad/strategy";

/** Cal takes colours as strings, so resolve the design-system tokens instead of writing hex. */
function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** The booking calendar, inline in the "Book a call" section: the meeting is booked on the page itself. */
export default function BookingCalendar() {
  const track = useTrack();
  const trackRef = useRef(track);
  trackRef.current = track;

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
        callback: () => trackRef.current({ type: "CTA_CLICK", data: { href: `cal:${CAL_LINK}` } }),
      });
      off = () => cal("off", { action: "bookingSuccessful", callback: () => {} });
    })();

    return () => {
      cancelled = true;
      off?.();
    };
  }, []);

  return (
    <div className="min-h-[500px] w-full">
      <Cal
        namespace={NAMESPACE}
        calLink={CAL_LINK}
        style={{ width: "100%", height: "100%", overflow: "auto" }}
        config={{ layout: "month_view", useSlotsViewOnSmallScreen: "true", theme: "dark" }}
      />
    </div>
  );
}
