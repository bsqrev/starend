"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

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
    // Deliberately no data-section: a fixed bar is always on screen and would steal section time.
    <div
      aria-hidden={!visible}
      className={`fixed inset-x-0 bottom-0 z-50 border-t border-bsq-line bg-bsq-page/90 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl transition-transform duration-300 md:hidden ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
    >
      <a
        href={calLink}
        data-cta
        data-track="Book 15 minutes (sticky bar)"
        tabIndex={visible ? 0 : -1}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-[6px] bg-bsq-accent text-[15px] font-semibold text-bsq-on-accent"
      >
        Book 15 minutes <ArrowRight className="h-4 w-4" aria-hidden />
      </a>
    </div>
  );
}
