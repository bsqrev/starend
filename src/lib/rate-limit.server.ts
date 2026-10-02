import "server-only";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { log } from "./log";
import { prisma } from "./prisma";
import { bucketKey, requestIp, retryAfterSeconds } from "./rate-limit";

export { requestIp };

type Rule = { name: string; who: string; limit: number; windowMs: number };

/**
 * Counts one request in a fixed window and says whether it is over the limit. The counter is a single
 * atomic upsert, so concurrent serverless instances agree. If the database is unavailable the request
 * is allowed: tracking must not break because the limiter did (the route's own query would fail too).
 */
export async function overLimit({ name, who, limit, windowMs }: Rule): Promise<{ over: false } | { over: true; retryAfter: number }> {
  const now = Date.now();
  try {
    const rows = await prisma.$queryRaw<Array<{ count: number }>>`
      INSERT INTO "rateLimit" (id, key, count, "lastRequest")
      VALUES (${randomUUID()}, ${bucketKey(name, who, windowMs, now)}, 1, ${BigInt(now)})
      ON CONFLICT (key) DO UPDATE SET count = "rateLimit".count + 1, "lastRequest" = ${BigInt(now)}
      RETURNING count`;
    return (rows[0]?.count ?? 0) > limit ? { over: true, retryAfter: retryAfterSeconds(windowMs, now) } : { over: false };
  } catch (error) {
    log.warn("rate_limit.unavailable", { name, error });
    return { over: false };
  }
}

/** A 429 to return from a route handler when `overLimit` says so. */
export function tooManyRequests(retryAfter: number) {
  return NextResponse.json({ ok: false }, { status: 429, headers: { "Retry-After": String(retryAfter) } });
}

/**
 * The tracking calls that follow a visit's start, counted per client address (never per visit id: the id is
 * chosen by the caller, so keying on it would let one caller create a counter row per request). A real page
 * sends about 30 a minute, so 600 leaves room for a busy office behind one address.
 */
export async function limitCalls(headers: { get(name: string): string | null }) {
  const result = await overLimit({ name: "track-calls", who: requestIp(headers), limit: 600, windowMs: 60_000 });
  return result.over ? tooManyRequests(result.retryAfter) : null;
}
