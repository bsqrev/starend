"use client";

import type { CtaPlace } from "@/lib/analytics";
import { useTrack } from "./tracker";

/** The booking link. Records the click, and which copy of the button it was, without delaying navigation. */
export default function CtaLink({
  href,
  where,
  className,
  children,
}: {
  href: string;
  where: CtaPlace;
  className?: string;
  children: React.ReactNode;
}) {
  const track = useTrack();

  return (
    // It reports itself, so the page-wide link tracking leaves it out.
    <a href={href} className={className} data-track-skip onClick={() => track({ type: "CTA_CLICK", data: { href, where } })}>
      {children}
    </a>
  );
}
