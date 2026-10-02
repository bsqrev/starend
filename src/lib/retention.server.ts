import "server-only";
import { log } from "./log";
import { prisma } from "./prisma";
import { batchSize, cutoffs, drain, retentionConfig, shareOf } from "./retention";

/** Rows per statement. Small enough to finish well inside the database query timeout. */
const BATCH = batchSize(process.env);
/** Deleting a visit also deletes its events (up to 2000 each), so those batches are a fifth the size. */
const VISIT_DELETE_BATCH = Math.max(1, Math.floor(BATCH / 5));
/** The cron route's maxDuration is 60 seconds; leave room to answer. */
const BUDGET_MS = 45_000;

/** Applies the retention policy. Safe to run any number of times; each step only touches what is past its cutoff. */
export async function runRetention(now = new Date()) {
  const config = retentionConfig(process.env);
  const cut = cutoffs(config, now);
  const started = Date.now();
  // Each step gets at most its cap of what is left, so the first steps cannot use the whole budget and starve the
  // later ones, and a step that finds no time left does not run at all.
  const share = (capMs: number) => shareOf(BUDGET_MS - (Date.now() - started), capMs);

  // Anonymising comes first: it is the step that protects people, and deleting rows after 24 months can wait a day.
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
    { budgetMs: share(15_000) },
  );
  const visitsDeleted = await drain(
    async () => {
      const rows = await prisma.previewView.findMany({ where: { openedAt: { lt: cut.deleteBefore } }, select: { id: true }, take: VISIT_DELETE_BATCH });
      if (rows.length === 0) return 0;
      return (await prisma.previewView.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } })).count;
    },
    { budgetMs: share(15_000) },
  );
  const auditDeleted = await drain(
    async () => {
      const rows = await prisma.auditLog.findMany({ where: { createdAt: { lt: cut.auditBefore } }, select: { id: true }, take: BATCH });
      if (rows.length === 0) return 0;
      return (await prisma.auditLog.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } })).count;
    },
    { budgetMs: share(5_000) },
  );
  const rateLimitDeleted = await drain(
    async () => {
      const rows = await prisma.rateLimit.findMany({ where: { lastRequest: { lt: BigInt(cut.rateLimitBefore) } }, select: { id: true }, take: BATCH });
      if (rows.length === 0) return 0;
      return (await prisma.rateLimit.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } })).count;
    },
    { budgetMs: share(5_000) },
  );
  // Sessions and verification rows are few (one per admin sign-in), so one statement each is fine.
  const timeForSmallSteps = share(5_000) > 0;
  const sessionsDeleted = timeForSmallSteps ? (await prisma.session.deleteMany({ where: { expiresAt: { lt: now } } })).count : 0;
  const verificationsDeleted = timeForSmallSteps ? (await prisma.verification.deleteMany({ where: { expiresAt: { lt: now } } })).count : 0;

  const complete = visitsDeleted.complete && visitsAnonymised.complete && auditDeleted.complete && rateLimitDeleted.complete && timeForSmallSteps;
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
