import type { PreviewEvent, PreviewVisit } from "@prisma/client";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDuration, type EngagementTotals } from "@/lib/engagement";
import { SECTION_KEYS, sectionLabel, type SectionKey } from "@/lib/sections";
import { formatDateTime } from "@/lib/utils";
import { parseSectionMs } from "@/lib/validation/track";

export type SectionStat = { key: SectionKey; reached: number; activeMs: number; stoppedHere: number; clicks: number };

type VisitWithEvents = PreviewVisit & { events: PreviewEvent[] };

const DEVICE_ICONS = { phone: Smartphone, tablet: Tablet, desktop: Monitor } as const;

const EVENT_TEXT: Record<string, string> = {
  section_view: "Reached",
  click: "Clicked",
  cta: "Clicked booking link",
  compare_drag: "Dragged the divider to",
  compare_view: "Switched the side-by-side to",
  site_interact: "Clicked into",
  faq_open: "Opened question",
};

function offset(from: Date, to: Date): string {
  const s = Math.max(0, Math.round((to.getTime() - from.getTime()) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function refererHost(referer: string | null): string | null {
  if (!referer) return null;
  try {
    return new URL(referer).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ev-muted">{label}</p>
      <p className="mt-1 text-[22px] font-medium tabular-nums tracking-[-0.02em]">{value}</p>
    </div>
  );
}

export function EngagementSummary({ totals, lastSeenAt }: { totals: EngagementTotals; lastSeenAt: Date | null }) {
  const avg = totals.visits ? totals.activeMs / totals.visits : 0;
  return (
    <div className="grid grid-cols-2 gap-5 rounded-[8px] border border-ev-panel bg-ev-surface px-4 py-5 sm:grid-cols-3 sm:gap-6 sm:px-5 lg:grid-cols-6">
      <Stat label="Visits" value={totals.visits} />
      <Stat label="Devices" value={totals.visitors} />
      <Stat label="Total time" value={formatDuration(totals.activeMs)} />
      <Stat label="Avg visit" value={formatDuration(avg)} />
      <Stat label="Deepest scroll" value={`${totals.maxScroll}%`} />
      <Stat label="Booking clicks" value={totals.ctaClicks} />
      <p className="col-span-full -mt-2 text-[12.5px] text-ev-muted">
        Last seen {formatDateTime(lastSeenAt)}. Time counts only while the tab is visible and they&rsquo;re scrolling, moving
        the mouse or inside a live site.
      </p>
    </div>
  );
}

export function SectionFunnel({ stats, visits }: { stats: SectionStat[]; visits: number }) {
  const maxMs = Math.max(1, ...stats.map((s) => s.activeMs));
  return (
    <Card>
      <CardHeader>
        <CardTitle>By section</CardTitle>
        <CardDescription>
          In page order. <b className="font-medium text-ev-body">Reached</b> is the share of visits that scrolled to it;{" "}
          <b className="font-medium text-ev-body">Left here</b> is where visits ended.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <thead>
            <tr className="border-b border-ev-panel text-[11px] font-medium uppercase tracking-[0.12em] text-ev-muted">
              <th className="px-5 py-2.5 font-medium">Section</th>
              <th className="px-5 py-2.5 font-medium">Reached</th>
              <th className="w-[30%] px-5 py-2.5 font-medium">Time spent</th>
              <th className="px-5 py-2.5 font-medium">Clicks</th>
              <th className="px-5 py-2.5 font-medium">Left here</th>
            </tr>
          </thead>
          <tbody>
            {stats.map((s) => {
              const reachedPct = visits ? Math.round((s.reached / visits) * 100) : 0;
              return (
                <tr key={s.key} className="border-b border-ev-panel last:border-0">
                  <td className="px-5 py-2.5 font-medium">{sectionLabel(s.key)}</td>
                  <td className="px-5 py-2.5 tabular-nums">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-ev-fill">
                        <span className="block h-full bg-ev-fg" style={{ width: `${reachedPct}%` }} />
                      </span>
                      {reachedPct}%
                    </span>
                  </td>
                  <td className="px-5 py-2.5 tabular-nums">
                    <span className="flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ev-fill">
                        <span className="block h-full bg-ev-body" style={{ width: `${(s.activeMs / maxMs) * 100}%` }} />
                      </span>
                      <span className="w-14 text-right">{formatDuration(s.activeMs)}</span>
                    </span>
                  </td>
                  <td className="px-5 py-2.5 tabular-nums">{s.clicks || "—"}</td>
                  <td className="px-5 py-2.5 tabular-nums">{s.stoppedHere || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

export function VisitLog({ visits, total }: { visits: VisitWithEvents[]; total: number }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          Visits <span className="text-ev-muted">· {total}</span>
        </CardTitle>
        <CardDescription>
          Newest first{total > visits.length ? `, latest ${visits.length} shown` : ""}. Open one to see its timeline.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {visits.length === 0 ? (
          <p className="px-5 py-4 text-[13px] text-ev-muted">No visits yet. Your own visits while signed in aren&rsquo;t tracked.</p>
        ) : (
          <ul>
            {visits.map((visit, i) => {
              const device = (visit.device in DEVICE_ICONS ? visit.device : "desktop") as keyof typeof DEVICE_ICONS;
              const Icon = DEVICE_ICONS[device];
              const legacy = visit.visitorId.startsWith("legacy-");
              const sectionMs = parseSectionMs(visit.sectionMs);
              const sectionMax = Math.max(1, ...Object.values(sectionMs).map((v) => v ?? 0));
              const returning = visits.slice(i + 1).some((v) => v.visitorId === visit.visitorId);
              const host = refererHost(visit.referer);
              return (
                <li key={visit.id} className="border-t border-ev-panel first:border-0">
                  <details className="group">
                    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-5 gap-y-1 px-5 py-3 text-[13px] hover:bg-ev-hover [&::-webkit-details-marker]:hidden">
                      <span className="font-medium sm:w-40">{formatDateTime(visit.startedAt)}</span>
                      <span className="flex items-center gap-1.5 capitalize text-ev-body sm:w-24">
                        <Icon className="h-3.5 w-3.5" aria-hidden /> {device}
                      </span>
                      {legacy ? (
                        <span className="text-ev-muted">Opened (before detailed tracking)</span>
                      ) : (
                        <>
                          <span className="tabular-nums sm:w-20">{formatDuration(visit.activeMs)}</span>
                          <span className="tabular-nums text-ev-body sm:w-24">{visit.maxScroll}% scrolled</span>
                          <span className="text-ev-body">
                            Left at <b className="font-medium text-ev-fg">{visit.lastSection ? sectionLabel(visit.lastSection) : "—"}</b>
                          </span>
                          {returning && <span className="rounded-[3px] bg-ev-fill px-1.5 py-0.5 text-[11.5px] text-ev-muted">Returning</span>}
                          {host && <span className="text-ev-muted">from {host}</span>}
                          <span className="ml-auto text-ev-muted group-open:hidden">{visit.events.length} events ›</span>
                        </>
                      )}
                    </summary>
                    {!legacy && (
                      <div className="grid gap-6 border-t border-ev-panel bg-ev-subtle px-5 py-4 md:grid-cols-[260px_1fr]">
                        <div>
                          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ev-muted">Time per section</p>
                          <ul className="mt-2 space-y-1.5 text-[12.5px]">
                            {SECTION_KEYS.filter((key) => (sectionMs[key] ?? 0) > 0).map((key) => (
                              <li key={key} className="grid grid-cols-[96px_1fr_48px] items-center gap-2">
                                <span className="truncate">{sectionLabel(key)}</span>
                                <span className="h-1.5 overflow-hidden rounded-full bg-ev-fill">
                                  <span className="block h-full bg-ev-body" style={{ width: `${((sectionMs[key] ?? 0) / sectionMax) * 100}%` }} />
                                </span>
                                <span className="text-right tabular-nums text-ev-muted">{formatDuration(sectionMs[key] ?? 0)}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ev-muted">Timeline</p>
                          {visit.events.length === 0 ? (
                            <p className="mt-2 text-[12.5px] text-ev-muted">No events recorded.</p>
                          ) : (
                            <ol className="mt-2 max-h-80 space-y-1 overflow-y-auto pr-2 text-[12.5px]">
                              {visit.events.map((event) => (
                                <li key={event.id} className="grid grid-cols-[44px_1fr] gap-2">
                                  <span className="tabular-nums text-ev-muted">{offset(visit.startedAt, event.at)}</span>
                                  <span className={event.type === "cta" ? "font-medium text-ev-fg" : "text-ev-body"}>
                                    {EVENT_TEXT[event.type] ?? event.type}{" "}
                                    {event.type === "section_view" ? (
                                      <b className="font-medium text-ev-fg">{sectionLabel(event.section ?? "")}</b>
                                    ) : (
                                      event.label && <b className="font-medium text-ev-fg">{event.label}</b>
                                    )}
                                    {event.type !== "section_view" && event.section && (
                                      <span className="text-ev-muted"> · {sectionLabel(event.section)}</span>
                                    )}
                                  </span>
                                </li>
                              ))}
                            </ol>
                          )}
                        </div>
                      </div>
                    )}
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
