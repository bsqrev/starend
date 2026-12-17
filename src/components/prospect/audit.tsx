"use client";

import { useTrack } from "@/components/preview/tracker";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Finding } from "@/lib/validation/preview";
import AuditModal from "./audit-modal";
import { KHALED_PHOTO, SOLVED_COUNT, SOLVED_ITEMS } from "./prospect-content";

type Filter = "solved" | "fix" | "ok";

/** The design's pill treatments: a problem is rose, a strength is green, a solved item is mint. */
const PROBLEM = { pill: "Needs fixing", color: "#EE7C80", border: "rgba(217,74,79,0.45)", bg: "rgba(217,74,79,0.1)" };
const STRENGTH = { pill: "Working well", color: "#6FD8A5", border: "rgba(96,205,150,0.4)", bg: "rgba(96,205,150,0.1)" };
const SOLVED_PILL = { pill: "Solved for you", color: "#7AE7CF", border: "rgba(122,231,207,0.4)", bg: "rgba(122,231,207,0.1)" };

const pillStyle = (p: { color: string; border: string; bg: string }): CSSProperties => ({
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  padding: "4px 12px",
  borderRadius: 999,
  border: `1px solid ${p.border}`,
  background: p.bg,
  color: p.color,
  fontSize: 12,
});

const ARROW_UP_RIGHT = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M7 17L17 7M8 7h9v9" stroke="#0A0C0B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The visual on each solved row (the design's illustrations, with no measured figures in them). */
const SOLVED_VISUAL: Record<string, React.ReactNode> = {
  tap: (
    <>
      <span className="pv-mono">Call now</span>
      <span className="pv-tg i-sky">Tap</span>
    </>
  ),
  phone: (
    <>
      <span className="pv-big">Every</span>
      <span className="pv-tg i-peri">Page</span>
    </>
  ),
  mic: (
    <>
      <span className="pv-mono">Voice</span>
      <span className="pv-tg i-mint">Up top</span>
    </>
  ),
  star: (
    <>
      <span className="pv-mono" style={{ color: "#F4B985" }}>
        ★★★★★
      </span>
      <span className="pv-tg i-coral">Reviews</span>
    </>
  ),
  lay: (
    <>
      <span className="pv-mono">One look</span>
      <span className="pv-tg i-slate">Design</span>
    </>
  ),
};

const TABS: ReadonlyArray<{ key: Filter; long: string; short: string }> = [
  { key: "solved", long: "Solved for you", short: "Solved" },
  { key: "fix", long: "To look at", short: "To look" },
  { key: "ok", long: "Working well", short: "Working" },
];

const HEADINGS: Record<Filter, (fix: number, ok: number) => [string, string]> = {
  solved: (fix) => [`We found ${fix} things.`, `We fixed ${SOLVED_COUNT}, free.`],
  fix: (fix) => [`${fix} to talk through.`, "Together, in 15 minutes."],
  ok: (_fix, ok) => [`${ok} already work well.`, "Keep them as they are."],
};

/** One finding, as the design draws it: the pill, the title, what was found. */
function FindingRow({ finding, strength }: { finding: Finding; strength: boolean }) {
  const p = strength ? STRENGTH : PROBLEM;
  return (
    <div className="fd-r">
      <span style={pillStyle(p)}>{p.pill}</span>
      <h4 style={{ margin: "16px 0 0", maxWidth: 640, fontSize: 22, lineHeight: 1.3, letterSpacing: "-0.01em", fontWeight: 500 }}>{finding.label}</h4>
      <div style={{ marginTop: 24, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: "24px 40px" }}>
        <div>
          <div className="k-lab">What we found</div>
          <ul className="dots" style={{ color: "#D9DCDC" }}>
            <li>
              <span>
                <strong style={{ fontWeight: 500, color: "#F7F6F2" }}>{finding.metric}</strong> {finding.detail}
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

/** A solved item: the design's row with its visual, pill, title and the two columns. */
function SolvedRow({ item }: { item: (typeof SOLVED_ITEMS)[number] }) {
  return (
    <div className="fd-ic">
      <span className="pl-ic" aria-hidden="true" style={{ flexDirection: "column", gap: 6 }}>
        {SOLVED_VISUAL[item.key]}
      </span>
      <div style={{ minWidth: 0 }}>
        <span style={pillStyle(SOLVED_PILL)}>{SOLVED_PILL.pill}</span>
        <h4 style={{ margin: "16px 0 0", maxWidth: 640, fontSize: 22, lineHeight: 1.3, letterSpacing: "-0.01em", fontWeight: 500 }}>{item.title}</h4>
        <div style={{ marginTop: 24, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: "24px 40px" }}>
          {item.found && (
            <div>
              <div className="k-lab">What we found</div>
              <ul className="dots" style={{ color: "#D9DCDC" }}>
                <li>
                  <span>{item.found}</span>
                </li>
              </ul>
            </div>
          )}
          <div>
            <div className="k-lab">What the design does</div>
            <ul className="dots" style={{ color: "#9DA3A4" }}>
              <li>
                <span>{item.why}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Two blurred placeholder findings under the real ones, which hint at the rest. */
function Ghosts({ start, strength }: { start: number; strength: boolean }) {
  const g = strength ? STRENGTH : PROBLEM;
  const tw = ["58%", "72%"];
  const l1 = ["84%", "70%"];
  const l2 = ["80%", "90%"];
  return (
    <div className="vl-gmask" aria-hidden="true">
      {[0, 1].map((k) => (
        <div key={k} className="vl-ghost" style={{ opacity: Math.max(0.2, 0.85 - k * 0.3) }}>
          <span className="k-lab">No. {String(start + k + 1).padStart(2, "0")}</span>
          <div className="vl-gc" style={{ ["--gb" as string]: `${12 + k * 2}px` } as CSSProperties}>
            <span style={{ display: "inline-block", marginTop: 14, width: 96, height: 24, borderRadius: 999, border: `1px solid ${g.border}`, background: g.bg }} />
            <span style={{ display: "block", marginTop: 16, height: 20, width: tw[k], borderRadius: 6, background: "rgba(247,246,242,0.3)" }} />
            <div style={{ marginTop: 20, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: "8px 40px" }}>
              <div>
                <span className="vl-gbar" style={{ width: "92%" }} />
                <span className="vl-gbar" style={{ width: l1[k] }} />
                <span className="vl-gbar" style={{ width: "64%" }} />
              </div>
              <div>
                <span className="vl-gbar" style={{ width: l2[k] }} />
                <span className="vl-gbar" style={{ width: "78%" }} />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Audit({ findings }: { findings: Finding[] }) {
  const track = useTrack();
  const [filter, setFilter] = useState<Filter>("solved");
  const [modalOpen, setModalOpen] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const vpRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  // The findings the model measured. A problem costs points (or none); a strength earns them.
  const problems = findings.filter((f) => f.points <= 0);
  const strengths = findings.filter((f) => f.points > 0);
  const fixN = problems.length;
  const okN = strengths.length;
  const totalChecks = findings.length;
  const counts: Record<Filter, number> = { solved: SOLVED_COUNT, fix: fixN, ok: okN };
  const visibleCount = filter === "solved" ? SOLVED_COUNT : filter === "fix" ? fixN : okN;
  const total = filter === "solved" ? SOLVED_COUNT : filter === "fix" ? fixN : okN;
  const more = Math.max(0, total - visibleCount);
  const [h1, h2] = HEADINGS[filter](fixN, okN);
  const visibleFindings = filter === "fix" ? problems : filter === "ok" ? strengths : [];

  // The design's section pauses its motion while it is off screen.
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

  // Each tab starts from the top, and its rows rise in one after another (not on first paint).
  useEffect(() => {
    const vp = vpRef.current;
    if (vp) vp.scrollTop = 0;
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const list = listRef.current;
    if (!list || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    Array.from(list.children).forEach((el, i) => {
      el.animate([{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], {
        duration: 520,
        delay: Math.min(i, 8) * 70,
        easing: "cubic-bezier(.2,.7,.2,1)",
        fill: "backwards",
      });
    });
  }, [filter]);

  // The findings list drifts down on its own, slowly, until the visitor scrolls it or the section is off screen.
  useEffect(() => {
    const vp = vpRef.current;
    if (!vp) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let pos = 0;
    let held = false;
    let wheelUntil = 0;
    let visible = true;
    let frame = 0;
    const SPEED = 0.55;
    const onDown = () => (held = true);
    const onUp = () => (held = false);
    const onWheel = () => (wheelUntil = performance.now() + 1200);
    const onScroll = () => {
      if (held || performance.now() < wheelUntil || Math.abs(vp.scrollTop - pos) > 2) pos = vp.scrollTop;
    };
    const io = "IntersectionObserver" in window ? new IntersectionObserver((e) => (visible = e[0]?.isIntersecting ?? true)) : null;
    io?.observe(vp);
    vp.addEventListener("pointerdown", onDown);
    ["pointerup", "pointercancel", "pointerleave", "dragend"].forEach((t) => vp.addEventListener(t, onUp));
    window.addEventListener("pointerup", onUp);
    vp.addEventListener("wheel", onWheel, { passive: true });
    vp.addEventListener("scroll", onScroll);
    const tick = () => {
      if (!reduce && visible && !held && performance.now() > wheelUntil && !document.hidden) {
        const max = vp.scrollHeight - vp.clientHeight;
        if (vp.scrollTop >= max - 1) pos = max;
        else {
          pos = Math.max(pos, vp.scrollTop) + SPEED;
          vp.scrollTop = pos;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      io?.disconnect();
      vp.removeEventListener("pointerdown", onDown);
      ["pointerup", "pointercancel", "pointerleave", "dragend"].forEach((t) => vp.removeEventListener(t, onUp));
      window.removeEventListener("pointerup", onUp);
      vp.removeEventListener("wheel", onWheel);
      vp.removeEventListener("scroll", onScroll);
    };
  }, []);

  const rows = filter === "solved" ? SOLVED_ITEMS.map((item) => <SolvedRow key={item.key} item={item} />) : visibleFindings.map((f, i) => <FindingRow key={`${i}-${f.label}`} finding={f} strength={filter === "ok"} />);

  return (
    <section id="audit" data-section="audit" ref={sectionRef} className="wrap sec" aria-label="Findings">
      <div className="slabel">
        <b>001</b>
        <span>What we found on your site</span>
        <em>({fixN})</em>
      </div>
      <div className="fx" id="fx">
        <div className="fx-hd">
          <h2 id="auH">
            <span id="auH1">{h1}</span> <em id="auH2">{h2}</em>
          </h2>
        </div>

        <div className="vl-audit">
          <nav className="fl-bar au-side" id="flBar" aria-label="Audit tabs">
            <span className="fb-sc" aria-label={`Score: ${okN} of ${totalChecks} checks passing`}>
              <b>{okN}</b>
              <i>/{totalChecks}</i>
              <span className="lg">Passing</span>
            </span>
            <div role="tablist" aria-label="Filter findings" style={{ display: "contents" }}>
              {TABS.map((t) => (
                <button key={t.key} type="button" role="tab" className="fb" data-f={t.key} aria-selected={filter === t.key} onClick={() => setFilter(t.key)}>
                  <span className="lg">{t.long}</span>
                  <span className="sh">{t.short}</span>
                  <em>{counts[t.key]}</em>
                  <i className="pdot" aria-hidden="true" />
                </button>
              ))}
            </div>
            <button type="button" id="dl" className="fb" aria-label="Download this audit" onClick={() => setModalOpen(true)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 4v11M7 11l5 5 5-5M5 20h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="lg">Audit</span>
            </button>
            <a
              href="#book"
              className="au-talk"
              aria-label="Talk to Khaled Farhad, Co-Founder, Brandsquare"
              data-track-skip
              onClick={() => track({ type: "CTA_CLICK", data: { href: "#book", where: "intro" } })}
            >
              <Image src={KHALED_PHOTO} alt="" width={34} height={34} />
              <span className="lg">Let’s talk</span>
              <i className="fl-go" aria-hidden="true">
                {ARROW_UP_RIGHT}
              </i>
            </a>
            <a
              href="#book"
              className="au-more"
              id="auMore"
              aria-label="Book 15 minutes with Khaled Farhad"
              data-track-skip
              onClick={() => track({ type: "CTA_CLICK", data: { href: "#book", where: "intro" } })}
            >
              <Image src={KHALED_PHOTO} alt="" width={34} height={34} />
              <span className="am-t" id="amHead">
                {filter === "solved" ? "Let’s talk" : `+${more} more ${filter === "ok" ? "working well" : "to look at"} · 15 min`}
              </span>
              <i className="am-go" aria-hidden="true">
                {ARROW_UP_RIGHT}
              </i>
            </a>
          </nav>

          <div style={{ minWidth: 0 }}>
            <div id="auVp" className="au-vp" ref={vpRef}>
              <div id="auTr">
                <div id="auUnit">
                  <div id="findings" ref={listRef} style={{ borderTop: filter === "solved" ? "0" : "1px solid rgba(255,255,255,.12)" }}>
                    {rows}
                  </div>
                  {filter !== "solved" && (
                    <div className="vl-gstack" id="gstack" style={{ position: "relative" }}>
                      <Ghosts start={visibleCount} strength={filter === "ok"} />
                      <div className="vl-pop" role="group" aria-label="More findings">
                        <div className="vl-pop-h">{filter === "ok" ? `+${more} more working well` : `+${more} more to look at`}</div>
                        <p className="vl-pop-p">{`${visibleCount} of ${total} shown. I will walk you through the rest in 15 minutes.`}</p>
                        <div className="vl-pop-f">
                          <Image src={KHALED_PHOTO} alt="" width={36} height={36} />
                          <div>
                            <b>Khaled Farhad</b>
                            <span>Co-Founder, Brandsquare</span>
                          </div>
                          <a href="#book" className="vl-pop-go" aria-label="Book 15 minutes with Khaled Farhad">
                            Book{" "}
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                              <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <AuditModal open={modalOpen} onClose={() => setModalOpen(false)} total={fixN} />
    </section>
  );
}
