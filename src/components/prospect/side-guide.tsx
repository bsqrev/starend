"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { LOGO_PHOTO } from "./prospect-content";

const LINKS = [
  { id: "top", label: "Intro" },
  { id: "audit", label: "Findings" },
  { id: "plan", label: "Your list" },
  { id: "process", label: "Process" },
  { id: "trusted", label: "Trusted" },
  { id: "faq", label: "FAQ" },
] as const;

/** The floating logo (back to the top) and the section guide on the right, which follows the section in view. */
export default function SideGuide({ hasAudit }: { hasAudit: boolean }) {
  const links = useMemo(() => LINKS.filter((l) => hasAudit || l.id !== "audit"), [hasAudit]);
  const [current, setCurrent] = useState<string>("top");

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const visible: Record<string, boolean> = {};
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible[e.target.id] = e.isIntersecting;
        const hit = links.find((l) => visible[l.id]);
        if (hit) setCurrent(hit.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const l of links) {
      const el = document.getElementById(l.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [links]);

  return (
    <>
      <a href="#top" className="fl-logo" id="flLogo" aria-label="Brandsquare, back to top">
        <Image src={LOGO_PHOTO} alt="Brandsquare" width={48} height={48} />
      </a>
      <nav className="sg" id="sideGuide" aria-label="Page sections">
        {links.map((l) => (
          <a
            key={l.id}
            href={`#${l.id}`}
            data-t={l.id}
            className={current === l.id ? "on" : undefined}
            aria-current={current === l.id ? "true" : undefined}
          >
            <span>{l.label}</span>
            <i />
          </a>
        ))}
      </nav>
    </>
  );
}
