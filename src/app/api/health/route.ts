import { NextResponse } from "next/server";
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
    console.error("[health] database check failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, db: false }, { status: 503, headers: NO_STORE });
  }
}
