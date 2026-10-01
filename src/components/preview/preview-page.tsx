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
import { Status } from "@/components/evacor-ui/status";
import { formatPoints } from "@/lib/points";
import type { PreviewModel, ScoreRow } from "@/lib/preview-model";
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
function BookButton({ href, variant }: { href: string; variant: "accent" | "secondary" }) {
  const where = variant === "accent" ? "final" : "intro";
  if (variant === "accent") {
    return (
      <CtaLink
        href={href}
        where={where}
        className={cn(buttonVariants({ variant: "accent" }), "inline-flex h-14 items-center justify-center px-7 text-[16px] max-sm:w-full")}
      >
        Book 15 minutes
      </CtaLink>
    );
  }
  return (
    <CtaLink href={href} where={where} className={cn(buttonVariants({ variant: "secondary" }), "inline-flex h-11 items-center gap-2")}>
      Book 15 minutes
      <ArrowRight className="size-4" aria-hidden />
    </CtaLink>
  );
}

/** One bar of the scorecard. Indicator colour only says "better" (mint); everything else is monochrome. */
function Bar({ pct, tone }: { pct: number | null; tone: "theirs" | "ours" | "ours-better" }) {
  if (pct === null) return null;
  const fill = tone === "ours-better" ? "bg-ind-mint-b" : tone === "ours" ? "bg-t1" : "bg-t-faint";
  return (
    <div className="mt-2 h-1.5 w-full overflow-hidden rounded bg-fill2">
      <div className={cn("h-full rounded", fill)} style={{ width: `${Math.max(pct, 2)}%` }} />
    </div>
  );
}

function ScoreRowView({ row }: { row: ScoreRow }) {
  return (
    <div data-item={`scorecard|${row.label}`} className="pv-reveal grid gap-4 border-b border-bd-rule py-5 sm:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1fr)_88px] sm:items-center sm:gap-8">
      <div>
        <p className="text-[16px] font-medium text-t1">{row.label}</p>
        <p className="mt-0.5 text-[13px] text-t-meta">{row.better === "lower" ? "Lower is better" : "Higher is better"}</p>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:contents">
        <div>
          <p className={cn(LABEL, "text-t-meta sm:hidden")}>Your site</p>
          <p className="text-[24px] font-medium tabular-nums tracking-[-0.02em] text-t-muted">{row.theirs}</p>
          <Bar pct={row.theirsPct} tone="theirs" />
        </div>
        <div>
          <p className={cn(LABEL, "text-t1 sm:hidden")}>Rebuild</p>
          <p className="text-[24px] font-medium tabular-nums tracking-[-0.02em] text-t1">{row.ours}</p>
          <Bar pct={row.oursPct} tone={row.oursWins ? "ours-better" : "ours"} />
        </div>
      </div>
      <div className="sm:text-right">{row.delta && <Status tone="mint">{row.delta}</Status>}</div>
    </div>
  );
}

/** Their audit, as a two-column block: what it is and the running total on the left, the list that scrolls on its own on the right. */
function Audit({ model }: { model: PreviewModel }) {
  const problems = model.findings.filter((f) => f.points < 0);
  const strengths = model.findings.filter((f) => f.points > 0);
  const against = problems.reduce((sum, f) => sum + f.points, 0);
  const forThem = strengths.reduce((sum, f) => sum + f.points, 0);
  // Findings saved before points existed have none: show the list, without a score.
  const scored = problems.length + strengths.length > 0;
  const totals = [
    { label: "Against", value: formatPoints(against), note: `${problems.length} ${problems.length === 1 ? "problem" : "problems"}` },
    { label: "For", value: formatPoints(forThem), note: `${strengths.length} ${strengths.length === 1 ? "strength" : "strengths"}` },
    { label: "Net", value: formatPoints(against + forThem), note: "on this audit" },
  ];
  return (
    <section id="findings" data-section="findings" className={cn("scroll-mt-6", SECTION_Y)}>
      <div className={WRAP}>
        <div className="flex items-center justify-between gap-4 border-b border-bd-rule pb-4">
          <p className={cn(LABEL, "flex items-center gap-3 text-t1")}>
            <span className="h-4 w-0.5 shrink-0 bg-t1" aria-hidden />
            <span className="shrink-0 tabular-nums text-t-meta">001</span>
            What we audited on {model.domain}
          </p>
          <p className="m-0 shrink-0 whitespace-nowrap text-[13px] tabular-nums text-t-meta">({model.findings.length})</p>
        </div>
        <div className="grid gap-10 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-0 lg:pt-12">
          <div className="flex flex-col justify-between gap-12 lg:pr-14">
            <div>
              <h2 className="m-0 max-w-[16ch] text-[clamp(30px,4.4vw,44px)] font-medium leading-[1.12] tracking-[-0.025em] text-t1">
                Where the current site <span className="text-t-muted">loses people.</span>
              </h2>
              <p className="mt-5 max-w-[44ch] text-[16px] leading-relaxed text-t-body">
                {scored
                  ? "We went through every page, on a phone and on a desktop. The counts are measured on the live site. The points are our judgement: a problem costs 1 to 7, a strength earns up to 3."
                  : "We went through the site on a phone and on a desktop. Every figure here is measured on the live site."}
              </p>
            </div>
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
          <div className="lg:border-l lg:border-bd-rule lg:pl-14">
            <AuditFeed items={model.findings} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** The prospect-facing page: the side-by-side box is the first thing on it. Shared by /web/[slug] and the admin's draft view. */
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
                <Compare before={model.before} after={model.after} domain={model.domain} />
              </div>
            </section>

            {/* Intro */}
            <section id="hero" data-section="hero" className={SECTION_Y}>
              <div className={WRAP}>
                <Panel className="grid gap-10 p-[18px] sm:p-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-14 lg:p-10">
                  <div data-item="intro|Headline and pitch">
                    <Eyebrow>
                      Prepared for {model.contactName} · {model.company}
                    </Eyebrow>
                    {model.headlineHtml ? (
                      <h1
                        className="mt-5 max-w-[20ch] text-[clamp(36px,5.4vw,60px)] font-medium leading-[1.08] tracking-[-0.035em] text-t1 [&_em]:not-italic [&_em]:text-t-muted"
                        dangerouslySetInnerHTML={{ __html: model.headlineHtml }}
                      />
                    ) : (
                      <h1 className="mt-5 max-w-[20ch] text-[clamp(36px,5.4vw,60px)] font-medium leading-[1.08] tracking-[-0.035em] text-t1">
                        A second look at {model.company}&rsquo;s website
                      </h1>
                    )}
                    {model.lede && <p className="mt-6 max-w-[56ch] text-[17px] leading-relaxed text-t-body">{model.lede}</p>}
                    <div className="mt-8 max-w-[56ch] border-t border-bd-rule pt-8 text-[17px] leading-relaxed text-t-body">
                      <p className="text-[22px] font-medium leading-snug tracking-[-0.02em] text-t1">
                        30 sec,
                        <br />
                        that&rsquo;s all any website gets to make a decision.
                      </p>
                      <p className="mt-4">
                        Whether it&rsquo;s a potential client weighing up a call or someone simply passing through, that view is the
                        only thing they take away.
                      </p>
                      <p className="mt-4">
                        I know the window is narrow. But I&rsquo;m telling you, this specific one we built is worth every second of it.
                      </p>
                    </div>
                    <div className="mt-9 flex flex-wrap items-center gap-3">
                      <BookButton href="#cta" variant="secondary" />
                    </div>
                  </div>

                  {/* One frame per region: the summary is set off from the intro by a rule, not a second box. */}
                  <aside className="border-t border-bd-rule pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-14">
                    {wins.length > 0 ? (
                      <>
                        <p className={cn(LABEL, "text-t-muted")}>Measured today</p>
                        <ul className="mt-4 divide-y divide-bd-rule">
                          {wins.slice(0, 3).map((row) => (
                            <li key={row.label} data-item={`summary|${row.label}`} className="py-4 first:pt-1 last:pb-0">
                              <p className="text-[14px] text-t-body">{row.label}</p>
                              <p className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                <span className="text-[20px] tabular-nums text-t-muted line-through decoration-bd-active">{row.theirs}</span>
                                <span className="text-[28px] font-medium tabular-nums tracking-[-0.02em] text-t1">{row.ours}</span>
                                <Status tone="mint" className="ml-auto self-center">
                                  {row.delta}
                                </Status>
                              </p>
                            </li>
                          ))}
                        </ul>
                        <a href="#scorecard" className="mt-5 inline-flex min-h-11 items-center text-[14px] text-t1 underline-offset-4 hover:underline">
                          Full scorecard
                        </a>
                      </>
                    ) : model.findings.length > 0 ? (
                      <>
                        <p className={cn(LABEL, "text-t-muted")}>What we found</p>
                        <ul className="mt-4 divide-y divide-bd-rule">
                          {model.findings.slice(0, 3).map((f, i) => (
                            <li key={`${i}-${f.label}`} data-item={`summary|${f.label}`} className="py-4 first:pt-1">
                              <p className="text-[30px] font-medium leading-none tracking-[-0.03em] text-t1">{f.metric}</p>
                              <p className="mt-2 text-[14px] text-t-body">{f.label}</p>
                            </li>
                          ))}
                        </ul>
                        <a href="#findings" className="mt-1 inline-flex min-h-11 items-center text-[14px] text-t1 underline-offset-4 hover:underline">
                          All findings
                        </a>
                      </>
                    ) : (
                      <>
                        <p className={cn(LABEL, "text-t-muted")}>On this page</p>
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

            {/* Scorecard */}
            {model.scorecard.length > 0 && (
              <Section
                id="scorecard"
                eyebrow="Measured, not claimed"
                title={
                  <>
                    {model.domain} <span className="text-t-muted">vs. the rebuild</span>
                  </>
                }
                intro={
                  <>
                    The same tests on both sites, the same day.{" "}
                    {model.scorecardNote && <span className="text-t1">{model.scorecardNote}.</span>}
                  </>
                }
              >
                <div className={cn(LABEL, "hidden grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1fr)_88px] gap-8 border-b border-bd-rule pb-3 text-t-meta sm:grid")}>
                  <span>Metric</span>
                  <span>Your site</span>
                  <span className="text-t1">Rebuild</span>
                  <span className="text-right">Change</span>
                </div>
                {model.scorecard.map((row) => (
                  <ScoreRowView key={row.label} row={row} />
                ))}
              </Section>
            )}

            {/* Findings: the audit, scored. Problems cost points, strengths earn them. */}
            {model.findings.length > 0 && <Audit model={model} />}

            {/* Why the rebuild */}
            {hasRebuild && (
              <Section
                id="rebuild"
                eyebrow="Why the rebuild"
                title={
                  <>
                    Built on a different level. <span className="text-t-muted">Inside and out.</span>
                  </>
                }
                intro="What you dragged through is the real thing: the same code that would go live. Here is what's under it."
              >
                {library.pillars.length > 0 && (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {library.pillars.map((pillar, i) => {
                      const Icon = PILLAR_ICONS[pillar.icon];
                      return (
                        <article key={`${i}-${pillar.title}`} data-slot="card" data-item={`pillar|${pillar.title}`} className={card("pv-reveal")}>
                          <div className="flex items-start justify-between gap-3">
                            <span className="grid size-10 place-items-center rounded bg-fill1 text-t1">
                              <Icon className="size-5" aria-hidden />
                            </span>
                            {showSamples && pillar.sample && <SampleTag />}
                          </div>
                          <h3 className="mt-6 text-[20px] font-medium leading-snug tracking-[-0.01em] text-t1">{pillar.title}</h3>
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
                          { title: `Today · ${model.domain}`, colors: model.brand.theirColors, font: model.brand.theirFont, ours: false },
                          { title: "The rebuild", colors: model.brand.ourColors, font: model.brand.ourFont, ours: true },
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
                              Type: <span className="text-t1">{side.font}</span>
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
              <Section id="proof" eyebrow="Proof" title="Work that already earns its keep">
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
                            See the site <ArrowUpRight className="size-4" aria-hidden />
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
                eyebrow="What you get"
                title={
                  <>
                    Finished properly in {model.turnaround}. <span className="text-t-muted">Not a template.</span>
                  </>
                }
              >
                <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
                  {library.included.length > 0 && (
                    <div>
                      <h3 className={cn(LABEL, "text-t1")}>Included</h3>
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
                      <h3 className={cn(LABEL, "text-t1")}>How it works</h3>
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
              <Section id="faq" eyebrow="Questions" title="What people usually ask before a call">
                <Faq items={library.faqs} showSamples={showSamples} />
              </Section>
            )}

            {/* Book a call */}
            <section id="cta" data-section="cta" className={cn("scroll-mt-6", SECTION_Y)}>
              <div className={WRAP}>
                <Panel className="p-[18px] sm:p-7 lg:p-10">
                  <div className="grid gap-10">
                    <div>
                      <Eyebrow>Next step</Eyebrow>
                      <h2 className="mt-4 max-w-[20ch] text-[clamp(32px,4.8vw,52px)] font-medium leading-[1.08] tracking-[-0.03em] text-t1">
                        Want the real thing, {model.contactName.split(" ")[0]}?
                      </h2>
                      <p className="mt-5 max-w-[54ch] text-[17px] leading-relaxed text-t-body">
                        What you dragged through is a working build, not a picture. Finished properly it&rsquo;s{" "}
                        <span className="text-t1">{model.turnaround}</span>, with copy, photography direction, and a site you can
                        update yourself. Fifteen minutes on a call and we&rsquo;ll walk you through the plan and the number.
                      </p>
                    </div>
                    <BookingCalendar />
                  </div>
                </Panel>
              </div>
            </section>
          </main>

          <MobileCta calLink="#cta" />
        </div>
      </div>
    </PreviewTracker>
  );
}
