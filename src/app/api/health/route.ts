import { NextResponse } from "next/server";
import { log } from "@/lib/log";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/** For uptime monitors and deploy checks: 200 when the app can reach its database, 503 otherwise. No details leak. */
export async function GET() {
  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) => setTimeout(() => reject(new Error("database timeout")), 5_000)),
    ]);
    return NextResponse.json({ ok: true, db: true }, { headers: NO_STORE });
  } catch (error) {
    log.error("health.database_failed", { error });
    return NextResponse.json({ ok: false, db: false }, { status: 503, headers: NO_STORE });
  }
}
