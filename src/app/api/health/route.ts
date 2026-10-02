import { NextResponse } from "next/server";
import { cached } from "@/lib/cached";
import { log } from "@/lib/log";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

// Public and unauthenticated, so it must not be a way to hammer the database: the answer is shared for 5 seconds
// per instance, and a slow database is cut off after 5 seconds with its timer cleared.
const checkDatabase = cached(
  async () => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        prisma.$queryRaw`SELECT 1`,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("database timeout")), 5_000);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  },
  { ttlMs: 5_000 },
);

/** For uptime monitors and deploy checks: 200 when the app can reach its database, 503 otherwise. No details leak. */
export async function GET() {
  try {
    await checkDatabase();
    return NextResponse.json({ ok: true, db: true }, { headers: NO_STORE });
  } catch (error) {
    log.error("health.database_failed", { error });
    return NextResponse.json({ ok: false, db: false }, { status: 503, headers: NO_STORE });
  }
}
