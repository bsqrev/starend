import { NextResponse } from "next/server";
import { VIEW_TTL_MS, pingInputSchema } from "@/lib/analytics";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Time on page and scroll depth for a visit. Values only ever grow. */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = JSON.parse(await req.text());
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const parsed = pingInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const { viewId, activeMs, maxScrollPct } = parsed.data;

  const view = await prisma.previewView.findUnique({
    where: { id: viewId },
    select: { openedAt: true, activeMs: true, maxScrollPct: true },
  });
  const age = view ? Date.now() - view.openedAt.getTime() : Infinity;
  if (!view || age > VIEW_TTL_MS) return NextResponse.json({ ok: false }, { status: 404 });

  await prisma.previewView.update({
    where: { id: viewId },
    data: {
      // A visit can't have been visible for longer than it has existed (plus a minute of clock slack).
      activeMs: Math.max(view.activeMs, Math.min(activeMs, age + 60_000)),
      maxScrollPct: Math.max(view.maxScrollPct, maxScrollPct),
      lastSeenAt: new Date(),
    },
  });

  return NextResponse.json({ ok: true });
}
