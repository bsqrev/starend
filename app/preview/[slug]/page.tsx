import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Compare from "@/components/Compare";
import TrackOpen from "@/components/TrackOpen";
import { allLeads, getLead } from "@/lib/leads";

export function generateStaticParams() {
  return allLeads().map((lead) => ({ slug: lead.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const lead = getLead(slug);
  if (!lead) return {};
  return {
    title: `${lead.company} — a second look at your website`,
    description: `A side-by-side look at ${lead.domain} and a proposed rebuild.`,
    robots: { index: false, follow: false },
  };
}

export default async function PreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const lead = getLead(slug);
  if (!lead) notFound();

  return (
    <>
      <TrackOpen slug={lead.slug} />

      <header className="border-b border-rule py-3.5 text-[13.5px]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-baseline justify-between gap-4 px-6">
          <span className="font-[family-name:var(--font-display)] text-base font-extrabold tracking-tight">
            Brandsquare
          </span>
          <span className="text-moss">
            Prepared for <b>{lead.contact}</b> at <b>{lead.company}</b>
          </span>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-[1490px] px-6 pt-6">
          <Compare before={lead.before} after={lead.after} domain={lead.domain} />
        </section>

        <section className="mx-auto max-w-6xl px-6 pt-13">
          <h1
            className="max-w-[23ch] font-[family-name:var(--font-display)] text-[clamp(34px,6.4vw,72px)] font-semibold leading-[0.99] tracking-[-0.04em] [&_em]:not-italic [&_em]:text-dust"
            dangerouslySetInnerHTML={{ __html: lead.headline }}
          />
          <p className="mt-6 max-w-[60ch] text-[19px] text-moss">{lead.lede}</p>
        </section>

        <section className="mx-auto max-w-6xl px-6 pt-11">
          {lead.findings.map((f, i) => (
            <div
              key={f.label}
              className={`grid items-start gap-6 border-t border-rule py-5 sm:grid-cols-[150px_1fr] ${
                i === lead.findings.length - 1 ? "border-b" : ""
              }`}
            >
              <span className="font-[family-name:var(--font-display)] text-[34px] font-extrabold leading-none tracking-[-0.04em]">
                {f.metric}
                <small className="mt-1.5 block font-[family-name:var(--font-body)] text-[12.5px] font-medium text-dust">
                  {f.label}
                </small>
              </span>
              <p className="max-w-[62ch] text-[16.5px]">{f.detail}</p>
            </div>
          ))}
        </section>

        <section className="mx-auto max-w-6xl px-6">
          <div className="mt-14 flex flex-wrap items-end justify-between gap-8 border-t-[3px] border-ink pb-15 pt-8">
            <div className="max-w-[46ch]">
              <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold leading-tight tracking-[-0.03em]">
                Want the real thing?
              </h2>
              <p className="mt-2.5 text-[16.5px] text-moss">
                What you dragged through is a working build, not a picture. Finished properly it&rsquo;s{" "}
                <b>{lead.turnaround}</b> — copy, photography direction, and a site you can update yourself.
                Fifteen minutes on a call and we&rsquo;ll walk you through the plan and the number.
              </p>
            </div>
            <a
              href={lead.calLink}
              className="rounded-sm bg-ink px-7 py-4 font-[family-name:var(--font-display)] text-lg font-semibold text-paper hover:bg-moss focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-gold max-sm:w-full max-sm:text-center"
            >
              Book 15 minutes
            </a>
          </div>
          <p className="pb-12 text-[13.5px] text-dust">
            Khaled Shariar · Brandsquare · Dhaka. This preview link is private to {lead.company}.
          </p>
        </section>
      </main>
    </>
  );
}
