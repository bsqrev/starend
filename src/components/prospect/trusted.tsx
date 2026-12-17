"use client";

import { useTrack } from "@/components/preview/tracker";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { BRAND_LOGOS } from "./brand-logos";
import { TESTIMONIALS } from "./prospect-content";

type Industry = "all" | "legal" | "healthcare" | "finance";
const TAGS: ReadonlyArray<{ key: Industry; label: string }> = [
  { key: "all", label: "All" },
  { key: "legal", label: "Legal" },
  { key: "healthcare", label: "Healthcare" },
  { key: "finance", label: "Finance" },
];

/** Client quotes rotate every 5.2 seconds, and stop while the visitor is on them. */
const QUOTE_MS = 5200;
const ARROW_UP_RIGHT = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M7 17L17 7M7 7h10v10" stroke="#0A0C0B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function Logo({ id, name, svg, width }: { id: string; name: string; svg: string; width: number }) {
  return (
    <li
      className={id}
      role="img"
      aria-label={name}
      style={{ ["--w" as string]: `${width}px` } as CSSProperties}
      // Trusted markup: the design's SVG logos, shipped with the repo (see brand-logos.ts).
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export default function Trusted() {
  const track = useTrack();
  const [industry, setIndustry] = useState<Industry>("all");
  const [quote, setQuote] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const quoteTimer = useRef<number | undefined>(undefined);
  const count = TESTIMONIALS.length;

  const logos = useMemo(() => BRAND_LOGOS.filter((l) => industry === "all" || l.industry === industry), [industry]);

  // The section's heading and tags rise in once it is on screen.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !("IntersectionObserver" in window)) {
      setRevealed(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Quotes: the design's rotation. Pause while hovered; the loop stops for reduced motion.
  const startQuotes = () => {
    window.clearInterval(quoteTimer.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    quoteTimer.current = window.setInterval(() => setQuote((q) => (q + 1) % count), QUOTE_MS);
  };
  const stopQuotes = () => window.clearInterval(quoteTimer.current);
  useEffect(() => {
    startQuotes();
    return stopQuotes;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  // The logo strip scrolls in a loop. Enough copies are drawn to cover the strip whatever the filter.
  const setWidth = logos.reduce((sum, l) => sum + l.width + 28, 0) || 1;
  const copies = Math.max(1, Math.ceil(1200 / setWidth));
  const loop = Array.from({ length: copies }, () => logos).flat();
  const duration = Math.max(12, Math.round((setWidth * copies) / 55));

  return (
    <section id="trusted" data-section="trusted" ref={sectionRef} className={`wrap sec${revealed ? "" : " tr-pre"}`} aria-label="Selected clients">
      <div className="slabel">
        <b>004</b>
        <span>Selected clients</span>
        <em>({BRAND_LOGOS.length})</em>
      </div>
      <div className="tb-head">
        <div>
          <div className="tb-num" aria-hidden="true">
            {BRAND_LOGOS.length}
          </div>
          <h2 className="tb-h">Trusted Brands</h2>
        </div>
        <a
          href="#book"
          className="pill-cta tb-cta"
          data-track-skip
          onClick={() => track({ type: "CTA_CLICK", data: { href: "#book", where: "intro" } })}
        >
          <span>Book a walkthrough</span> <span className="ar" aria-hidden="true">{ARROW_UP_RIGHT}</span>
        </a>
      </div>
      <div className="tb-body">
        <div className="tb-tags" role="group" aria-label="Filter clients by industry">
          {TAGS.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`tb-tag${industry === t.key ? " on" : ""}`}
              aria-pressed={industry === t.key}
              onClick={() => setIndustry(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="tb-right">
          <div className="tb-mq" style={{ order: 1 }}>
            <ul className="tr-g" aria-label="Selected clients" style={{ ["--tb-dur" as string]: `${duration}s` } as CSSProperties}>
              {loop.map((l, i) => (
                <Logo key={`${l.id}-${i}`} id={l.id} name={l.name} svg={l.svg} width={l.width} />
              ))}
            </ul>
          </div>
          <div
            className="tq-w"
            style={{ order: 2 }}
            aria-roledescription="carousel"
            aria-label="Client words"
            onMouseEnter={stopQuotes}
            onMouseLeave={startQuotes}
          >
            <div className="tq-st-wrap">
              {TESTIMONIALS.map((t, i) => {
                const offset = ((i - quote + count + (count >> 1)) % count) - (count >> 1);
                return (
                  <figure key={t.name} className="tq" data-i={i} data-p={offset} aria-hidden={offset ? "true" : "false"}>
                    <figcaption>
                      <span className="tq-id">
                        <i className="tq-av" aria-hidden="true">
                          {t.initials}
                        </i>
                        <span>
                          <b>{t.name}</b>
                          <small>{t.role}</small>
                        </span>
                      </span>
                      <em className="tq-st">
                        <u>{t.rating}</u>
                        <i aria-hidden="true">★★★★★</i>
                      </em>
                    </figcaption>
                    <blockquote>{t.quote}</blockquote>
                  </figure>
                );
              })}
            </div>
            <div className="tq-ct">
              <div className="tq-dots">
                {TESTIMONIALS.map((t, i) => (
                  <button key={t.name} type="button" aria-label={`Quote ${i + 1}`} className={i === quote ? "on" : undefined} onClick={() => setQuote(i)} />
                ))}
              </div>
              <div className="tq-ar">
                <button type="button" className="pv" aria-label="Previous" onClick={() => setQuote((q) => (q - 1 + count) % count)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M19 12H5M11 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button type="button" className="nx" aria-label="Next" onClick={() => setQuote((q) => (q + 1) % count)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="tb-sr" role="status" aria-live="polite">
        {`Showing ${logos.length} of ${BRAND_LOGOS.length} clients`}
      </p>
    </section>
  );
}
