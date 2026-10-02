import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { log } from "@/lib/log";
import { runRetention } from "@/lib/retention.server";

export const dynamic = "force-dynamic";
/** Retention works in time-boxed batches (45 s); this is the platform limit it must fit inside. */
export const maxDuration = 60;

function authorised(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false; // fail closed: with no secret configured nobody can run it
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Daily retention job. Vercel Cron calls this with `Authorization: Bearer $CRON_SECRET` (see vercel.json). */
export async function GET(req: Request) {
  if (!authorised(req)) {
    // Silence here would hide a missing or mistyped secret, and retention would quietly never run.
    log.warn("retention.unauthorised", { secretConfigured: Boolean(process.env.CRON_SECRET) });
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  try {
    return NextResponse.json({ ok: true, ...(await runRetention()) });
  } catch (error) {
    log.error("retention.failed", { error });
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
