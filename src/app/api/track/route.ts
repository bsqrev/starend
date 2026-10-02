import { after, NextResponse } from "next/server";
import { deviceFromUserAgent, startInputSchema } from "@/lib/analytics";
import { auth } from "@/lib/auth";
import { lookupNetwork } from "@/lib/ip-network.server";
import { prisma } from "@/lib/prisma";
import { overLimit, requestIp, tooManyRequests } from "@/lib/rate-limit.server";
import { isValidSlug } from "@/lib/slug";
import { visitorGeo } from "@/lib/visitor-geo";

export const dynamic = "force-dynamic";

/**
 * Starts a visit to a published preview and returns its id, which the page uses
 * for events and time-on-page pings. Records where the visit came from (IP, country,
 * region, city, and the network when IPINFO_TOKEN is set). Signed-in admins aren't counted.
 */
export async function POST(req: Request) {
  // Every call here can write a row, so cap it per client address before doing anything else.
  const limit = await overLimit({ name: "track-start", who: requestIp(req.headers), limit: 60, windowMs: 10 * 60_000 });
  if (limit.over) return tooManyRequests(limit.retryAfter);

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
  const geo = visitorGeo(req.headers);
  const view = await prisma.previewView.create({
    data: {
      previewId: preview.id,
      referer: req.headers.get("referer")?.slice(0, 500) ?? null,
      userAgent,
      device: deviceFromUserAgent(userAgent),
      visitorId: visitorId ?? null,
      ...geo,
    },
    select: { id: true },
  });

  // The network name needs a call to a third party, so it's filled in after the response.
  if (geo.ipAddress) {
    const { ipAddress } = geo;
    after(async () => {
      const network = await lookupNetwork(ipAddress);
      if (network) await prisma.previewView.update({ where: { id: view.id }, data: { network } });
    });
  }

  return NextResponse.json({ ok: true, counted: true, viewId: view.id });
}
