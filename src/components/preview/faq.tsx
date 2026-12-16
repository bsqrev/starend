"use client";

import { useRef } from "react";
import { Plus } from "lucide-react";
import type { Faq as FaqItem } from "@/lib/validation/library";
import { SampleTag } from "./sample-tag";
import { useTrack } from "./tracker";

export default function Faq({ items, showSamples }: { items: FaqItem[]; showSamples: boolean }) {
  const track = useTrack();
  // When each open answer was opened, so closing it can say how long it was read.
  const openedAt = useRef(new Map<string, number>());

  return (
    <div className="border-t border-bd-rule">
      {items.map((item, i) => (
        <details
          key={`${i}-${item.question}`}
          className="group border-b border-bd-rule"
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
          <summary data-track-skip className="flex min-h-11 cursor-pointer list-none items-center gap-4 py-[18px] pr-3 text-left text-[17px] font-medium leading-snug text-t-muted transition-colors duration-(--dur-1) ease-(--ease) hover:text-t1 group-open:text-t1 sm:gap-6 [&::-webkit-details-marker]:hidden">
            <span className="w-8 shrink-0 text-[11px] tabular-nums text-t-muted group-open:text-t1" aria-hidden>
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
              {item.question}
              {showSamples && item.sample && <SampleTag />}
            </span>
            <Plus
              className="size-4 shrink-0 text-t-icon transition-transform duration-(--dur-2) ease-(--ease) group-open:rotate-45 group-open:text-t1"
              aria-hidden
            />
          </summary>
          <p className="max-w-[70ch] whitespace-pre-line pb-6 pl-12 text-[15px] leading-relaxed text-t-body sm:pl-14 sm:pr-12">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
