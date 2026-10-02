import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX_BATCH_EVENTS, MAX_EVENTS_PER_VIEW, MAX_EVENT_AGE_MS, VIEW_TTL_MS, eventInputSchema } from "@/lib/analytics";
import { limitCalls } from "@/lib/rate-limit.server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const batchSchema = z.object({
  viewId: z.string().min(10).max(40),
  events: z.array(z.unknown()).max(MAX_BATCH_EVENTS),
});

/**
 * Several interactions from one visit, sent together. Each event says how long ago it happened (`ago`, ms) so the
 * timeline keeps its real order even though it is delivered a few seconds later. Events that fail validation are
 * dropped one by one; they never sink the rest of the batch. Sent with sendBeacon, so the body is text/plain.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = JSON.parse(await req.text());
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const batch = batchSchema.safeParse(body);
  if (!batch.success) return NextResponse.json({ ok: false }, { status: 400 });
  const { viewId } = batch.data;
  const limited = await limitCalls(req.headers);
  if (limited) return limited;

  const view = await prisma.previewView.findUnique({
    where: { id: viewId },
    select: { id: true, previewId: true, openedAt: true, preview: { select: { status: true } } },
  });
  if (!view || view.preview.status !== "PUBLISHED" || Date.now() - view.openedAt.getTime() > VIEW_TTL_MS) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }

  const now = Date.now();
  const rows = batch.data.events.flatMap((raw) => {
    if (!raw || typeof raw !== "object") return [];
    const { ago, ...rest } = raw as Record<string, unknown>;
    const parsed = eventInputSchema.safeParse({ ...rest, viewId });
    if (!parsed.success) return [];
    const event = parsed.data;
    const age = typeof ago === "number" && Number.isFinite(ago) ? Math.min(Math.max(ago, 0), MAX_EVENT_AGE_MS) : 0;
    return [
      {
        previewId: view.previewId,
        viewId: view.id,
        type: event.type,
        side: "side" in event ? event.side : null,
        data: event.data,
        createdAt: new Date(Math.max(now - age, view.openedAt.getTime())),
      },
    ];
  });
  if (rows.length === 0) return NextResponse.json({ ok: true, stored: 0 });

  const room = MAX_EVENTS_PER_VIEW - (await prisma.previewEvent.count({ where: { viewId: view.id } }));
  if (room <= 0) return NextResponse.json({ ok: true, stored: 0 });
  const toStore = rows.slice(0, room);

  await prisma.$transaction([
    prisma.previewEvent.createMany({ data: toStore }),
    prisma.previewView.update({ where: { id: view.id }, data: { lastSeenAt: new Date() } }),
  ]);

  return NextResponse.json({ ok: true, stored: toStore.length });
}
