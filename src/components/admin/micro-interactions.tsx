import Link from "next/link";
import { DataTable } from "@/components/admin/data-table";
import { Status } from "@/components/evacor-ui/status";
import { SuiteKpis, SuitePanel } from "@/components/suite-chrome/suite-page";
import {
  describeEvent,
  formatDuration,
  formatOffset,
  itemGroupLabel,
  type Engagement,
  type SellingAngle,
} from "@/lib/analytics";
import { formatDateTime } from "@/lib/utils";

const NOTHING_YET = <p className="m-0 text-[13px] text-t-meta">Nothing yet.</p>;

/** Where their attention went, in the pitch's own terms, and the angle that follows from it. */
export function SellingAnglePanel({ angle }: { angle: SellingAngle }) {
  const max = Math.max(1, ...angle.topics.map((t) => t.ms));
  return (
    <SuitePanel
      title="How to sell them"
      meta="From the time they spent in each part of the page, and what they read, hovered and copied there."
    >
      {angle.lead ? (
        <div className="mb-6 max-w-[70ch]">
          <p className="m-0 text-[15px] font-medium text-t1">Lead with: {angle.lead.label}</p>
          <p className="m-0 mt-1.5 text-[14px] leading-relaxed text-t-body">{angle.lead.advice}</p>
          <ul className="m-0 mt-3 flex list-none flex-col gap-1 p-0 text-[13px] text-t-meta">
            {angle.lead.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="m-0 mb-6 text-[13px] text-t-meta">Not enough time on the page yet to say where their interest lies.</p>
      )}
      <ul className="m-0 flex list-none flex-col gap-3 p-0 text-[13px]">
        {angle.topics.map((topic) => (
          <li key={topic.key} className="flex items-center gap-3">
            <span className="w-44 shrink-0 text-t-body">{topic.label}</span>
            <span className="h-1.5 flex-1 overflow-hidden rounded bg-fill2">
              <span className="block h-full bg-t-body" style={{ width: `${(topic.ms / max) * 100}%` }} />
            </span>
            <span className="w-16 text-right tabular-nums text-t-body">{formatDuration(topic.ms)}</span>
          </li>
        ))}
      </ul>
    </SuitePanel>
  );
}

/** The cards, rows and steps they read or hovered, the questions they opened and the text they copied. */
export function CaredAboutPanel({ engagement }: { engagement: Engagement }) {
  const items = engagement.items.slice(0, 12);
  const questions = engagement.questions.slice(0, 8);
  const copied = engagement.copied.slice(0, 8);
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <SuitePanel title="What they read" meta="Time on each card, row or step: on screen, or under the mouse." flush={items.length > 0}>
        {items.length === 0 ? (
          NOTHING_YET
        ) : (
          <DataTable minWidth={420}>
            <thead>
              <tr>
                <th>Item</th>
                <th>Part</th>
                <th className="num">Time</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={`${item.group}|${item.label}`}>
                  <td className="max-w-[260px] truncate font-medium text-t1" title={item.label}>
                    {item.label}
                  </td>
                  <td className="text-t-body">{itemGroupLabel(item.group)}</td>
                  <td className="num">{formatDuration(item.ms)}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </SuitePanel>

      <div className="flex min-w-0 flex-col gap-4">
        <SuitePanel title="Questions they opened" meta="Where the doubts are.">
          {questions.length === 0 ? (
            NOTHING_YET
          ) : (
            <ol className="m-0 flex list-none flex-col gap-2.5 p-0 text-[13px]">
              {questions.map((q) => (
                <li key={q.question} className="flex items-start justify-between gap-3">
                  <span className="min-w-0 font-medium text-t1">{q.question}</span>
                  <span className="shrink-0 text-t-body tabular-nums">
                    {q.opens > 1 ? `${q.opens} opens` : "1 open"}
                    {q.ms > 0 ? `, ${formatDuration(q.ms)}` : ""}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </SuitePanel>

        <SuitePanel title="What they copied or selected" meta="The lines they wanted to keep or share.">
          {copied.length === 0 ? (
            NOTHING_YET
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[13px]">
              {copied.map((c) => (
                <li key={`${c.where}|${c.text}`} className="flex items-start justify-between gap-3">
                  <span className="min-w-0 text-t-body">
                    &ldquo;{c.text}&rdquo;
                    {c.where === "rebuild" && <span className="text-t-meta"> (on our rebuild)</span>}
                  </span>
                  <span className="shrink-0 text-t-body tabular-nums">
                    {c.copies > 0 ? `Copied${c.copies > 1 ? ` ${c.copies}x` : ""}` : "Selected"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SuitePanel>
      </div>
    </div>
  );
}

/** How they behaved: counts of the small things, across every visit. */
export function BehaviourPanel({ engagement, visitCount }: { engagement: Engagement; visitCount: number }) {
  const { counts, compare, fullPreview } = engagement;
  const sideTotal = compare.beforeMs + compare.afterMs;
  const tools = counts.shortcuts.find + counts.shortcuts.save + counts.shortcuts.bookmark + counts.shortcuts.print;
  const away = counts.tabAways;
  return (
    <SuitePanel
      title="How they behaved"
      meta={`Across ${visitCount} visit${visitCount === 1 ? "" : "s"}.`}
    >
      <div className="-mt-[18px]">
        <SuiteKpis
          kpis={[
            {
              label: "Time on their site vs ours",
              value: sideTotal > 0 ? `${formatDuration(compare.beforeMs)} / ${formatDuration(compare.afterMs)}` : "-",
              meta: "Mouse resting on each in the side-by-side",
            },
            {
              label: "Time in the full preview",
              value: formatDuration(fullPreview.ms),
              meta: fullPreview.closes > 0 ? `${fullPreview.closes} time${fullPreview.closes === 1 ? "" : "s"} opened and closed` : undefined,
            },
            { label: "Clicked into the calendar", value: String(counts.bookingStarts) },
            {
              label: "Left the tab and came back",
              value: String(away),
              meta: away > 0 ? `${formatDuration(counts.tabAwayMs)} away in all` : undefined,
            },
            { label: "Scrolled back up to re-read", value: String(counts.scrollBacks) },
          ]}
        />
      </div>
      <SuiteKpis
        kpis={[
            { label: "Came back to a section", value: String(counts.revisits) },
            { label: "Paused for 30s or more", value: String(counts.idles) },
            { label: "Moved toward the tabs to leave", value: String(counts.exitIntents) },
            {
              label: "Searched, saved, bookmarked or printed",
              value: String(tools),
              meta:
                tools > 0
                  ? [
                      counts.shortcuts.find && `${counts.shortcuts.find} find`,
                      counts.shortcuts.save && `${counts.shortcuts.save} save`,
                      counts.shortcuts.bookmark && `${counts.shortcuts.bookmark} bookmark`,
                      counts.shortcuts.print && `${counts.shortcuts.print} print`,
                    ]
                      .filter(Boolean)
                      .join(", ")
                  : undefined,
            },
            { label: "Repeated clicks on one spot", value: String(counts.rageClicks), meta: "Expected something to happen" },
          ]}
        />

      {engagement.links.length > 0 && (
        <div className="mt-6">
          <p className="m-0 mb-3 text-[13px] font-medium text-t1">Links and buttons clicked on the page</p>
          <ol className="m-0 flex list-none flex-col gap-2 p-0 text-[13px]">
            {engagement.links.slice(0, 8).map((link) => (
              <li key={`${link.label}|${link.href ?? ""}`} className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block truncate text-t-body" title={link.label}>
                    {link.label}
                  </span>
                  {link.href && (
                    <span className="block truncate font-mono text-[12px] text-t-meta" title={link.href}>
                      {link.href}
                    </span>
                  )}
                </span>
                <span className="shrink-0 font-medium text-t-body tabular-nums">{link.clicks}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </SuitePanel>
  );
}

/** What they did on our rebuild beyond clicking: pages, how far down, what they hovered, forms. */
export function RebuildActivityPanel({ engagement, snippetInstalled }: { engagement: Engagement; snippetInstalled: boolean | null }) {
  const { pages, hovers, forms } = engagement.rebuild;
  const empty = pages.length === 0 && hovers.length === 0 && forms.length === 0;
  return (
    <SuitePanel
      title="On our rebuild"
      meta="Reported by the tracking snippet inside the rebuild. Their own site can't be seen into."
    >
      {empty ? (
        <p className="m-0 text-[13px] text-t-meta">
          {snippetInstalled === false
            ? "Nothing yet: the tracking snippet isn't on the rebuild (see Click tracking). Re-add it to pick up scrolling, pages, hovering and forms."
            : "Nothing yet. Scrolling, pages, hovering, form fields and copying on the rebuild show up here once the snippet reports them; a rebuild added before this update needs no change."}
        </p>
      ) : (
        <div className="grid gap-8 md:grid-cols-3">
          <div className="min-w-0">
            <p className="m-0 mb-3 text-[13px] font-medium text-t1">Pages they opened</p>
            {pages.length === 0 ? (
              NOTHING_YET
            ) : (
              <ol className="m-0 flex list-none flex-col gap-2 p-0 text-[13px]">
                {pages.slice(0, 8).map((page) => (
                  <li key={page.path} className="flex items-start justify-between gap-3">
                    <span className="min-w-0 truncate font-mono text-[12px] text-t-body" title={page.path}>
                      {page.path}
                    </span>
                    <span className="shrink-0 text-t-body tabular-nums">
                      {page.opens > 0 ? `${page.opens} open${page.opens === 1 ? "" : "s"}` : ""}
                      {page.maxScrollPct > 0 ? `${page.opens > 0 ? ", " : ""}down to ${page.maxScrollPct}%` : ""}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <div className="min-w-0">
            <p className="m-0 mb-3 text-[13px] font-medium text-t1">Hovered, didn&rsquo;t click</p>
            {hovers.length === 0 ? (
              NOTHING_YET
            ) : (
              <ol className="m-0 flex list-none flex-col gap-2 p-0 text-[13px]">
                {hovers.slice(0, 8).map((hover) => (
                  <li key={`${hover.label}|${hover.href ?? ""}`} className="flex items-start justify-between gap-3">
                    <span className="min-w-0 truncate text-t-body" title={hover.label}>
                      {hover.label}
                    </span>
                    <span className="shrink-0 text-t-body tabular-nums">{formatDuration(hover.ms)}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <div className="min-w-0">
            <p className="m-0 mb-3 text-[13px] font-medium text-t1">Forms</p>
            {forms.length === 0 ? (
              NOTHING_YET
            ) : (
              <ol className="m-0 flex list-none flex-col gap-2 p-0 text-[13px]">
                {forms.slice(0, 8).map((form) => (
                  <li key={form.name} className="flex items-start justify-between gap-3">
                    <span className="min-w-0 truncate text-t-body" title={form.name}>
                      {form.name}
                    </span>
                    <span className="shrink-0 text-t-body tabular-nums">
                      {form.submits > 0 ? <Status tone="mint">Submitted</Status> : `Started ${form.focuses}x`}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </SuitePanel>
  );
}

type TimelineEvent = { type: string; side: string | null; data: unknown; createdAt: Date };

/** One visit, step by step: every recorded interaction in order, with the time since they opened the page. */
export function VisitTimelinePanel({
  visits,
  selectedId,
  openedAt,
  events,
  basePath,
}: {
  visits: { id: string; openedAt: Date }[];
  selectedId: string | null;
  openedAt: Date | null;
  events: TimelineEvent[];
  basePath: string;
}) {
  if (!selectedId || !openedAt) return null;
  return (
    <SuitePanel
      id="timeline"
      title="One visit, step by step"
      meta={`${formatDateTime(openedAt)}. ${events.length} recorded interaction${events.length === 1 ? "" : "s"}.`}
      className="scroll-mt-20"
      action={
        visits.length > 1 ? (
          <span className="flex flex-wrap gap-x-3 gap-y-1">
            {visits.slice(0, 6).map((visit, i) => (
              <Link
                key={visit.id}
                href={`${basePath}?visit=${visit.id}&tab=analytics#timeline`}
                className={visit.id === selectedId ? "text-t1 underline underline-offset-4" : "text-t-meta hover:text-t1"}
              >
                {i === 0 ? "Latest" : formatDateTime(visit.openedAt)}
              </Link>
            ))}
          </span>
        ) : undefined
      }
    >
      {events.length === 0 ? (
        <p className="m-0 text-[13px] text-t-meta">No interactions recorded for this visit.</p>
      ) : (
        <ol className="m-0 flex max-h-[520px] list-none flex-col gap-1.5 overflow-y-auto p-0 text-[13px]">
          {events.map((event, i) => (
            <li key={`${i}-${event.createdAt.getTime()}`} className="flex gap-4">
              <span className="w-14 shrink-0 font-mono text-[12px] tabular-nums text-t-meta">
                {formatOffset(event.createdAt.getTime() - openedAt.getTime())}
              </span>
              <span className="min-w-0 text-t-body">{describeEvent(event)}</span>
            </li>
          ))}
        </ol>
      )}
    </SuitePanel>
  );
}
