import { NextResponse } from "next/server";

/**
 * Records that a preview was opened. Swap the console call for a Supabase
 * insert once you have a table; the shape below is what you want to store.
 */
export async function POST(req: Request) {
  let slug = "unknown";
  try {
    ({ slug } = await req.json());
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const event = {
    slug,
    openedAt: new Date().toISOString(),
    referer: req.headers.get("referer") ?? null,
    userAgent: req.headers.get("user-agent") ?? null,
  };

  console.log("[preview opened]", event);

  return NextResponse.json({ ok: true });
}
