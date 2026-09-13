import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isValidSlug } from "@/lib/slug";

export const dynamic = "force-dynamic";

/** Records one open of a published preview. Admins viewing the page are not counted. */
export async function POST(req: Request) {
  let slug: unknown;
  try {
    ({ slug } = await req.json());
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (typeof slug !== "string" || !isValidSlug(slug)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const session = await auth.api.getSession({ headers: req.headers });
  if (session) return NextResponse.json({ ok: true, counted: false });

  const preview = await prisma.preview.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!preview) return NextResponse.json({ ok: false }, { status: 404 });

  await prisma.previewView.create({
    data: {
      previewId: preview.id,
      referer: req.headers.get("referer")?.slice(0, 500) ?? null,
      userAgent: req.headers.get("user-agent")?.slice(0, 500) ?? null,
    },
  });

  return NextResponse.json({ ok: true, counted: true });
}
