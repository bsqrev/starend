"use client";

import { useTrack } from "@/components/preview/tracker";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PLAN_ITEMS, TEAM } from "./prospect-content";

type PlanItem = (typeof PLAN_ITEMS)[number];

/** Each option's small picture, as the design draws it (no measured figures). */
function PlanVisual({ icon }: { icon: PlanItem["icon"] }): ReactNode {
  switch (icon) {
    case "content":
      return (
        <>
          <span className="pv-big">Aa</span>
          <span className="pv-ln" />
          <span className="pv-ln s" />
          <span className="pv-tg i-coral">Copy</span>
        </>
      );
    case "security":
      return (
        <>
          <span className="pv-mono">https://</span>
          <span className="pv-tg i-sky">Backed up</span>
        </>
      );
    case "compliance":
      return (
        <>
          <span className="pv-mono">WCAG 2.2</span>
          <span className="pv-tg i-peri">Privacy</span>
        </>
      );
    case "technical":
      return (
        <>
          <span className="pv-flow">
            <span>Form</span>
            <em className="pv-wire">
              <b />
            </em>
            <span>CRM</span>
          </span>
          <span className="pv-tg i-mint">
            <u />
            Connected
          </span>
        </>
      );
  }
}

const pad = (n: number) => String(n).padStart(2, "0");

const CHEVRON_LEFT = (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const CHEVRON_RIGHT = (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const CROSS = (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
const ARROW = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The "What is included" builder: tick what you want us to take care of, put it in order, then book. */
export default function Plan() {
  const track = useTrack();
  // The order of this list IS the person's priority: the first ticked is the first priority.
  const [order, setOrder] = useState<string[]>([]);
  const sectionRef = useRef<HTMLElement>(null);
  const byId = (id: string) => PLAN_ITEMS.find((i) => i.id === id);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) el.removeAttribute("data-paused");
        else el.setAttribute("data-paused", "1");
      },
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const toggle = (id: string) => setOrder((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const move = (id: string, dir: -1 | 1) =>
    setOrder((prev) => {
      const p = prev.indexOf(id);
      const q = p + dir;
      if (p < 0 || q < 0 || q >= prev.length) return prev;
      const next = prev.slice();
      next.splice(p, 1);
      next.splice(q, 0, id);
      return next;
    });
  const remove = (id: string) => setOrder((prev) => prev.filter((x) => x !== id));

  const n = order.length;
  const ctaLabel = n ? `Let us take care of ${n === 1 ? "this 1" : `these ${n}`}` : "Book 15 minutes";

  return (
    <section id="plan" data-section="plan" ref={sectionRef} className="wrap sec" style={{ paddingTop: 64 }} aria-label="What is included">
      <div className="slabel">
        <b>002</b>
        <span>What is included</span>
        <em>(4)</em>
      </div>
      <div className="pl" id="schedule">
        <div className="pl-main">
          <article className="pl-design" aria-labelledby="plDT">
            <span className="pl-dk" aria-hidden="true">
              <span className="pv-nv">
                <i />
                <i />
                <i />
              </span>
              <span className="pv-ln" />
              <span className="pv-ln s" />
              <span className="pv-btn" />
              <span className="pv-tg i-mint">Yours to keep</span>
            </span>
            <div>
              <h3 id="plDT">Design</h3>
              <p>A complete base the whole site can be restructured from. Yours to use, with or without us.</p>
            </div>
            <span className="pl-free i-mint">
              <i />
              Free
            </span>
          </article>
          <div className="pl-oh">
            <span className="pl-eb" id="plOT">
              Optional help
            </span>
            <span className="pl-note">Tick what you would like us to take care of. Take it in part, in full, or not at all.</span>
          </div>
          <div className="pl-rows" id="scRows" role="group" aria-labelledby="plOT">
            {PLAN_ITEMS.map((item) => {
              const p = order.indexOf(item.id);
              const on = p > -1;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`pl-row${on ? " on" : ""}`}
                  role="checkbox"
                  aria-checked={on}
                  aria-label={item.t}
                  onClick={() => toggle(item.id)}
                >
                  <span className="pl-ic" aria-hidden="true">
                    <PlanVisual icon={item.icon} />
                  </span>
                  <span className="pl-tx">
                    <span className="pl-t">{item.t}</span>
                    <span className="pl-d">{item.d}</span>
                    <span className="pl-ch">
                      {item.c.map((c) => (
                        <span key={c}>{c}</span>
                      ))}
                    </span>
                  </span>
                  <span className="pl-sw" aria-hidden="true">
                    <i />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <aside className="pl-sum" aria-live="polite">
          <div className="pl-eb">Your list</div>
          <div className="pl-cnt" id="scCount">
            {n}
            <span> of {PLAN_ITEMS.length}</span>
          </div>
          <div className="pl-li">
            <div className="pl-fr">
              <span>Design</span>
              <b>Free</b>
            </div>
            <div id="scChips">
              {(
                order.map((id, k) => {
                  const item = byId(id);
                  if (!item) return null;
                  return (
                    <div key={id} className="pl-it" data-id={id}>
                      <span className="pl-pn">{pad(k + 1)}</span>
                      <div className="pl-ct">
                        <strong>{item.t}</strong>
                        <small>{item.c.join(", ")}</small>
                      </div>
                      <div className="pl-cc">
                        <button type="button" onClick={() => move(id, -1)} disabled={k === 0} aria-label={`Move ${item.t} earlier`}>
                          {CHEVRON_LEFT}
                        </button>
                        <button type="button" onClick={() => move(id, 1)} disabled={k === n - 1} aria-label={`Move ${item.t} later`}>
                          {CHEVRON_RIGHT}
                        </button>
                        <button type="button" onClick={() => remove(id)} aria-label={`Remove ${item.t}`}>
                          {CROSS}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
          <div className="vl-av" role="list" aria-label="Some of the team">
            <div className="vl-av-track">
              <div className="vl-av-set">
                {TEAM.map((m) => (
                  <Image key={m.name} src={m.src} alt={m.name} role="listitem" width={44} height={44} style={{ borderRadius: 2, objectFit: "cover", objectPosition: "top", border: "1px solid rgba(255,255,255,.12)" }} />
                ))}
              </div>
              <div className="vl-av-set vl-av-dup" aria-hidden="true">
                {TEAM.map((m) => (
                  <Image key={`d-${m.name}`} src={m.src} alt="" width={44} height={44} style={{ borderRadius: 2, objectFit: "cover", objectPosition: "top", border: "1px solid rgba(255,255,255,.12)" }} />
                ))}
              </div>
            </div>
          </div>
          <div className="tm">
            <span style={{ fontSize: 13, lineHeight: 1.6, color: "#9DA3A4" }}>The design stays free either way. We talk through the rest together.</span>
          </div>
          <a
            className="pl-cta"
            id="scCta"
            href="#book"
            data-track-skip
            onClick={() => track({ type: "CTA_CLICK", data: { href: "#book", where: "final" } })}
          >
            <span>{ctaLabel}</span>
            {ARROW}
          </a>
        </aside>
      </div>
    </section>
  );
}
