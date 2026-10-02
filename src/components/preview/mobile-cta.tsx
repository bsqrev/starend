"use client";

import { useEffect, useState } from "react";
import { buttonVariants } from "@/components/evacor-ui/button";
import { cn } from "@/components/evacor-ui/cn";
import CtaLink from "./cta-link";

/**
 * Phone-only booking bar: appears once the visitor is past the intro, hides at the final call to action.
 * It is the page's one accent button while it shows; the final call to action takes over when this hides.
 */
export default function MobileCta({ calLink, label }: { calLink: string; label: string }) {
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
    // It floats over the page, so it is opaque (bg-raised).
    <div
      aria-hidden={!visible}
      inert={!visible}
      className={cn(
        "fixed inset-x-0 bottom-0 z-50 border-t border-bd-active bg-raised px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] transition-transform md:hidden",
        visible
          ? "translate-y-0 duration-(--dur-3) ease-(--spring)"
          : "translate-y-full duration-(--dur-2) ease-(--ease-in)",
      )}
    >
      <CtaLink href={calLink} where="sticky" className={cn(buttonVariants({ variant: "accent" }), "flex h-12 w-full items-center justify-center text-[15px]")}>
        {label}
      </CtaLink>
    </div>
  );
}
