"use client";

import { useEffect, useState } from "react";
import CtaLink from "./cta-link";

/** Phone-only booking bar: appears once the visitor is past the intro, hides at the final call to action. */
export default function MobileCta({ calLink }: { calLink: string }) {
  const [pastHero, setPastHero] = useState(false);
  const [atCta, setAtCta] = useState(false);

  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > window.innerHeight * 0.8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const cta = document.getElementById("cta");
    const observer = cta ? new IntersectionObserver(([entry]) => setAtCta(entry.isIntersecting)) : null;
    if (cta && observer) observer.observe(cta);

    return () => {
      window.removeEventListener("scroll", onScroll);
      observer?.disconnect();
    };
  }, []);

  const visible = pastHero && !atCta;

  return (
    // No data-section: a fixed bar is always on screen and would take the section time.
    <div
      aria-hidden={!visible}
      inert={!visible}
      className={`fixed inset-x-0 bottom-0 z-50 border-t border-bsq-line bg-bsq-page/90 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl transition-transform duration-300 md:hidden ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
    >
      <CtaLink
        href={calLink}
        className="flex h-12 w-full items-center justify-center rounded-[6px] bg-bsq-accent text-[15px] font-semibold text-bsq-on-accent"
      >
        Book 15 minutes
      </CtaLink>
    </div>
  );
}
