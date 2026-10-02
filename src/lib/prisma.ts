import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { log } from "./log";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  // On Vercel, DATABASE_URL must be Supabase's transaction pooler (port 6543):
  // session mode holds a pooler slot per function instance and runs out under
  // load. A pool of 2 per instance leaves headroom without eating the cap.
  // (Same reasoning as chat.bsq.ltd's src/lib/prisma.ts.)
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.DATABASE_POOL_MAX ?? 2),
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 8_000,
  });

  pool.on("error", (err) => {
    log.error("prisma.pool_error", { error: err });
  });

  return new PrismaClient({
    adapter: new PrismaPg(pool),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

// One client per process; globalThis survives HMR in dev.
export const prisma = globalForPrisma.prisma ?? createPrismaClient();
if (!globalForPrisma.prisma) globalForPrisma.prisma = prisma;
