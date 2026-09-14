import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { deviceFromUserAgent } from "@/lib/engagement";
import { prisma } from "@/lib/prisma";
import { isValidSlug } from "@/lib/slug";
import {
  mergeSectionMs,
  parseSectionMs,
  trackPayloadSchema,
  type BeatPayload,
  type StartPayload,
} from "@/lib/validation/track";

export const dynamic = "force-dynamic";

/** Allowance for the page's clock and the request's travel time. */
const CLOCK_SLACK_MS = 60_000;

/**
 * Engagement tracking for published previews.
 *   start → creates a PreviewVisit and returns its id. Signed-in admins aren't counted.
 *   beat  → cumulative totals for that visit plus new events. Sent every few seconds and
 *           on page hide (via sendBeacon, so the body may arrive as text/plain).
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = JSON.parse(await req.text());
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const parsed = trackPayloadSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });

  return parsed.data.kind === "start" ? start(req, parsed.data) : beat(parsed.data);
}

async function start(req: Request, payload: StartPayload) {
  if (!isValidSlug(payload.slug)) return NextResponse.json({ ok: false }, { status: 400 });

  const session = await auth.api.getSession({ headers: req.headers });
  if (session) return NextResponse.json({ ok: true, counted: false });

  const preview = await prisma.preview.findFirst({
    where: { slug: payload.slug, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!preview) return NextResponse.json({ ok: false }, { status: 404 });

  const userAgent = req.headers.get("user-agent")?.slice(0, 500) ?? null;
  const visit = await prisma.previewVisit.create({
    data: {
      previewId: preview.id,
      visitorId: payload.visitorId,
      device: deviceFromUserAgent(userAgent),
      // document.referrer: where the link was opened from, not this page.
      referer: payload.referrer?.slice(0, 500) || null,
      userAgent,
    },
    select: { id: true },
  });
  return NextResponse.json({ ok: true, counted: true, visitId: visit.id });
}

async function beat(payload: BeatPayload) {
  const visit = await prisma.previewVisit.findUnique({
    where: { id: payload.visitId },
    select: { id: true, previewId: true, startedAt: true, sectionMs: true, preview: { select: { status: true } } },
  });
  if (!visit || visit.preview.status !== "PUBLISHED") return NextResponse.json({ ok: false }, { status: 404 });

  const now = Date.now();
  const startedAt = visit.startedAt.getTime();
  // Active time can't exceed the time since the visit started.
  const cap = now - startedAt + CLOCK_SLACK_MS;
  const activeMs = Math.min(payload.activeMs, cap);

  await prisma.$transaction([
    // Guarded on activeMs so a beat that arrives late (after a newer one) can't lower the totals.
    prisma.previewVisit.updateMany({
      where: { id: visit.id, activeMs: { lte: activeMs } },
      data: {
        lastSeenAt: new Date(now),
        activeMs,
        maxScroll: payload.maxScroll,
        sectionMs: mergeSectionMs(parseSectionMs(visit.sectionMs), payload.sectionMs, cap),
        ...(payload.section ? { lastSection: payload.section } : {}),
      },
    }),
    prisma.previewEvent.createMany({
      data: payload.events.map((event) => ({
        visitId: visit.id,
        previewId: visit.previewId,
        type: event.type,
        section: event.section,
        label: event.label,
        at: new Date(Math.min(Math.max(event.at, startedAt), now)),
      })),
    }),
  ]);

  return NextResponse.json({ ok: true });
}
