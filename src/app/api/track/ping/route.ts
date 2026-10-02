import { NextResponse } from "next/server";
import { VIEW_TTL_MS, mergeSectionMs, parseSectionMs, pingInputSchema } from "@/lib/analytics";
import { limitCalls } from "@/lib/rate-limit.server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Time on page, scroll depth and time per section for a visit. Values only ever grow. */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = JSON.parse(await req.text());
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const parsed = pingInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const { viewId, activeMs, maxScrollPct, section, sectionMs } = parsed.data;
  const limited = await limitCalls(req.headers);
  if (limited) return limited;

  const view = await prisma.previewView.findUnique({
    where: { id: viewId },
    select: { openedAt: true, activeMs: true, maxScrollPct: true, sectionMs: true },
  });
  const age = view ? Date.now() - view.openedAt.getTime() : Infinity;
  if (!view || age > VIEW_TTL_MS) return NextResponse.json({ ok: false }, { status: 404 });

  // A visit can't have been visible for longer than it has existed (plus a minute of clock slack).
  const cap = age + 60_000;
  await prisma.previewView.update({
    where: { id: viewId },
    data: {
      activeMs: Math.max(view.activeMs, Math.min(activeMs, cap)),
      maxScrollPct: Math.max(view.maxScrollPct, maxScrollPct),
      lastSeenAt: new Date(),
      ...(sectionMs ? { sectionMs: mergeSectionMs(parseSectionMs(view.sectionMs), sectionMs, cap) } : {}),
      ...(section ? { lastSection: section } : {}),
    },
  });

  return NextResponse.json({ ok: true });
}
