"use client";

import { useTrack } from "./tracker";

/** The booking link. Records the click without delaying navigation. */
export default function CtaLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const track = useTrack();

  return (
    <a href={href} className={className} onClick={() => track({ type: "CTA_CLICK", data: { href } })}>
      {children}
    </a>
  );
}
