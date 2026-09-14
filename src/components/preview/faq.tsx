"use client";

import { Plus } from "lucide-react";
import type { Faq as FaqItem } from "@/lib/validation/library";
import { SampleTag } from "./sample-tag";
import { useTrack } from "./tracker";

export default function Faq({ items, showSamples }: { items: FaqItem[]; showSamples: boolean }) {
  const track = useTrack();

  return (
    <div className="border-t border-bsq-line">
      {items.map((item, i) => (
        <details
          key={`${i}-${item.question}`}
          className="group border-b border-bsq-line"
          onToggle={(e) => {
            if (e.currentTarget.open) track({ type: "FAQ_OPEN", data: { question: item.question } });
          }}
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left text-[17px] font-medium text-bsq-heading transition-colors hover:text-bsq-accent sm:text-[19px] [&::-webkit-details-marker]:hidden">
            <span className="flex flex-wrap items-center gap-3">
              {item.question}
              {showSamples && item.sample && <SampleTag />}
            </span>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[6px] border border-bsq-line transition-transform group-open:rotate-45">
              <Plus className="h-4 w-4" aria-hidden />
            </span>
          </summary>
          <p className="max-w-[70ch] whitespace-pre-line pb-6 text-[16px] leading-relaxed text-bsq-body sm:pr-12">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
