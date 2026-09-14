import type { PreviewModel } from "@/lib/preview-model";
import Compare from "./compare";
import CtaLink from "./cta-link";
import PreviewTracker from "./tracker";

/** The prospect-facing page. Shared by /web/[slug] and the admin's draft view. */
export default function PreviewPage({ model, track }: { model: PreviewModel; track: boolean }) {
  return (
    <PreviewTracker slug={model.slug} enabled={track}>
    <div className="min-h-screen bg-paper font-body text-ink">

      <header className="border-b border-rule py-3.5 text-[13.5px]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-baseline justify-between gap-4 px-6">
          <span className="font-display text-base font-extrabold tracking-tight">Brandsquare</span>
          <span className="text-moss">
            Prepared for <b>{model.contactName}</b> at <b>{model.company}</b>
          </span>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-[1490px] px-6 pt-6">
          <Compare before={model.before} after={model.after} domain={model.domain} />
        </section>

        {(model.headlineHtml || model.lede) && (
          <section className="mx-auto max-w-6xl px-6 pt-[52px]">
            {model.headlineHtml && (
              <h1
                className="max-w-[23ch] font-display text-[length:clamp(34px,6.4vw,72px)] font-semibold leading-[0.99] tracking-[-0.04em] [&_em]:not-italic [&_em]:text-dust"
                dangerouslySetInnerHTML={{ __html: model.headlineHtml }}
              />
            )}
            {model.lede && <p className="mt-6 max-w-[60ch] text-[19px] text-moss">{model.lede}</p>}
          </section>
        )}

        {model.findings.length > 0 && (
          <section className="mx-auto max-w-6xl px-6 pt-11">
            {model.findings.map((f, i) => (
              <div
                key={`${i}-${f.label}`}
                className={`grid items-start gap-6 border-t border-rule py-5 sm:grid-cols-[150px_1fr] ${
                  i === model.findings.length - 1 ? "border-b" : ""
                }`}
              >
                <span className="font-display text-[34px] font-extrabold leading-none tracking-[-0.04em]">
                  {f.metric}
                  <small className="mt-1.5 block font-body text-[12.5px] font-medium tracking-normal text-dust">
                    {f.label}
                  </small>
                </span>
                <p className="max-w-[62ch] text-[16.5px]">{f.detail}</p>
              </div>
            ))}
          </section>
        )}

        <section className="mx-auto max-w-6xl px-6">
          <div className="mt-14 flex flex-wrap items-end justify-between gap-8 border-t-[3px] border-ink pb-[60px] pt-8">
            <div className="max-w-[46ch]">
              <h2 className="font-display text-3xl font-semibold leading-tight tracking-[-0.03em]">
                Want the real thing?
              </h2>
              <p className="mt-2.5 text-[16.5px] text-moss">
                What you dragged through is a working build, not a picture. Finished properly it&rsquo;s{" "}
                <b>{model.turnaround}</b>, with copy, photography direction, and a site you can update yourself. Fifteen
                minutes on a call and we&rsquo;ll walk you through the plan and the number.
              </p>
            </div>
            <CtaLink
              href={model.calLink}
              className="rounded-sm bg-ink px-7 py-4 font-display text-lg font-semibold text-paper hover:bg-moss focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-gold max-sm:w-full max-sm:text-center"
            >
              Book 15 minutes
            </CtaLink>
          </div>
          <p className="pb-12 text-[13.5px] text-dust">
            Khaled Shariar · Brandsquare · Dhaka. This preview link is private to {model.company}.
          </p>
        </section>
      </main>
    </div>
    </PreviewTracker>
  );
}
