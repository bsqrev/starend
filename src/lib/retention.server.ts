import "server-only";
import { log } from "./log";
import { prisma } from "./prisma";
import { cutoffs, drain, retentionConfig } from "./retention";

/** Rows per statement. Small enough to finish well inside the database query timeout. */
const BATCH = Math.max(1, Number(process.env.RETENTION_BATCH) || 2000);
/** The cron route's maxDuration is 60 seconds; leave room to answer. */
const BUDGET_MS = 45_000;

/** Applies the retention policy. Safe to run any number of times; each step only touches what is past its cutoff. */
export async function runRetention(now = new Date()) {
  const config = retentionConfig(process.env);
  const cut = cutoffs(config, now);
  const started = Date.now();
  const left = () => Math.max(1_000, BUDGET_MS - (Date.now() - started));

  // Deleting first means the anonymise step never wastes work on rows that are about to go.
  const visitsDeleted = await drain(
    async () => {
      const rows = await prisma.previewView.findMany({ where: { openedAt: { lt: cut.deleteBefore } }, select: { id: true }, take: BATCH });
      if (rows.length === 0) return 0;
      return (await prisma.previewView.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } })).count;
    },
    { budgetMs: left() },
  );
  const visitsAnonymised = await drain(
    async () => {
      const rows = await prisma.previewView.findMany({
        where: {
          openedAt: { lt: cut.anonymiseBefore },
          OR: [
            { ipAddress: { not: null } },
            { city: { not: null } },
            { region: { not: null } },
            { network: { not: null } },
            { visitorId: { not: null } },
            { userAgent: { not: null } },
            { referer: { not: null } },
          ],
        },
        select: { id: true },
        take: BATCH,
      });
      if (rows.length === 0) return 0;
      return (
        await prisma.previewView.updateMany({
          where: { id: { in: rows.map((r) => r.id) } },
          data: { ipAddress: null, city: null, region: null, network: null, visitorId: null, userAgent: null, referer: null },
        })
      ).count;
    },
    { budgetMs: left() },
  );
  const auditDeleted = await drain(
    async () => {
      const rows = await prisma.auditLog.findMany({ where: { createdAt: { lt: cut.auditBefore } }, select: { id: true }, take: BATCH });
      if (rows.length === 0) return 0;
      return (await prisma.auditLog.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } })).count;
    },
    { budgetMs: left() },
  );
  const rateLimitDeleted = await drain(
    async () => {
      const rows = await prisma.rateLimit.findMany({ where: { lastRequest: { lt: BigInt(cut.rateLimitBefore) } }, select: { id: true }, take: BATCH });
      if (rows.length === 0) return 0;
      return (await prisma.rateLimit.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } })).count;
    },
    { budgetMs: left() },
  );
  // Sessions and verification rows are few (one per admin sign-in), so one statement each is fine.
  const sessionsDeleted = (await prisma.session.deleteMany({ where: { expiresAt: { lt: now } } })).count;
  const verificationsDeleted = (await prisma.verification.deleteMany({ where: { expiresAt: { lt: now } } })).count;

  const complete = visitsDeleted.complete && visitsAnonymised.complete && auditDeleted.complete && rateLimitDeleted.complete;
  const result = {
    visitsDeleted: visitsDeleted.total,
    visitsAnonymised: visitsAnonymised.total,
    auditDeleted: auditDeleted.total,
    rateLimitDeleted: rateLimitDeleted.total,
    sessionsDeleted,
    verificationsDeleted,
    /** False when the time budget ran out: tomorrow's run carries on from where this one stopped. */
    complete,
  };
  log.info("retention.ran", { ...result, ...config });
  return result;
}
