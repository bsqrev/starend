import type { ReactNode } from "react";
import {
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
import { buttonVariants } from "@/components/evacor-ui/button";
import { Panel, cardClasses } from "@/components/evacor-ui/card";
import { cn } from "@/components/evacor-ui/cn";
import { Pill } from "@/components/evacor-ui/pill";
import { formatPoints } from "@/lib/points";
import type { PreviewModel } from "@/lib/preview-model";
import type { SectionKey } from "@/lib/sections";
import type { PillarIcon } from "@/lib/validation/library";
import AuditFeed from "./audit-feed";
import BookingCalendar from "./booking-calendar";
import Compare from "./compare";
import CtaLink from "./cta-link";
import Faq from "./faq";
import MobileCta from "./mobile-cta";
import { SampleTag } from "./sample-tag";
import PreviewTracker from "./tracker";

const PILLAR_ICONS: Record<PillarIcon, LucideIcon> = {
  speed: Gauge,
  robust: ShieldCheck,
  ux: MousePointerClick,
  brand: Palette,
  seo: Search,
  mobile: Smartphone,
};

/** Page width: the content is 1140px wide (1188px with the 24px gutters either side). The side-by-side uses it too. */
const WRAP = "mx-auto box-border w-full max-w-[1188px] px-6";

/** Every major section: 200px above and below, at every width. */
const SECTION_Y = "py-[200px]";

/** The FAQ and the closing call: 96px above and below, as the design's compact sections. */
const SECTION_Y_COMPACT = "py-24";

/** A card on the page: the system's Card frame on a semantic element (article, figure). */
const card = (className?: string) => cn(cardClasses(), className);

/** Small uppercase label, as in the system's menus and nav groups. */
const LABEL = "text-[11px] font-medium uppercase tracking-[0.12em]";

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className={cn(LABEL, "flex items-center gap-2 text-t-muted")}>
      <span className="size-1.5 shrink-0 rounded-full bg-t-muted" aria-hidden />
      {children}
    </p>
  );
}

/** A title whose end can be muted. */
function Title({ main, muted }: { main: string; muted: string }) {
  return (
    <>
      {main}
      {muted && (
        <>
          {" "}
          <span className="text-t-muted">{muted}</span>
        </>
      )}
    </>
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
    <section id={id} data-section={id} className={cn("scroll-mt-6", SECTION_Y)}>
      <div className={WRAP}>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="mt-4 max-w-[26ch] text-[clamp(30px,4.4vw,44px)] font-medium leading-[1.15] tracking-[-0.025em] text-t1">{title}</h2>
        {intro && <p className="mt-4 max-w-[62ch] text-[17px] leading-relaxed text-t-body">{intro}</p>}
        <div className="mt-10 sm:mt-14">{children}</div>
      </div>
    </section>
  );
}

/**
 * The booking link. One of them is the page's accent (the final call to action; on phones the
 * sticky bar takes over until it comes into view): the accent is the one commit action per
 * screen. Any other copy of it, like the one in the intro, is the monochrome secondary.
 */
function BookButton({ href, variant, label }: { href: string; variant: "accent" | "secondary"; label: string }) {
  const where = variant === "accent" ? "final" : "intro";
  if (variant === "accent") {
    return (
      <CtaLink
        href={href}
        where={where}
        className={cn(buttonVariants({ variant: "accent" }), "inline-flex h-14 items-center justify-center px-7 text-[16px] max-sm:w-full")}
      >
        {label}
      </CtaLink>
    );
  }
  return (
    <CtaLink href={href} where={where} className={cn(buttonVariants({ variant: "secondary" }), "inline-flex h-11 items-center gap-2")}>
      {label}
      <ArrowRight className="size-4" aria-hidden />
    </CtaLink>
  );
}

/** Their audit, as a two-column block: what it is and the running total on the left, the list that scrolls on its own on the right. */
function Audit({ model }: { model: PreviewModel }) {
  const t = model.copy;
  const problems = model.findings.filter((f) => f.points < 0);
  const strengths = model.findings.filter((f) => f.points > 0);
  const against = problems.reduce((sum, f) => sum + f.points, 0);
  const forThem = strengths.reduce((sum, f) => sum + f.points, 0);
  // Findings saved before points existed have none: show the list, without a score.
  const scored = problems.length + strengths.length > 0;
  const totals = [
    { label: t.findingsAgainst, value: formatPoints(against), note: `${problems.length} ${problems.length === 1 ? "problem" : "problems"}` },
    { label: t.findingsFor, value: formatPoints(forThem), note: `${strengths.length} ${strengths.length === 1 ? "strength" : "strengths"}` },
    { label: t.findingsNet, value: formatPoints(against + forThem), note: t.findingsNetNote },
  ];
  return (
    <section id="findings" data-section="findings" className={cn("scroll-mt-6", SECTION_Y)}>
      <div className={WRAP}>
        <div className="flex items-center justify-between gap-4 border-b border-bd-rule pb-4">
          <p className={cn(LABEL, "flex items-center gap-3 text-t1")}>
            <span className="h-4 w-0.5 shrink-0 bg-t1" aria-hidden />
            <span className="shrink-0 tabular-nums text-t-meta">001</span>
            {t.findingsEyebrow}
          </p>
          <p className="m-0 shrink-0 whitespace-nowrap text-[13px] tabular-nums text-t-meta">({model.findings.length})</p>
        </div>
        <div className="pt-10 lg:pt-12">
          <h2 className="m-0 max-w-[560px] text-balance text-[clamp(32px,4vw,52px)] font-medium leading-[1.1] tracking-[-0.02em] text-t1">
            <Title main={t.findingsTitle} muted={t.findingsTitleMuted} />
          </h2>
          {(scored ? t.findingsIntroScored : t.findingsIntroPlain) && (
            <p className="mt-6 max-w-[600px] whitespace-pre-line text-[17px] leading-[1.7] text-t-body">
              {scored ? t.findingsIntroScored : t.findingsIntroPlain}
            </p>
          )}
        </div>
        <div className="grid gap-10 pt-10 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-start lg:gap-[72px] lg:pt-12">
          <div className="flex flex-col gap-12 lg:sticky lg:top-24">
            {scored && (
              <dl className="m-0 grid grid-cols-3 gap-4 border-t border-bd-rule pt-6">
                {totals.map((t) => (
                  <div key={t.label}>
                    <dt className={cn(LABEL, "text-t-meta")}>{t.label}</dt>
                    <dd className="m-0 mt-2 text-[clamp(26px,3.4vw,36px)] font-medium leading-none tracking-[-0.03em] tabular-nums text-t1">{t.value}</dd>
                    <dd className="m-0 mt-2 text-[13px] text-t-meta">{t.note}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <div>
            <AuditFeed
              items={model.findings}
              labels={{
                problem: t.findingsProblem,
                strength: t.findingsStrength,
                note: t.findingsFeedNote,
                pause: t.findingsPause,
                play: t.findingsPlay,
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/** The prospect-facing page: the side-by-side box is the first thing on it. Shared by /web/[slug] and the admin's draft view. */
export default function PreviewPage({ model, track }: { model: PreviewModel; track: boolean }) {
  const { library, showSamples, copy: t } = model;
  const hasProof = library.testimonials.length > 0 || library.caseStudies.length > 0;
  const hasOffer = library.included.length > 0 || library.process.length > 0 || Boolean(library.guarantee.title);
  const hasRebuild = library.pillars.length > 0 || model.brand !== null;

  const nav: Array<{ key: SectionKey; label: string; show: boolean }> = [
    { key: "compare", label: t.menuCompare, show: true },
    { key: "findings", label: t.menuFindings, show: model.findings.length > 0 },
    { key: "rebuild", label: t.menuRebuild, show: hasRebuild },
    { key: "proof", label: t.menuProof, show: hasProof },
    { key: "offer", label: t.menuOffer, show: hasOffer },
    { key: "faq", label: t.menuFaq, show: library.faqs.length > 0 },
  ];
  const links = nav.filter((item) => item.show);

  return (
    <PreviewTracker slug={model.slug} enabled={track}>
      {/*
       * The page is always the Brand theme, wherever it renders (the admin's draft view is outside
       * /web, so its layout doesn't force it). The glow comes from the theme's page pattern on .ev-page.
       */}
      <div data-theme="brand">
        <div className="pv-page ev-page relative min-h-screen overflow-x-clip text-t-body wrap-anywhere">
          <main className="relative">
            {/* Side by side */}
            <section id="compare" data-section="compare" className="pt-3 sm:pt-4">
              <div className={WRAP}>
                <Compare
                  before={model.before}
                  after={model.after}
                  labels={{ compare: t.compareLabel, fullPreview: t.compareFullPreview, scrollBelow: t.compareScrollBelow }}
                />
              </div>
            </section>

            {/* Intro */}
            <section id="hero" data-section="hero" className="pb-[200px] pt-10 sm:pt-14 lg:pt-16">
              <div className={WRAP}>
                <Panel className="grid min-w-0 gap-10 p-[18px] sm:p-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-14 lg:p-10">
                  <div data-item="intro|Headline and pitch" className="min-w-0">
                    <Eyebrow>{t.heroEyebrow}</Eyebrow>
                    {model.headlineHtml ? (
                      <h1
                        className="mt-5 max-w-[24ch] text-[clamp(30px,3.6vw,46px)] font-normal leading-[1.2] tracking-[-0.02em] text-t1 text-balance [&_em]:font-medium [&_em]:not-italic [&_em]:text-t1"
                        dangerouslySetInnerHTML={{ __html: model.headlineHtml }}
                      />
                    ) : (
                      <h1 className="mt-5 max-w-[24ch] text-[clamp(30px,3.6vw,46px)] font-normal leading-[1.2] tracking-[-0.02em] text-t1 text-balance">
                        A second look at {model.company}&rsquo;s website
                      </h1>
                    )}
                    {model.lede && <p className="mt-6 max-w-[56ch] text-[19px] font-medium leading-[1.4] text-t1">{model.lede}</p>}
                    {(t.heroPitchTitle || t.heroPitchBody1 || t.heroPitchBody2) && (
                      <div className="mt-8 max-w-[56ch] border-t border-bd-rule pt-8 text-[17px] leading-relaxed text-t-body">
                        {t.heroPitchTitle && (
                          <p className="whitespace-pre-line text-[22px] font-medium leading-snug tracking-[-0.02em] text-t1">{t.heroPitchTitle}</p>
                        )}
                        {t.heroPitchBody1 && <p className="mt-4 whitespace-pre-line text-[16px] leading-[1.6]">{t.heroPitchBody1}</p>}
                        {t.heroPitchBody2 && <p className="mt-4 whitespace-pre-line text-[16px] leading-[1.6]">{t.heroPitchBody2}</p>}
                      </div>
                    )}
                    <div className="mt-9 flex flex-wrap items-center gap-3">
                      <BookButton href="#cta" variant="secondary" label={t.heroButton} />
                    </div>
                  </div>

                  {/* One frame per region: the summary is set off from the intro by a rule, not a second box. */}
                  <aside className="min-w-0 border-t border-bd-rule pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-14">
                    {model.findings.length > 0 ? (
                      <>
                        <p className={cn(LABEL, "text-t-muted")}>{t.heroSummary}</p>
                        <ul className="mt-4 divide-y divide-bd-rule">
                          {model.findings.slice(0, 3).map((f, i) => (
                            <li key={`${i}-${f.label}`} data-item={`summary|${f.label}`} className="py-4 first:pt-1">
                              <p className="text-[30px] font-medium leading-none tracking-[-0.03em] text-t1">{f.metric}</p>
                              <p className="mt-2 text-[14px] text-t-body">{f.label}</p>
                            </li>
                          ))}
                        </ul>
                        <a href="#findings" className="mt-1 inline-flex min-h-11 items-center text-[14px] text-t1 underline-offset-4 hover:underline">
                          {t.heroSummaryLink}
                        </a>
                      </>
                    ) : (
                      <>
                        <p className={cn(LABEL, "text-t-muted")}>{t.heroMenuHeading}</p>
                        <ol className="mt-4 divide-y divide-bd-rule">
                          {links.map((item, i) => (
                            <li key={item.key}>
                              <a
                                href={`#${item.key}`}
                                className="flex min-h-11 items-center gap-4 py-3 text-[16px] text-t1 transition-colors duration-(--dur-1) ease-(--ease) hover:text-t-hover"
                              >
                                <span className="w-6 text-[13px] tabular-nums text-t-meta">{String(i + 1).padStart(2, "0")}</span>
                                {item.label}
                              </a>
                            </li>
                          ))}
                        </ol>
                      </>
                    )}
                  </aside>
                </Panel>
              </div>
            </section>

            {/* Findings: the audit, scored. Problems cost points, strengths earn them. */}
            {model.findings.length > 0 && <Audit model={model} />}

            {/* Why the rebuild */}
            {hasRebuild && (
              <Section
                id="rebuild"
                eyebrow={t.rebuildEyebrow}
                title={<Title main={t.rebuildTitle} muted={t.rebuildTitleMuted} />}
                intro={t.rebuildIntro || undefined}
              >
                {library.pillars.length > 0 && (
                  <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                    {library.pillars.map((pillar, i) => {
                      const Icon = PILLAR_ICONS[pillar.icon];
                      return (
                        <article key={`${i}-${pillar.title}`} data-slot="card" data-item={`pillar|${pillar.title}`} className="pv-reveal relative flex flex-col border-t border-bd-rule pt-8">
                          <span className="absolute -top-[5px] left-0 size-[9px] rounded-full border border-bd-rule bg-t-muted" aria-hidden />
                          <div className="flex items-center justify-between gap-3">
                            <p className={cn(LABEL, "flex items-center gap-2 text-t-muted")}>
                              <span>{String(i + 1).padStart(2, "0")}</span>
                              <Icon className="size-4" aria-hidden />
                            </p>
                            {showSamples && pillar.sample && <SampleTag />}
                          </div>
                          <h3 className="mt-6 text-[22px] font-medium leading-snug tracking-[-0.015em] text-t1">{pillar.title}</h3>
                          <p className="mt-3 text-[15px] leading-relaxed text-t-body">{pillar.body}</p>
                        </article>
                      );
                    })}
                  </div>
                )}

                {model.brand && (
                  <div data-slot="card" data-item="brand|Colours and type" className={card("mt-4 overflow-hidden p-0")}>
                    {/* minmax(0, ...) so a long domain can't widen the column past a phone screen. */}
                    <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                      {(
                        [
                          { title: t.rebuildToday, colors: model.brand.theirColors, font: model.brand.theirFont, ours: false },
                          { title: t.rebuildOurs, colors: model.brand.ourColors, font: model.brand.ourFont, ours: true },
                        ] as const
                      ).map((side) => (
                        <div
                          key={side.title}
                          className={cn("p-6 sm:p-8", side.ours ? "border-t border-bd-rule md:border-t-0 md:border-l" : "")}
                        >
                          <p className={cn(LABEL, "[overflow-wrap:anywhere]", side.ours ? "text-t1" : "text-t-muted")}>{side.title}</p>
                          {side.colors.length > 0 && (
                            <div className="mt-5 flex gap-2">
                              {side.colors.map((color) => (
                                <div key={color} className="min-w-0 flex-1">
                                  {/* The lead's own brand colours: data from the database, not design-system colours. */}
                                  <div className="h-16 rounded border border-bd-chip" style={{ backgroundColor: color }} />
                                  <p className="mt-2 truncate font-mono text-[11.5px] uppercase text-t-meta">{color}</p>
                                </div>
                              ))}
                            </div>
                          )}
                          {side.font && (
                            <p className="mt-5 text-[15px] text-t-body">
                              {t.rebuildType} <span className="text-t1">{side.font}</span>
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                    {model.brand.note && (
                      <p className="border-t border-bd-rule px-6 py-5 text-[15px] leading-relaxed text-t-body sm:px-8">{model.brand.note}</p>
                    )}
                  </div>
                )}
              </Section>
            )}

            {/* Proof */}
            {hasProof && (
              <Section id="proof" eyebrow={t.proofEyebrow} title={<Title main={t.proofTitle} muted={t.proofTitleMuted} />}>
                {library.caseStudies.length > 0 && (
                  <div className="grid gap-4 md:grid-cols-2">
                    {library.caseStudies.map((study, i) => (
                      <article key={`${i}-${study.client}`} data-slot="card" data-item={`case-study|${study.client}`} className={card("pv-reveal flex flex-col")}>
                        <div className="flex flex-wrap items-center gap-3">
                          <h3 className="text-[22px] font-medium tracking-[-0.015em] text-t1">{study.client}</h3>
                          {study.industry && <Pill>{study.industry}</Pill>}
                          {showSamples && study.sample && <SampleTag />}
                        </div>
                        <p className="mt-4 text-[16px] leading-relaxed text-t-body">{study.summary}</p>
                        {study.results.length > 0 && (
                          <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-bd-rule pt-6 sm:grid-cols-3">
                            {study.results.map((result, j) => (
                              <div key={`${j}-${result.label}`}>
                                <dt className="sr-only">{result.label}</dt>
                                <dd className="text-[30px] font-medium leading-none tracking-[-0.03em] text-t1">{result.metric}</dd>
                                <dd className="mt-2 text-[13px] text-t-meta">{result.label}</dd>
                              </div>
                            ))}
                          </dl>
                        )}
                        {study.url && (
                          <a
                            href={study.url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-auto inline-flex min-h-11 items-center gap-1.5 pt-6 text-[14px] text-t1 underline-offset-4 hover:underline"
                          >
                            {t.proofLink} <ArrowUpRight className="size-4" aria-hidden />
                          </a>
                        )}
                      </article>
                    ))}
                  </div>
                )}

                {library.testimonials.length > 0 && (
                  <div className={cn("grid gap-4 md:grid-cols-2 lg:grid-cols-3", library.caseStudies.length > 0 && "mt-4")}>
                    {library.testimonials.map((t, i) => (
                      <figure key={`${i}-${t.name}`} data-slot="card" data-item={`testimonial|${t.name}`} className={card("pv-reveal m-0 flex flex-col")}>
                        <div className="flex items-start justify-between gap-3">
                          <Quote className="size-6 text-t-icon" aria-hidden />
                          {showSamples && t.sample && <SampleTag />}
                        </div>
                        <blockquote className="mt-5 text-[16.5px] leading-relaxed text-t1">&ldquo;{t.quote}&rdquo;</blockquote>
                        <figcaption className="mt-auto pt-6 text-[14px]">
                          <span className="block font-medium text-t1">{t.name}</span>
                          {t.role && <span className="text-t-muted">{t.role}</span>}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                )}
              </Section>
            )}

            {/* What you get */}
            {hasOffer && (
              <Section
                id="offer"
                eyebrow={t.offerEyebrow}
                title={<Title main={t.offerTitle} muted={t.offerTitleMuted} />}
              >
                <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
                  {library.included.length > 0 && (
                    <div>
                      <h3 className={cn(LABEL, "text-t1")}>{t.offerIncluded}</h3>
                      <ul className="mt-5 border-t border-bd-rule">
                        {library.included.map((item, i) => (
                          <li key={`${i}-${item.title}`} data-item={`included|${item.title}`} className="flex gap-4 border-b border-bd-rule py-4">
                            <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded bg-fill1 text-t1">
                              <Check className="size-3.5" aria-hidden />
                            </span>
                            <div>
                              <p className="flex flex-wrap items-center gap-3 text-[16px] font-medium text-t1">
                                {item.title}
                                {showSamples && item.sample && <SampleTag />}
                              </p>
                              {item.body && <p className="mt-1 text-[15px] leading-relaxed text-t-body">{item.body}</p>}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {library.process.length > 0 && (
                    <div>
                      <h3 className={cn(LABEL, "text-t1")}>{t.offerProcess}</h3>
                      <ol className="relative mt-5">
                        {library.process.map((step, i) => (
                          <li key={`${i}-${step.title}`} data-item={`step|${step.title}`} className="relative flex gap-5 pb-8 last:pb-0">
                            {i < library.process.length - 1 && <span aria-hidden className="absolute bottom-0 left-[17px] top-10 w-px bg-bd-rule" />}
                            <span className="grid size-9 shrink-0 place-items-center rounded border border-bd-chip bg-fill2 text-[13px] font-medium tabular-nums text-t1">
                              {i + 1}
                            </span>
                            <div className="pt-1.5">
                              <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                                <span className="text-[17px] font-medium text-t1">{step.title}</span>
                                {step.duration && <Pill>{step.duration}</Pill>}
                                {showSamples && step.sample && <SampleTag />}
                              </p>
                              {step.body && <p className="mt-2 text-[15px] leading-relaxed text-t-body">{step.body}</p>}
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>

                {library.guarantee.title && (
                  <Panel data-item={`guarantee|${library.guarantee.title}`} className="mt-12 flex flex-col gap-5 p-[18px] sm:flex-row sm:items-start sm:p-7">
                    <span className="grid size-12 shrink-0 place-items-center rounded bg-fill1 text-t1">
                      <ShieldCheck className="size-6" aria-hidden />
                    </span>
                    <div>
                      <p className="flex flex-wrap items-center gap-3 text-[20px] font-medium text-t1">
                        {library.guarantee.title}
                        {showSamples && library.guarantee.sample && <SampleTag />}
                      </p>
                      {library.guarantee.body && <p className="mt-2 max-w-[70ch] text-[16px] leading-relaxed text-t-body">{library.guarantee.body}</p>}
                    </div>
                  </Panel>
                )}
              </Section>
            )}

            {/* Questions */}
            {library.faqs.length > 0 && (
              <section id="faq" data-section="faq" className={cn("scroll-mt-6", SECTION_Y_COMPACT)}>
                <div className={WRAP}>
                  <Panel className="p-[18px] sm:p-7 lg:p-11">
                    <div className="grid gap-10 lg:grid-cols-[1fr_1.45fr] lg:gap-14">
                      <div className="min-w-0">
                        <Eyebrow>{t.faqEyebrow}</Eyebrow>
                        <h2 className="mt-4 text-[clamp(34px,4vw,48px)] font-medium leading-[1.05] tracking-[-0.025em] text-t1">
                          <Title main={t.faqTitle} muted={t.faqTitleMuted} />
                        </h2>
                      </div>
                      <div className="min-w-0">
                        <Faq items={library.faqs} showSamples={showSamples} />
                      </div>
                    </div>
                  </Panel>
                </div>
              </section>
            )}

            {/* Book a call */}
            <section id="cta" data-section="cta" className={cn("scroll-mt-6", SECTION_Y_COMPACT)}>
              <div className={WRAP}>
                <Panel className="p-[18px] sm:p-7 lg:p-10">
                  <div className="flex items-center gap-3 border-b border-bd-rule pb-5 text-[13px] text-t-muted">
                    <Eyebrow>{t.ctaEyebrow}</Eyebrow>
                  </div>
                  <div className="grid gap-10 pt-10 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-14">
                    <div className="min-w-0">
                      <h2 className="text-[clamp(44px,7vw,104px)] font-medium leading-[1.02] tracking-[-0.045em] text-t1">{t.ctaTitle}</h2>
                      {t.ctaBody && <p className="mt-6 max-w-[54ch] whitespace-pre-line text-[17px] leading-relaxed text-t-body">{t.ctaBody}</p>}
                    </div>
                    <BookingCalendar />
                  </div>
                </Panel>
              </div>
            </section>
          </main>

          <MobileCta calLink="#cta" label={t.ctaSticky} />
        </div>
      </div>
    </PreviewTracker>
  );
}
