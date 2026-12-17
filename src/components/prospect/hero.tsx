"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Compare from "@/components/preview/compare";
import { useTrack } from "@/components/preview/tracker";
import type { PreviewModel } from "@/lib/preview-model";
import { KHALED_PHOTO } from "./prospect-content";

const DEFAULT_HEADLINE = "30 sec, that’s all any website gets to <span style=\"font-weight:500\">make a decision.</span>";
const DEFAULT_LEDE = "We studied your company closely and found things worth fixing.";

/** The talk card in the intro: a live clock above it, then the link to book. It fades in once it is on screen. */
function TalkCard({ name, role, label, href }: { name: string; role: string; label: string; href: string }) {
  const track = useTrack();
  const [now, setNow] = useState("");
  const [inView, setInView] = useState(false);
  const clockRef = useRef<HTMLTimeElement>(null);
  const cardRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) setInView(true);
    const card = cardRef.current;
    if (card && !reduce && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            setInView(true);
            io.disconnect();
          }
        },
        { threshold: 0.2 },
      );
      io.observe(card);
      return () => io.disconnect();
    }
    if (!reduce && !("IntersectionObserver" in window)) setInView(true);
    return undefined;
  }, []);

  // The clock ticks only while it is on screen.
  useEffect(() => {
    const tick = () => setNow(new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    tick();
    const el = clockRef.current;
    let id = 0;
    const on = () => {
      if (!id) id = window.setInterval(tick, 1000);
    };
    const off = () => {
      window.clearInterval(id);
      id = 0;
    };
    if (!("IntersectionObserver" in window) || !el) {
      on();
      return off;
    }
    const io = new IntersectionObserver((entries) => (entries[0]?.isIntersecting ? (tick(), on()) : off()));
    io.observe(el);
    return () => {
      io.disconnect();
      off();
    };
  }, []);

  return (
    <>
      <time ref={clockRef} className="lt-clock" aria-hidden="true" suppressHydrationWarning>
        {now}
      </time>
      <a
        href={href}
        ref={cardRef}
        data-track-skip
        className={`lt${inView ? " in" : ""}`}
        aria-label={`Talk to ${name}, ${role}`}
        onClick={() => track({ type: "CTA_CLICK", data: { href, where: "intro" } })}
      >
        <Image src={KHALED_PHOTO} alt={`${name}, ${role}`} width={56} height={56} />
        <span className="lt-tx">
          <span className="lt-eb">{label}</span>
          <span className="lt-nm">{name}</span>
          <span className="lt-rl">{role}</span>
        </span>
        <span className="lt-go" aria-hidden="true">
          <span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M7 17L17 7M8 7h9v9" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </span>
      </a>
    </>
  );
}

/** The intro: the headline and pitch, the talk card, and the side-by-side box under them. */
export default function Hero({ model }: { model: PreviewModel }) {
  const t = model.copy;
  return (
    <section id="top" data-section="top" className="wrap" style={{ paddingTop: 24 }}>
      <div className="vl-hero" style={{ animation: "prFadeUp .7s ease .1s both" }}>
        <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
          {model.headlineHtml ? (
            <h1
              style={{ margin: 0, maxWidth: 640, fontSize: "clamp(30px,3.6vw,46px)", lineHeight: 1.2, letterSpacing: "-0.02em", fontWeight: 400, textWrap: "pretty" }}
              dangerouslySetInnerHTML={{ __html: model.headlineHtml }}
            />
          ) : (
            <h1
              style={{ margin: 0, maxWidth: 640, fontSize: "clamp(30px,3.6vw,46px)", lineHeight: 1.2, letterSpacing: "-0.02em", fontWeight: 400, textWrap: "pretty" }}
              dangerouslySetInnerHTML={{ __html: DEFAULT_HEADLINE }}
            />
          )}
          <div className="hr-copy">
            <p className="hr-lead">{model.lede || DEFAULT_LEDE}</p>
            <p>We went through your whole business before reaching out, and found several detailed problems you will want to know about. Some are serious. All of them can be fixed, and we have already mapped where to start.</p>
            <p>We hand-pick the companies we partner with, and you are one of them. We would genuinely like to work with you. Give us 15 minutes and we will walk you through what we found.</p>
          </div>
        </div>
        <div className="lt-w" style={{ minWidth: 0 }}>
          <TalkCard name={t.talkName} role={t.talkRole} label={t.talkLabel} href={t.talkHref} />
        </div>
      </div>

      <div style={{ marginTop: 40 }}>
        <Compare
          before={model.before}
          after={model.after}
          labels={{ compare: t.compareLabel, fullPreview: t.compareFullPreview, scrollBelow: t.compareScrollBelow }}
        />
      </div>
    </section>
  );
}
