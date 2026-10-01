/**
 * Evacor shell · vendored from bsqagency/evacor-design-system (shell/).
 * Do not edit this copy: change the design system and release; the sync updates every app.
 *
 * The page building blocks every Evacor app uses inside the shell, so page
 * content looks the same in every app too (the handbook's "Dashboard" and
 * "Panel" patterns):
 *
 *   SuiteHero    the dashboard hero: greeting, one-line subtitle, count chip,
 *                ONE grouped KPI strip, at most two actions (one accent)
 *   SuitePanel   a content panel with the standard header (title, meta, action);
 *                `flush` for a table or list that runs edge to edge
 *   SuiteEmpty   the centred empty state that fills its panel
 *
 * Drawn with the Tailwind components in ui/ (Hero, Kpis, Panel, Empty), so a
 * Tailwind app must import the adapters (README section 9). Server-safe: no hooks,
 * no client code.
 */

import type { ReactNode } from "react";
import { Panel } from "../evacor-ui/card";
import { cn } from "../evacor-ui/cn";
import { Empty } from "../evacor-ui/empty";
import { Hero, Kpis, type Kpi } from "../evacor-ui/hero";

export type SuiteKpi = Kpi;

/** The one grouped KPI strip: every KPI on one row under one rule. Use inside SuiteHero, or on its own. */
export function SuiteKpis({ kpis }: { kpis: SuiteKpi[] }) {
  // ev-kit: the scope the older recipes need, for recipe markup an app puts in a label or value.
  return <Kpis className="ev-kit" kpis={kpis} />;
}

/**
 * The dashboard hero. `actions`: at most two buttons, the main one `.ev-btn .ev-btn--accent .ev-btn--sm`,
 * the other `.ev-btn .ev-btn--secondary .ev-btn--sm`.
 */
export function SuiteHero({
  title,
  subtitle,
  chip,
  kpis,
  actions,
  children,
}: {
  /** "Good morning, <First name>". */
  title: ReactNode;
  /** One line. */
  subtitle?: ReactNode;
  /** A short status, e.g. "3 open". */
  chip?: ReactNode;
  kpis?: SuiteKpi[];
  actions?: ReactNode;
  /** Anything else the hero must hold (rare). */
  children?: ReactNode;
}) {
  return (
    <Hero className="ev-kit" title={title} subtitle={subtitle} chip={chip} kpis={kpis} actions={actions}>
      {children}
    </Hero>
  );
}

/**
 * A content panel with the handbook's header: title (20px/500), an optional meta
 * line and one action at the end. `flush` removes the body padding (tables, lists)
 * while the header keeps its own, so a title never touches the edge.
 */
export function SuitePanel({
  title,
  meta,
  action,
  flush = false,
  fill = false,
  className,
  id,
  children,
}: {
  title?: ReactNode;
  meta?: ReactNode;
  action?: ReactNode;
  flush?: boolean;
  /** Stretch to the bottom of the screen (the last panel on a page). */
  fill?: boolean;
  className?: string;
  id?: string;
  children?: ReactNode;
}) {
  return (
    <Panel
      as="section"
      id={id}
      className={cn(
        // ev-sp-panel(--flush, --fill): no style of their own any more; kept as hooks for apps' layout CSS.
        "ev-sp-panel flex min-w-0 flex-col",
        flush && "ev-sp-panel--flush overflow-hidden p-0",
        fill && "ev-sp-panel--fill flex-[1_0_auto]",
        className,
      )}
    >
      {title || meta || action ? (
        <header
          className={cn(
            "flex min-w-0 flex-wrap items-center gap-x-3.5 gap-y-1.5",
            flush
              ? "m-0 border-b border-solid border-bd-rule px-7 pt-[22px] pb-4 [@media(max-width:720px)]:px-[18px] [@media(max-width:720px)]:pt-[18px] [@media(max-width:720px)]:pb-3.5"
              : "mb-[18px]",
          )}
        >
          {title ? (
            <h2 className="m-0 text-[20px] leading-[1.25] font-medium tracking-[-.02em] text-t1">{title}</h2>
          ) : null}
          {meta ? <div className="text-[13px] font-normal text-t-meta">{meta}</div> : null}
          <div className="flex-1" />
          {action ? <div className="flex items-center gap-2 text-[13px]">{action}</div> : null}
        </header>
      ) : null}
      <div className="flex min-w-0 flex-[1_0_auto] flex-col">{children}</div>
    </Panel>
  );
}

/** The empty state: centred in whatever space its panel has. */
export function SuiteEmpty({
  title,
  body,
  action,
  icon,
}: {
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return <Empty title={title} body={body} action={action} icon={icon} />;
}
