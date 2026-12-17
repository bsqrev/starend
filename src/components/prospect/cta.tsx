"use client";

import { useTrack } from "@/components/preview/tracker";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { KHALED_PHOTO } from "./prospect-content";

/** The closing call: the title rises in on screen, the button nudges and pulses until it is used, and follows the pointer slightly. */
export default function Cta({ title, body }: { title: string; body: string }) {
  const track = useTrack();
  const sectionRef = useRef<HTMLElement>(null);
  const goRef = useRef<HTMLAnchorElement>(null);
  const [shown, setShown] = useState(false);
  const [used, setUsed] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!("IntersectionObserver" in window) || reduce) {
      setShown(true);
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            setShown(true);
            io.disconnect();
          }
        },
        { threshold: 0.15 },
      );
      io.observe(el);
      const timer = window.setTimeout(() => {
        if (el.getBoundingClientRect().top < window.innerHeight) setShown(true);
      }, 4000);
      const pause = new IntersectionObserver((entries) => {
        if (entries[0]?.isIntersecting) el.removeAttribute("data-paused");
        else el.setAttribute("data-paused", "1");
      });
      pause.observe(el);
      return () => {
        io.disconnect();
        pause.disconnect();
        window.clearTimeout(timer);
      };
    }
    return undefined;
  }, []);

  useEffect(() => {
    const go = goRef.current;
    if (!go || !window.matchMedia("(hover: hover)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const move = (e: MouseEvent) => {
      const r = go.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) / r.width;
      const y = (e.clientY - r.top - r.height / 2) / r.height;
      go.style.transform = `translate(${(x * 8).toFixed(1)}px,${(y * 6).toFixed(1)}px)`;
    };
    const leave = () => (go.style.transform = "");
    go.addEventListener("mousemove", move);
    go.addEventListener("mouseleave", leave);
    return () => {
      go.removeEventListener("mousemove", move);
      go.removeEventListener("mouseleave", leave);
    };
  }, []);

  return (
    <section id="cta" data-section="cta" ref={sectionRef} className={`wrap${shown ? " in" : ""}`} aria-label="Next step" style={{ paddingTop: 96, paddingBottom: 96 }}>
      <div className="cta-p">
        <div className="cta-top">
          <span>Next step</span>
          <span>Free · 15 minutes</span>
        </div>
        <div className="cta-b">
          <div className="cta-l">
            <h2 className="cta-h">
              <span className="cta-m">
                <span>{title}</span>
              </span>
            </h2>
            {body && <p className="cta-t">{body}</p>}
          </div>
          <div className="cta-c">
            <span className="cta-k">Book a meeting</span>
            <div className="cta-w">
              <Image src={KHALED_PHOTO} alt="" width={40} height={40} />
              <div>
                <b>Khaled Farhad</b>
                <span>Co-Founder, Brandsquare</span>
              </div>
            </div>
            <a
              href="#book"
              ref={goRef}
              className={`cta-go${used ? " used" : ""}`}
              data-track-skip
              onClick={() => {
                setUsed(true);
                track({ type: "CTA_CLICK", data: { href: "#book", where: "final" } });
              }}
            >
              Book a time
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M7 17L17 7M7 7h10v10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
