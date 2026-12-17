"use client";

import { useTrack } from "@/components/preview/tracker";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { KHALED_PHOTO, PROCESS_STEPS } from "./prospect-content";

/** How long one step stays on screen before the next one, and how long a visitor's own use pauses the loop. */
const STEP_MS = 6000;
const IDLE_MS = 2500;

const TALK_ARROW = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M7 17L17 7M8 7h9v9" stroke="#0A0C0B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** How we work: a timeline of five steps. One step is open at a time; the loop moves on by itself until the visitor uses it. */
export default function Process() {
  const track = useTrack();
  const [active, setActive] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const lastInteractionRef = useRef(0);
  const pausedRef = useRef(false);
  const firstRef = useRef(true);
  const n = PROCESS_STEPS.length;

  // Pause the loop while the section is off screen.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        const on = entries[0]?.isIntersecting ?? true;
        pausedRef.current = !on;
        if (on) el.removeAttribute("data-paused");
        else el.setAttribute("data-paused", "1");
      },
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The loop: every six seconds, unless the visitor is using the section right now.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = window.setInterval(() => {
      if (pausedRef.current) return;
      if (Date.now() - lastInteractionRef.current < IDLE_MS) return;
      setActive((k) => (k + 1) % n);
    }, STEP_MS);
    return () => window.clearInterval(id);
  }, [n]);

  // The open step rises in when it changes (not on first paint).
  useEffect(() => {
    if (firstRef.current) {
      firstRef.current = false;
      return;
    }
    const panel = panelRef.current;
    if (!panel || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    panel.animate([{ opacity: 0, transform: "translateX(18px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.7,.2,1)" });
  }, [active]);

  const choose = (k: number) => {
    lastInteractionRef.current = Date.now();
    setActive(k);
  };

  return (
    <section id="process" data-section="process" ref={sectionRef} className="wrap sec" aria-label="How we work" onPointerMove={() => (lastInteractionRef.current = Date.now())} onKeyDown={() => (lastInteractionRef.current = Date.now())}>
      <div className="slabel">
        <b>003</b>
        <span>How we work</span>
        <em>(5 steps)</em>
      </div>
      <div className="pr-wrap">
        <div className="pr-l">
          <h2 className="pr-h2">
            From audit to launch <em>in five clear steps.</em>
          </h2>
          <p className="pr-p">You see a real result in the first week, before you commit to anything.</p>
        </div>
        <div className="pr-tl" role="group" aria-label="Project timeline" style={{ ["--p" as string]: `${active * 20}%` } as React.CSSProperties}>
          <i className="pr-tl-line" aria-hidden="true" />
          <i className="pr-tl-fill" aria-hidden="true" />
          {PROCESS_STEPS.map((step, i) => (
            <button
              key={step.t}
              type="button"
              className={`pr-tn${i < active ? " done" : ""}${i === active ? " act" : ""}`}
              aria-current={i === active ? "step" : undefined}
              onClick={() => choose(i)}
            >
              <span className="pr-tm">
                <b>{String(i + 1).padStart(2, "0")}</b> <u>{step.day}</u>
              </span>
              <i className="pr-dot" aria-hidden="true" />
              <span className="pr-tt">{step.t}</span>
            </button>
          ))}
        </div>
        <ol className="pr-list">
          {PROCESS_STEPS.map((step, i) => {
            const on = i === active;
            return (
              <li key={step.t} className={`pr-i${on ? " on" : ""}`}>
                <button type="button" className="pr-h" aria-expanded={on} onClick={() => choose(i)}>
                  <span className="pr-n">{String(i + 1).padStart(2, "0")}</span>
                  <span className="pr-t">{step.t}</span>
                  <span className="pr-d">{step.day}</span>
                  <i className="pr-pm" aria-hidden="true" />
                </button>
                <div className="pr-o" ref={on ? panelRef : undefined}>
                  <span className="pr-big" aria-hidden="true" data-reveal-group="1">
                    <span className="pv-mono" data-reveal="status" style={{ animationDelay: "0s" }}>
                      {step.big}
                    </span>
                    <span data-reveal="status" style={{ animationDelay: ".45s" }} className={`pv-tg i-${step.tagInd}`}>
                      {step.tag}
                    </span>
                  </span>
                  <span className="pr-tx">
                    <span className="pr-ot">{step.t}</span>
                    <span className="pr-od">{step.od}</span>
                    <span className="pl-ch">
                      {step.chips.map((c) => (
                        <span key={c}>{c}</span>
                      ))}
                    </span>
                  </span>
                  <span className="pr-act">
                    <span className={`pl-free i-mint`}>
                      <i />
                      {step.day}
                    </span>
                    <a
                      href="#book"
                      className="pr-talk"
                      aria-label="Talk to Khaled Farhad"
                      data-track-skip
                      onClick={() => track({ type: "CTA_CLICK", data: { href: "#book", where: "intro" } })}
                    >
                      <Image src={KHALED_PHOTO} alt="" width={28} height={28} />
                      <span>Let’s talk</span>
                      <i aria-hidden="true">{TALK_ARROW}</i>
                    </a>
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
