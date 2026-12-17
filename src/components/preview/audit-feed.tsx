"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/evacor-ui/button";
import { cn } from "@/components/evacor-ui/cn";
import { formatPoints } from "@/lib/points";
import type { Finding } from "@/lib/validation/preview";

export type AuditLabels = { problem: string; strength: string; note: string; pause: string; play: string };

/** The number is the point of the list, so it is big and monochrome; the pill beside it carries the indicator colour. */
function Points({ points, labels }: { points: number; labels: AuditLabels }) {
  if (points === 0) return null;
  const abs = Math.abs(points);
  return (
    <div className="flex shrink-0 flex-col items-end gap-1.5">
      <span
        className="text-[28px] font-medium leading-none tracking-[-0.03em] tabular-nums text-[#F7F6F2] sm:text-[34px]"
        aria-label={`${points < 0 ? "minus" : "plus"} ${abs} ${abs === 1 ? "point" : "points"}`}
      >
        {formatPoints(points)}
      </span>
      <span
        aria-hidden
        className={cn(
          "inline-flex items-center rounded-full border px-3 py-1 text-[12px] leading-none",
          points < 0
            ? "border-[rgba(217,74,79,.3)] bg-[rgba(217,74,79,.12)] text-[#D94A4F]"
            : "border-[rgba(122,231,207,.3)] bg-[rgba(122,231,207,.12)] text-[#7AE7CF]",
        )}
      >
        {points < 0 ? labels.problem : labels.strength}
      </span>
    </div>
  );
}

function Rows({ items, labels, hidden }: { items: Finding[]; labels: AuditLabels; hidden?: boolean }) {
  return (
    <ol className={cn("m-0 list-none p-0", hidden && "pv-audit-copy")} aria-hidden={hidden || undefined}>
      {items.map((f, i) => (
        <li
          key={`${i}-${f.label}`}
          data-item={`finding|${f.label}`}
          className="grid grid-cols-[28px_minmax(0,1fr)] gap-x-3 border-b border-[rgba(255,255,255,.12)] py-6 sm:gap-x-4 sm:py-7"
        >
          <span className="pt-[7px] text-[11px] tabular-nums text-[#6C7273]">{String(i + 1).padStart(2, "0")}</span>
          <div className="min-w-0">
            <div className="flex items-start justify-between gap-4">
              <h3 className="m-0 text-[19px] font-medium leading-snug tracking-[-0.01em] text-[#F7F6F2] sm:text-[22px]">{f.label}</h3>
              <Points points={f.points} labels={labels} />
            </div>
            <p className="mt-1.5 text-[13px] tabular-nums text-[#9DA3A4]">{f.metric}</p>
            <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-[#9DA3A4]">{f.detail}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/**
 * The audit as a list that scrolls by itself, one item after another, and loops. It moves only while it is on
 * screen and not paused: the visitor can hover or focus it, or press Pause (also for touch screens). With reduced
 * motion it doesn't move at all and becomes an ordinary scrollable box.
 */
export default function AuditFeed({ items, labels }: { items: Finding[]; labels: AuditLabels }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const active = inView && !held && !paused;

  return (
    <div
      ref={ref}
      data-active={active}
      className="pv-audit relative"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className="pv-audit-view h-[clamp(460px,72vh,720px)] overflow-hidden" tabIndex={0} role="region" aria-label="Audit findings, scrolling list">
        {/* One list plus a copy: the track slides by exactly one list's height, then starts again, so there is no jump. */}
        <div className="pv-audit-track" style={{ ["--pv-audit-dur" as string]: `${Math.max(items.length, 4) * 8}s` }}>
          <Rows items={items} labels={labels} />
          <Rows items={items} labels={labels} hidden />
        </div>
      </div>
      <div className="pv-audit-control mt-4 flex items-center justify-between gap-4">
        <p className="m-0 text-[13px] text-[#9DA3A4]">{labels.note}</p>
        <Button type="button" variant="secondary" size="sm" className="shrink-0 whitespace-nowrap rounded-full max-sm:h-11" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
          {paused ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
          {paused ? labels.play : labels.pause}
        </Button>
      </div>
    </div>
  );
}
