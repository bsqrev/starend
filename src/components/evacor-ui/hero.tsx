// Hero and Kpis: the dashboard hero, drawn exactly as `.ev-panel.ev-hero` with
// `.ev-hero-*`, `.ev-chip` and the KPI strip `.ev-kpis` / `.ev-kpi*`.
//
//   <Hero
//     title="Good morning, Khaled"                     an <h1>
//     subtitle="Three invoices are waiting."            one line
//     chip="1 event live"                               a short live status
//     kpis={[{ label: 'Paid', value: 'BDT 48,200', meta: 'Last 30 days', trend: { text: '+12%', tone: 'good' } }]}
//     actions={<><Button variant="accent" size="sm">New invoice</Button><Button variant="secondary" size="sm">View all</Button></>}
//   />
//   <Kpis kpis={...} />        the strip on its own (in a Panel)
//
// Every KPI shares one row, two per row when the hero is narrow (560px); never an orphan
// tile. A KPI with `href` is a link and takes the hover fill. At most two actions, one accent.
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';
import { Chip } from './chip';
import { panelClasses } from './card';

export type Kpi = {
  label: ReactNode;
  value: ReactNode;
  /** One short line under the value. */
  meta?: ReactNode;
  /** A trend beside the meta: `good` draws it Mint, `bad` Crimson, neither the body colour. */
  trend?: { text: ReactNode; tone?: 'good' | 'bad' };
  /** Makes the tile a link. */
  href?: string;
};

const kpiClasses =
  'block rounded-(--r) pt-4 pr-[18px] pb-1 pl-0 text-inherit no-underline transition-[background] duration-(--dur-1) ease-(--ease)';

function KpiTile({ kpi }: { kpi: Kpi }) {
  const body = (
    <>
      <div className="text-[12px] font-medium text-t-body">{kpi.label}</div>
      <div className="mt-2.5 text-[clamp(22px,6vw,26px)] font-medium tracking-[-.02em] text-t1 tabular-nums">
        {kpi.value}
      </div>
      {kpi.meta || kpi.trend ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-t-meta">
          {kpi.meta ? <span>{kpi.meta}</span> : null}
          {kpi.trend ? (
            <span
              className={cn(
                'inline-flex items-center gap-[3px] font-medium text-t-body',
                kpi.trend.tone === 'good' && 'text-ind-mint-b',
                kpi.trend.tone === 'bad' && 'text-ind-crimson-b',
              )}
            >
              {kpi.trend.text}
            </span>
          ) : null}
        </div>
      ) : null}
    </>
  );
  return kpi.href ? (
    <a className={cn(kpiClasses, 'hover:bg-fill1')} href={kpi.href}>
      {body}
    </a>
  ) : (
    <div className={kpiClasses}>{body}</div>
  );
}

export function Kpis({ kpis, className, ...props }: HTMLAttributes<HTMLDivElement> & { kpis: Kpi[] }) {
  return (
    <div
      className={cn(
        'mt-[18px] grid auto-cols-[minmax(0,1fr)] grid-flow-col border-t border-solid border-bd-rule',
        '[@container(max-width:560px)]:grid-flow-row [@container(max-width:560px)]:grid-cols-2',
        className,
      )}
      {...props}
    >
      {kpis.map((k, i) => (
        <KpiTile key={i} kpi={k} />
      ))}
    </div>
  );
}

export type HeroProps = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  /** "Good morning, <First name>". */
  title: ReactNode;
  /** One line. */
  subtitle?: ReactNode;
  /** A short status, e.g. "3 open". */
  chip?: ReactNode;
  kpis?: Kpi[];
  /** At most two buttons, size sm: the main one accent, the other secondary. */
  actions?: ReactNode;
};

export function Hero({ title, subtitle, chip, kpis, actions, children, className, ...props }: HeroProps) {
  return (
    <section
      data-slot="panel"
      className={cn(panelClasses, 'px-[22px] pt-5 pb-[22px] @container', className)}
      {...props}
    >
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-[min(240px,100%)] flex-1">
          <h1 className="m-0 text-[clamp(19px,5.2vw,22px)] font-medium tracking-[-.02em] text-balance">{title}</h1>
          {subtitle ? <div className="mt-1 text-[13px] text-t-sub">{subtitle}</div> : null}
        </div>
        {chip ? <Chip>{chip}</Chip> : null}
      </div>
      {kpis?.length ? <Kpis kpis={kpis} /> : null}
      {children}
      {actions ? <div className="mt-3.5 flex flex-wrap items-center gap-2">{actions}</div> : null}
    </section>
  );
}
