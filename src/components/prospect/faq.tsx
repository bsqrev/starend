"use client";

import { useTrack } from "@/components/preview/tracker";
import Image from "next/image";
import { useRef, useState } from "react";
import { KHALED_PHOTO } from "./prospect-content";

/** Questions, one open at a time. The first one starts open, as in the design. */
export default function Faq({ title, items }: { title: string; items: ReadonlyArray<{ q: string; a: string }> }) {
  const track = useTrack();
  const [open, setOpen] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  return (
    <section id="faq" data-section="faq" className="wrap fqs" aria-labelledby="fqH">
      <div className="slabel">
        <b>005</b>
        <span>FAQ</span>
        <em>({items.length})</em>
      </div>
      <div className="fqp">
        <div className="fqp-l">
          <h2 id="fqH">{title}</h2>
          <p className="fqp-sub">Still have questions? Book a call and we will walk you through everything.</p>
          <div className="fqp-talk">
            <a
              href="#book"
              aria-label="Talk to Khaled Farhad, Co-Founder, Brandsquare"
              data-track-skip
              onClick={() => track({ type: "CTA_CLICK", data: { href: "#book", where: "final" } })}
            >
              <Image src={KHALED_PHOTO} alt="Khaled Farhad" width={48} height={48} />
              <span>
                <small>Let’s talk</small>
                <b>Khaled Farhad</b>
                <em>Co-Founder, Brandsquare</em>
              </span>
              <span className="go" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path d="M7 17L17 7M8 7h9v9" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </a>
          </div>
        </div>
        <div className="fqp-list" id="fqList" ref={listRef}>
          {items.map((item, i) => (
            <details
              key={item.q}
              className="fqi"
              open={open === i}
              onToggle={(e) => {
                // One answer open at a time: opening this one closes the rest.
                if (e.currentTarget.open) setOpen(i);
                else if (open === i) setOpen(-1);
              }}
            >
              <summary>
                <span className="n">{String(i + 1).padStart(2, "0")}</span>
                <span className="q">{item.q}</span>
                <span className="pm" aria-hidden="true">
                  +
                </span>
              </summary>
              <div className="a">
                <p>{item.a}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
