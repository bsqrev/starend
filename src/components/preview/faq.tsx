"use client";

import { useRef } from "react";
import type { Faq as FaqItem } from "@/lib/validation/library";
import { SampleTag } from "./sample-tag";
import { useTrack } from "./tracker";

export default function Faq({ items, showSamples }: { items: FaqItem[]; showSamples: boolean }) {
  const track = useTrack();
  // When each open answer was opened, so closing it can say how long it was read.
  const openedAt = useRef(new Map<string, number>());

  return (
    <div className="min-w-0 border-t border-[rgba(255,255,255,.12)]">
      {items.map((item, i) => (
        <details
          key={`${i}-${item.question}`}
          className="group relative border-b border-[rgba(255,255,255,.12)] open:bg-[rgba(122,231,207,.04)] open:shadow-[inset_2px_0_0_#7AE7CF]"
          onToggle={(e) => {
            if (e.currentTarget.open) {
              openedAt.current.set(item.question, performance.now());
              track({ type: "FAQ_OPEN", data: { question: item.question } });
            } else {
              const since = openedAt.current.get(item.question);
              openedAt.current.delete(item.question);
              if (since !== undefined) track({ type: "FAQ_CLOSE", data: { question: item.question, ms: performance.now() - since } });
            }
          }}
        >
          <summary data-track-skip className="grid min-h-11 cursor-pointer list-none grid-cols-[40px_1fr_24px] items-center py-[18px] pr-3 text-[#9DA3A4] transition-colors duration-300 hover:text-[#F7F6F2] group-open:pl-4 group-open:text-[#F7F6F2] [&::-webkit-details-marker]:hidden">
            <span className="text-[11px] text-[#6C7273] group-open:text-[#7AE7CF]" aria-hidden>
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="flex min-w-0 flex-wrap items-center gap-3 text-[17px] font-medium leading-[1.35]">
              {item.question}
              {showSamples && item.sample && <SampleTag />}
            </span>
            <span className="justify-self-end text-[18px] leading-none transition-transform duration-300 group-open:rotate-45" aria-hidden>
              +
            </span>
          </summary>
          <p className="max-w-[70ch] whitespace-pre-line pb-[22px] pl-14 pr-10 text-[15px] leading-[1.7] text-[#9DA3A4] text-wrap-pretty max-[899px]:pb-5 max-[899px]:pr-3">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
