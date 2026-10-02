import { NextResponse } from "next/server";
import { MAX_EVENTS_PER_VIEW, VIEW_TTL_MS, eventInputSchema } from "@/lib/analytics";
import { limitCalls } from "@/lib/rate-limit.server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** One interaction during a visit. Sent with sendBeacon, so the body arrives as text/plain. */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = JSON.parse(await req.text());
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const parsed = eventInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const event = parsed.data;
  const limited = await limitCalls(req.headers);
  if (limited) return limited;

  const view = await prisma.previewView.findUnique({
    where: { id: event.viewId },
    select: { id: true, previewId: true, openedAt: true, preview: { select: { status: true } } },
  });
  if (!view || view.preview.status !== "PUBLISHED" || Date.now() - view.openedAt.getTime() > VIEW_TTL_MS) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }

  if ((await prisma.previewEvent.count({ where: { viewId: view.id } })) >= MAX_EVENTS_PER_VIEW) {
    return NextResponse.json({ ok: true, stored: false });
  }

  await prisma.$transaction([
    prisma.previewEvent.create({
      data: {
        previewId: view.previewId,
        viewId: view.id,
        type: event.type,
        side: "side" in event ? event.side : null,
        data: event.data,
      },
    }),
    prisma.previewView.update({ where: { id: view.id }, data: { lastSeenAt: new Date() } }),
  ]);

  return NextResponse.json({ ok: true, stored: true });
}
