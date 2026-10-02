import "server-only";
import { log } from "./log";
import { prisma } from "./prisma";
import { cutoffs, retentionConfig } from "./retention";

/** Applies the retention policy. Safe to run any number of times; each step only touches what is past its cutoff. */
export async function runRetention(now = new Date()) {
  const config = retentionConfig(process.env);
  const cut = cutoffs(config, now);

  // Deleting first means the anonymise step never wastes work on rows that are about to go.
  const visitsDeleted = (await prisma.previewView.deleteMany({ where: { openedAt: { lt: cut.deleteBefore } } })).count;
  const visitsAnonymised = (
    await prisma.previewView.updateMany({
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
      data: { ipAddress: null, city: null, region: null, network: null, visitorId: null, userAgent: null, referer: null },
    })
  ).count;
  const auditDeleted = (await prisma.auditLog.deleteMany({ where: { createdAt: { lt: cut.auditBefore } } })).count;
  const rateLimitDeleted = (await prisma.rateLimit.deleteMany({ where: { lastRequest: { lt: BigInt(cut.rateLimitBefore) } } })).count;
  const sessionsDeleted = (await prisma.session.deleteMany({ where: { expiresAt: { lt: now } } })).count;
  const verificationsDeleted = (await prisma.verification.deleteMany({ where: { expiresAt: { lt: now } } })).count;

  const result = { visitsDeleted, visitsAnonymised, auditDeleted, rateLimitDeleted, sessionsDeleted, verificationsDeleted };
  log.info("retention.ran", { ...result, ...config });
  return result;
}
