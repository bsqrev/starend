import type { ReactNode } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  Gauge,
  MousePointerClick,
  Palette,
  Quote,
  Search,
  ShieldCheck,
  Smartphone,
  type LucideIcon,
} from "lucide-react";
import type { PreviewModel, ScoreRow } from "@/lib/preview-model";
import type { SectionKey } from "@/lib/sections";
import type { PillarIcon } from "@/lib/validation/library";
import Compare from "./compare";
import Faq from "./faq";
import MobileCta from "./mobile-cta";
import { SampleTag } from "./sample-tag";
import Tracker from "./tracker";

const PILLAR_ICONS: Record<PillarIcon, LucideIcon> = {
  speed: Gauge,
  robust: ShieldCheck,
  ux: MousePointerClick,
  brand: Palette,
  seo: Search,
  mobile: Smartphone,
};

/** Page width for everything except the side-by-side, which gets more room. */
const WRAP = "mx-auto w-full max-w-page px-5 sm:px-8";

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-2.5 text-[12px] font-bold uppercase tracking-[0.2em] text-bsq-accent">
      <span className="h-1.5 w-1.5 rounded-full bg-bsq-accent" aria-hidden />
      {children}
    </p>
  );
}

function Section({
  id,
  eyebrow,
  title,
  intro,
  children,
}: {
  id: SectionKey;
  eyebrow: string;
  title: ReactNode;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} data-section={id} className="scroll-mt-20 py-20 sm:py-28">
      <div className={WRAP}>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="mt-4 max-w-[26ch] font-display text-[clamp(30px,4.4vw,44px)] font-medium leading-[1.15] tracking-[-0.025em] text-bsq-heading">
          {title}
        </h2>
        {intro && <p className="mt-4 max-w-[62ch] text-[17px] leading-relaxed text-bsq-body">{intro}</p>}
        <div className="mt-10 sm:mt-14">{children}</div>
      </div>
    </section>
  );
}

function BookButton({ href, label, size = "md" }: { href: string; label: string; size?: "sm" | "md" | "lg" }) {
  if (size === "lg") {
    return (
      <a
        href={href}
        data-cta
        data-track={label}
        className="group inline-flex h-14 items-center justify-center gap-3 rounded-[6px] bg-bsq-accent px-7 text-[16px] font-semibold text-bsq-on-accent transition-shadow hover:shadow-[0_20px_60px_-20px_rgba(122,231,207,0.6)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bsq-accent max-sm:w-full"
      >
        Book 15 minutes
        <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </a>
    );
  }
  return (
    <a
      href={href}
      data-cta
      data-track={label}
      className={`group inline-flex items-center gap-3 rounded-[6px] border border-bsq-line bg-bsq-glass font-medium uppercase tracking-[0.06em] text-bsq-heading transition-colors hover:border-bsq-line-strong hover:bg-bsq-glass-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bsq-accent ${
        size === "sm" ? "p-1 pr-3.5 text-[12.5px]" : "p-1.5 pr-5 text-[14px]"
      }`}
    >
      <span
        className={`grid place-items-center rounded-[4px] bg-bsq-accent text-bsq-on-accent ${size === "sm" ? "h-7 w-7" : "h-9 w-9"}`}
      >
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
      {size === "sm" ? (
        // Phones also get the sticky booking bar, so the header button stays one line.
        <span className="whitespace-nowrap">
          <span className="sm:hidden">Book a call</span>
          <span className="hidden sm:inline">Book 15 minutes</span>
        </span>
      ) : (
        "Book 15 minutes"
      )}
    </a>
  );
}

function Wordmark() {
  return (
    <span className="flex items-center gap-2 font-display text-[19px] font-semibold lowercase tracking-[-0.03em] text-bsq-heading">
      <span className="grid h-6 w-6 place-items-center rounded-[4px] bg-bsq-accent" aria-hidden>
        <span className="h-2.5 w-2.5 rounded-[2px] bg-bsq-on-accent" />
      </span>
      brandsquare
    </span>
  );
}

function Bar({ pct, tone }: { pct: number | null; tone: "theirs" | "ours" }) {
  if (pct === null) return null;
  return (
    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-bsq-heading/[0.06]">
      <div
        className={`h-full rounded-full ${tone === "ours" ? "bg-bsq-accent" : "bg-bsq-heading/30"}`}
        style={{ width: `${Math.max(pct, 2)}%` }}
      />
    </div>
  );
}

function ScoreRowView({ row }: { row: ScoreRow }) {
  return (
    <div className="bsq-reveal grid gap-4 border-b border-bsq-line py-5 sm:grid-cols-[1.25fr_1fr_1fr_88px] sm:items-center sm:gap-8">
      <div>
        <p className="text-[16px] font-medium text-bsq-heading">{row.label}</p>
        <p className="mt-0.5 text-[12.5px] text-bsq-body">{row.better === "lower" ? "Lower is better" : "Higher is better"}</p>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:contents">
        <div>
          <p className="text-[12px] uppercase tracking-[0.12em] text-bsq-body sm:hidden">Your site</p>
          <p className="font-display text-[24px] font-medium tabular-nums tracking-[-0.02em] text-bsq-heading/70">{row.theirs}</p>
          <Bar pct={row.theirsPct} tone="theirs" />
        </div>
        <div>
          <p className="text-[12px] uppercase tracking-[0.12em] text-bsq-accent sm:hidden">Rebuild</p>
          <p className="font-display text-[24px] font-medium tabular-nums tracking-[-0.02em] text-bsq-accent">{row.ours}</p>
          <Bar pct={row.oursPct} tone="ours" />
        </div>
      </div>
      <div className="sm:text-right">
        {row.delta && (
          <span className="inline-flex rounded-[4px] bg-bsq-accent/10 px-2 py-1 text-[13px] font-semibold tabular-nums text-bsq-accent">
            {row.delta}
          </span>
        )}
      </div>
    </div>
  );
}

/** The prospect-facing page. Shared by /web/[slug] and the admin's draft view. */
export default function PreviewPage({ model, track }: { model: PreviewModel; track: boolean }) {
  const { library, showSamples } = model;
  const wins = model.scorecard.filter((row) => row.oursWins && row.delta);
  const hasProof = library.testimonials.length > 0 || library.caseStudies.length > 0;
  const hasOffer = library.included.length > 0 || library.process.length > 0 || Boolean(library.guarantee.title);
  const hasRebuild = library.pillars.length > 0 || model.brand !== null;

  const nav: Array<{ key: SectionKey; label: string; show: boolean }> = [
    { key: "compare", label: "Side by side", show: true },
    { key: "scorecard", label: "Scorecard", show: model.scorecard.length > 0 },
    { key: "findings", label: "Findings", show: model.findings.length > 0 },
    { key: "rebuild", label: "The rebuild", show: hasRebuild },
    { key: "proof", label: "Proof", show: hasProof },
    { key: "offer", label: "What you get", show: hasOffer },
    { key: "faq", label: "Questions", show: library.faqs.length > 0 },
  ];
  const links = nav.filter((item) => item.show);

  return (
    <div className="bsq-page relative min-h-screen overflow-x-clip bg-bsq-page font-display text-bsq-body">
      {track && <Tracker slug={model.slug} />}

      {/* The mint glow from careers.bsq.agency. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[720px] bg-[radial-gradient(55%_60%_at_88%_-8%,rgba(122,231,207,0.16),transparent_70%),radial-gradient(40%_40%_at_0%_0%,rgba(8,8,77,0.35),transparent_70%)]"
      />

      <header className="sticky top-0 z-50 border-b border-bsq-line bg-bsq-page/75 backdrop-blur-xl">
        <div className={`${WRAP} flex h-16 items-center justify-between gap-6`}>
          <Wordmark />
          <nav aria-label="On this page" className="hidden items-center gap-7 text-[15px] lg:flex">
            {links.map((item) => (
              <a
                key={item.key}
                href={`#${item.key}`}
                data-track={`Nav: ${item.label}`}
                className="text-bsq-heading/80 transition-colors hover:text-bsq-accent"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <BookButton href={model.calLink} label="Book 15 minutes (header)" size="sm" />
        </div>
      </header>

      <main className="relative">
        {/* ── Intro ─────────────────────────────────────────────────────── */}
        <section id="hero" data-section="hero" className="pt-8 sm:pt-12">
          <div className={WRAP}>
            <div className="bsq-glass grid gap-10 rounded-[8px] border border-bsq-line p-6 sm:p-10 lg:grid-cols-[1.35fr_1fr] lg:gap-14 lg:p-14">
              <div>
                <Eyebrow>
                  Prepared for {model.contactName} · {model.company}
                </Eyebrow>
                {model.headlineHtml ? (
                  <h1
                    className="mt-5 max-w-[20ch] text-[clamp(36px,5.4vw,60px)] font-medium leading-[1.08] tracking-[-0.035em] text-bsq-heading [&_em]:not-italic [&_em]:text-bsq-body"
                    dangerouslySetInnerHTML={{ __html: model.headlineHtml }}
                  />
                ) : (
                  <h1 className="mt-5 max-w-[20ch] text-[clamp(36px,5.4vw,60px)] font-medium leading-[1.08] tracking-[-0.035em] text-bsq-heading">
                    A second look at {model.company}&rsquo;s website
                  </h1>
                )}
                {model.lede && <p className="mt-6 max-w-[56ch] text-[17px] leading-relaxed text-bsq-body">{model.lede}</p>}
                <div className="mt-9 flex flex-wrap items-center gap-3">
                  <a
                    href="#compare"
                    data-track="See it side by side (intro)"
                    className="inline-flex h-12 items-center gap-2 rounded-[6px] bg-bsq-heading px-5 text-[15px] font-medium text-bsq-page transition-colors hover:bg-bsq-accent"
                  >
                    See it side by side <ArrowDown className="h-4 w-4" aria-hidden />
                  </a>
                  <BookButton href={model.calLink} label="Book 15 minutes (intro)" />
                </div>
              </div>

              <aside className="rounded-[6px] border border-bsq-line bg-bsq-page/60 p-5 sm:p-6">
                {wins.length > 0 ? (
                  <>
                    <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-bsq-body">Measured today</p>
                    <ul className="mt-4 divide-y divide-bsq-line">
                      {wins.slice(0, 3).map((row) => (
                        <li key={row.label} className="py-4 first:pt-1 last:pb-0">
                          <p className="text-[14px] text-bsq-body">{row.label}</p>
                          <p className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <span className="font-display text-[20px] tabular-nums text-bsq-heading/55 line-through decoration-bsq-heading/30">
                              {row.theirs}
                            </span>
                            <ArrowRight className="h-4 w-4 self-center text-bsq-body" aria-hidden />
                            <span className="font-display text-[28px] font-medium tabular-nums tracking-[-0.02em] text-bsq-accent">
                              {row.ours}
                            </span>
                            <span className="ml-auto rounded-[4px] bg-bsq-accent/10 px-2 py-0.5 text-[12.5px] font-semibold text-bsq-accent">
                              {row.delta}
                            </span>
                          </p>
                        </li>
                      ))}
                    </ul>
                    <a href="#scorecard" data-track="Full scorecard (intro)" className="mt-5 inline-flex items-center gap-1.5 text-[14px] text-bsq-heading hover:text-bsq-accent">
                      Full scorecard <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                    </a>
                  </>
                ) : model.findings.length > 0 ? (
                  <>
                    <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-bsq-body">What we found</p>
                    <ul className="mt-4 divide-y divide-bsq-line">
                      {model.findings.slice(0, 3).map((f, i) => (
                        <li key={`${i}-${f.label}`} className="py-4 first:pt-1">
                          <p className="font-display text-[30px] font-medium leading-none tracking-[-0.03em] text-bsq-heading">{f.metric}</p>
                          <p className="mt-2 text-[14px] text-bsq-body">{f.label}</p>
                        </li>
                      ))}
                    </ul>
                    <a href="#findings" data-track="All findings (intro)" className="mt-1 inline-flex items-center gap-1.5 text-[14px] text-bsq-heading hover:text-bsq-accent">
                      All findings <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                    </a>
                  </>
                ) : (
                  <>
                    <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-bsq-body">On this page</p>
                    <ol className="mt-4 divide-y divide-bsq-line">
                      {links.map((item, i) => (
                        <li key={item.key}>
                          <a
                            href={`#${item.key}`}
                            data-track={`Contents: ${item.label}`}
                            className="flex items-center gap-4 py-3 text-[16px] text-bsq-heading transition-colors hover:text-bsq-accent"
                          >
                            <span className="w-6 text-[13px] tabular-nums text-bsq-body">{String(i + 1).padStart(2, "0")}</span>
                            {item.label}
                          </a>
                        </li>
                      ))}
                    </ol>
                  </>
                )}
              </aside>
            </div>
          </div>
        </section>

        {/* ── Side by side ──────────────────────────────────────────────── */}
        <section id="compare" data-section="compare" className="scroll-mt-20 pt-16 sm:pt-20">
          <div className="mx-auto max-w-[1490px] px-3 sm:px-6">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3 px-2 sm:px-2">
              <Eyebrow>Your site and the rebuild, side by side</Eyebrow>
              <p className="text-[14px] text-bsq-body">Both are live websites, not screenshots.</p>
            </div>
            <Compare before={model.before} after={model.after} domain={model.domain} />
          </div>
        </section>

        {/* ── Scorecard ─────────────────────────────────────────────────── */}
        {model.scorecard.length > 0 && (
          <Section
            id="scorecard"
            eyebrow="Measured, not claimed"
            title={
              <>
                {model.domain} <span className="text-bsq-body">vs. the rebuild</span>
              </>
            }
            intro={
              <>
                The same tests on both sites, the same day. {model.scorecardNote && <span className="text-bsq-heading/80">{model.scorecardNote}.</span>}
              </>
            }
          >
            <div className="hidden grid-cols-[1.25fr_1fr_1fr_88px] gap-8 border-b border-bsq-line pb-3 text-[12px] font-bold uppercase tracking-[0.16em] sm:grid">
              <span>Metric</span>
              <span>Your site</span>
              <span className="text-bsq-accent">Rebuild</span>
              <span className="text-right">Change</span>
            </div>
            {model.scorecard.map((row) => (
              <ScoreRowView key={row.label} row={row} />
            ))}
          </Section>
        )}

        {/* ── Findings ──────────────────────────────────────────────────── */}
        {model.findings.length > 0 && (
          <Section id="findings" eyebrow={`What we found on ${model.domain}`} title="Where the current site loses people">
            <div className="grid gap-4 md:grid-cols-2">
              {model.findings.map((f, i) => (
                <article key={`${i}-${f.label}`} className="bsq-glass bsq-reveal rounded-[8px] border border-bsq-line p-6 sm:p-8">
                  <p className="font-display text-[44px] font-medium leading-none tracking-[-0.04em] text-bsq-heading">{f.metric}</p>
                  <p className="mt-3 text-[13px] font-bold uppercase tracking-[0.14em] text-bsq-accent">{f.label}</p>
                  <p className="mt-4 text-[16px] leading-relaxed text-bsq-body">{f.detail}</p>
                </article>
              ))}
            </div>
          </Section>
        )}

        {/* ── Why the rebuild ───────────────────────────────────────────── */}
        {hasRebuild && (
          <Section
            id="rebuild"
            eyebrow="Why the rebuild"
            title={
              <>
                Built on a different level. <span className="text-bsq-body">Inside and out.</span>
              </>
            }
            intro="What you dragged through is the real thing — the same code that would go live. Here is what's under it."
          >
            {library.pillars.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {library.pillars.map((pillar, i) => {
                  const Icon = PILLAR_ICONS[pillar.icon];
                  return (
                    <article key={`${i}-${pillar.title}`} className="bsq-glass bsq-reveal rounded-[8px] border border-bsq-line p-6">
                      <div className="flex items-start justify-between gap-3">
                        <span className="grid h-11 w-11 place-items-center rounded-[6px] bg-bsq-accent/10 text-bsq-accent">
                          <Icon className="h-5 w-5" aria-hidden />
                        </span>
                        {showSamples && pillar.sample && <SampleTag />}
                      </div>
                      <h3 className="mt-6 text-[20px] font-medium leading-snug tracking-[-0.01em] text-bsq-heading">{pillar.title}</h3>
                      <p className="mt-3 text-[15px] leading-relaxed text-bsq-body">{pillar.body}</p>
                    </article>
                  );
                })}
              </div>
            )}

            {model.brand && (
              <div className="mt-4 overflow-hidden rounded-[8px] border border-bsq-line">
                {/* minmax(0, …) so a long domain can't widen the column past a phone screen. */}
                <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                  {(
                    [
                      { title: `Today · ${model.domain}`, colors: model.brand.theirColors, font: model.brand.theirFont, ours: false },
                      { title: "The rebuild", colors: model.brand.ourColors, font: model.brand.ourFont, ours: true },
                    ] as const
                  ).map((side) => (
                    <div
                      key={side.title}
                      className={`p-6 sm:p-8 ${side.ours ? "bg-bsq-accent/[0.04] md:border-l md:border-bsq-line" : "border-b border-bsq-line md:border-b-0"}`}
                    >
                      <p
                        className={`text-[12px] font-bold uppercase tracking-[0.18em] [overflow-wrap:anywhere] ${side.ours ? "text-bsq-accent" : "text-bsq-body"}`}
                      >
                        {side.title}
                      </p>
                      {side.colors.length > 0 && (
                        <div className="mt-5 flex gap-2">
                          {side.colors.map((color) => (
                            <div key={color} className="min-w-0 flex-1">
                              <div className="h-16 rounded-[4px] border border-bsq-line" style={{ backgroundColor: color }} />
                              <p className="mt-2 truncate font-mono text-[11.5px] uppercase text-bsq-body">{color}</p>
                            </div>
                          ))}
                        </div>
                      )}
                      {side.font && (
                        <p className="mt-5 text-[15px] text-bsq-body">
                          Type: <span className="text-bsq-heading">{side.font}</span>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                {model.brand.note && (
                  <p className="border-t border-bsq-line px-6 py-5 text-[15px] leading-relaxed text-bsq-body sm:px-8">{model.brand.note}</p>
                )}
              </div>
            )}
          </Section>
        )}

        {/* ── Proof ─────────────────────────────────────────────────────── */}
        {hasProof && (
          <Section id="proof" eyebrow="Proof" title="Work that already earns its keep">
            {library.caseStudies.length > 0 && (
              <div className="grid gap-4 md:grid-cols-2">
                {library.caseStudies.map((study, i) => (
                  <article key={`${i}-${study.client}`} className="bsq-glass bsq-reveal flex flex-col rounded-[8px] border border-bsq-line p-6 sm:p-8">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="text-[22px] font-medium tracking-[-0.015em] text-bsq-heading">{study.client}</h3>
                      {study.industry && (
                        <span className="rounded-[4px] border border-bsq-line px-2 py-0.5 text-[12px] text-bsq-body">{study.industry}</span>
                      )}
                      {showSamples && study.sample && <SampleTag />}
                    </div>
                    <p className="mt-4 text-[16px] leading-relaxed text-bsq-body">{study.summary}</p>
                    {study.results.length > 0 && (
                      <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-bsq-line pt-6 sm:grid-cols-3">
                        {study.results.map((result, j) => (
                          <div key={`${j}-${result.label}`}>
                            <dt className="sr-only">{result.label}</dt>
                            <dd className="font-display text-[30px] font-medium leading-none tracking-[-0.03em] text-bsq-accent">{result.metric}</dd>
                            <dd className="mt-2 text-[13px] text-bsq-body">{result.label}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    {study.url && (
                      <a
                        href={study.url}
                        target="_blank"
                        rel="noreferrer"
                        data-track={`Case study: ${study.client}`}
                        className="mt-auto inline-flex items-center gap-1.5 pt-6 text-[14px] text-bsq-heading hover:text-bsq-accent"
                      >
                        See the site <ArrowUpRight className="h-4 w-4" aria-hidden />
                      </a>
                    )}
                  </article>
                ))}
              </div>
            )}

            {library.testimonials.length > 0 && (
              <div className={`grid gap-4 md:grid-cols-2 lg:grid-cols-3 ${library.caseStudies.length > 0 ? "mt-4" : ""}`}>
                {library.testimonials.map((t, i) => (
                  <figure key={`${i}-${t.name}`} className="bsq-reveal flex flex-col rounded-[8px] border border-bsq-line bg-bsq-panel p-6 sm:p-7">
                    <div className="flex items-start justify-between gap-3">
                      <Quote className="h-6 w-6 text-bsq-accent" aria-hidden />
                      {showSamples && t.sample && <SampleTag />}
                    </div>
                    <blockquote className="mt-5 text-[16.5px] leading-relaxed text-bsq-heading">&ldquo;{t.quote}&rdquo;</blockquote>
                    <figcaption className="mt-auto pt-6 text-[14px]">
                      <span className="block font-medium text-bsq-heading">{t.name}</span>
                      {t.role && <span className="text-bsq-body">{t.role}</span>}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </Section>
        )}

        {/* ── What you get ──────────────────────────────────────────────── */}
        {hasOffer && (
          <Section
            id="offer"
            eyebrow="What you get"
            title={
              <>
                Finished properly in {model.turnaround}. <span className="text-bsq-body">Not a template.</span>
              </>
            }
          >
            <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
              {library.included.length > 0 && (
                <div>
                  <h3 className="text-[13px] font-bold uppercase tracking-[0.18em] text-bsq-heading">Included</h3>
                  <ul className="mt-5 border-t border-bsq-line">
                    {library.included.map((item, i) => (
                      <li key={`${i}-${item.title}`} className="flex gap-4 border-b border-bsq-line py-4">
                        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-[4px] bg-bsq-accent/10 text-bsq-accent">
                          <Check className="h-3.5 w-3.5" aria-hidden />
                        </span>
                        <div>
                          <p className="flex flex-wrap items-center gap-3 text-[16px] font-medium text-bsq-heading">
                            {item.title}
                            {showSamples && item.sample && <SampleTag />}
                          </p>
                          {item.body && <p className="mt-1 text-[15px] leading-relaxed text-bsq-body">{item.body}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {library.process.length > 0 && (
                <div>
                  <h3 className="text-[13px] font-bold uppercase tracking-[0.18em] text-bsq-heading">How it works</h3>
                  <ol className="relative mt-5">
                    {library.process.map((step, i) => (
                      <li key={`${i}-${step.title}`} className="relative flex gap-5 pb-8 last:pb-0">
                        {i < library.process.length - 1 && (
                          <span aria-hidden className="absolute bottom-0 left-[17px] top-10 w-px bg-bsq-line" />
                        )}
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-bsq-accent/40 bg-bsq-page text-[13px] font-semibold tabular-nums text-bsq-accent">
                          {i + 1}
                        </span>
                        <div className="pt-1.5">
                          <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                            <span className="text-[17px] font-medium text-bsq-heading">{step.title}</span>
                            {step.duration && (
                              <span className="rounded-[4px] border border-bsq-line px-2 py-0.5 text-[12px] text-bsq-body">{step.duration}</span>
                            )}
                            {showSamples && step.sample && <SampleTag />}
                          </p>
                          {step.body && <p className="mt-2 text-[15px] leading-relaxed text-bsq-body">{step.body}</p>}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>

            {library.guarantee.title && (
              <div className="mt-12 flex flex-col gap-5 rounded-[8px] border border-bsq-accent/30 bg-bsq-accent/[0.05] p-6 sm:flex-row sm:items-start sm:p-8">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[6px] bg-bsq-accent text-bsq-on-accent">
                  <ShieldCheck className="h-6 w-6" aria-hidden />
                </span>
                <div>
                  <p className="flex flex-wrap items-center gap-3 text-[20px] font-medium text-bsq-heading">
                    {library.guarantee.title}
                    {showSamples && library.guarantee.sample && <SampleTag />}
                  </p>
                  {library.guarantee.body && (
                    <p className="mt-2 max-w-[70ch] text-[16px] leading-relaxed text-bsq-body">{library.guarantee.body}</p>
                  )}
                </div>
              </div>
            )}
          </Section>
        )}

        {/* ── Questions ─────────────────────────────────────────────────── */}
        {library.faqs.length > 0 && (
          <Section id="faq" eyebrow="Questions" title="What people usually ask before a call">
            <Faq items={library.faqs} showSamples={showSamples} />
          </Section>
        )}

        {/* ── Book a call ───────────────────────────────────────────────── */}
        <section id="cta" data-section="cta" className="scroll-mt-20 pb-28 pt-8 sm:pb-20">
          <div className={WRAP}>
            <div className="relative overflow-hidden rounded-[8px] border border-bsq-line bg-bsq-dark/50 p-8 sm:p-14">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_80%_at_100%_0%,rgba(122,231,207,0.22),transparent_70%)]"
              />
              <div className="relative grid items-end gap-10 lg:grid-cols-[1.4fr_auto]">
                <div>
                  <Eyebrow>Next step</Eyebrow>
                  <h2 className="mt-4 max-w-[20ch] text-[clamp(32px,4.8vw,52px)] font-medium leading-[1.08] tracking-[-0.03em] text-bsq-heading">
                    Want the real thing, {model.contactName.split(" ")[0]}?
                  </h2>
                  <p className="mt-5 max-w-[54ch] text-[17px] leading-relaxed text-bsq-body">
                    What you dragged through is a working build, not a picture. Finished properly it&rsquo;s{" "}
                    <span className="text-bsq-heading">{model.turnaround}</span> — copy, photography direction, and a site
                    you can update yourself. Fifteen minutes on a call and we&rsquo;ll walk you through the plan and the
                    number.
                  </p>
                </div>
                <BookButton href={model.calLink} label="Book 15 minutes (final)" size="lg" />
              </div>
            </div>
            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-bsq-line pt-6 text-[13.5px] text-bsq-body">
              <Wordmark />
              <p>Khaled Shariar · Brandsquare · Dhaka. This preview link is private to {model.company}.</p>
            </div>
          </div>
        </section>
      </main>

      <MobileCta calLink={model.calLink} />
    </div>
  );
}
