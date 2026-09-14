import { NextResponse } from "next/server";
import { deviceFromUserAgent, startInputSchema } from "@/lib/analytics";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isValidSlug } from "@/lib/slug";

export const dynamic = "force-dynamic";

/**
 * Starts a visit to a published preview and returns its id, which the page uses
 * for events and time-on-page pings. Signed-in admins aren't counted.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const parsed = startInputSchema.safeParse(body);
  if (!parsed.success || !isValidSlug(parsed.data.slug)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const { slug, visitorId } = parsed.data;

  const session = await auth.api.getSession({ headers: req.headers });
  if (session) return NextResponse.json({ ok: true, counted: false });

  const preview = await prisma.preview.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!preview) return NextResponse.json({ ok: false }, { status: 404 });

  const userAgent = req.headers.get("user-agent")?.slice(0, 500) ?? null;
  const view = await prisma.previewView.create({
    data: {
      previewId: preview.id,
      referer: req.headers.get("referer")?.slice(0, 500) ?? null,
      userAgent,
      device: deviceFromUserAgent(userAgent),
      visitorId: visitorId ?? null,
    },
    select: { id: true },
  });

  return NextResponse.json({ ok: true, counted: true, viewId: view.id });
}
