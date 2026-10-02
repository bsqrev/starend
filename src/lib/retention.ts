// How long personal data is kept. No imports: this file is compiled into the plain-node test build.
// The job that applies it is retention.server.ts, called daily by /api/cron/retention.

const DAY = 86_400_000;

export type RetentionConfig = {
  /** Visits older than this lose IP, city, region, network, visitor id, user agent and referrer. */
  anonymiseAfterDays: number;
  /** Visits (and their events) older than this are deleted. */
  deleteAfterDays: number;
  /** Audit trail entries older than this are deleted. */
  auditAfterDays: number;
};

function days(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : fallback;
}

/** Reads RETENTION_* from the environment. Anything unusable falls back to the default, never to "purge all". */
export function retentionConfig(env: Record<string, string | undefined>): RetentionConfig {
  const anonymiseAfterDays = days(env.RETENTION_ANONYMISE_DAYS, 90);
  return {
    anonymiseAfterDays,
    deleteAfterDays: Math.max(days(env.RETENTION_DELETE_DAYS, 730), anonymiseAfterDays),
    auditAfterDays: days(env.RETENTION_AUDIT_DAYS, 365),
  };
}

export function cutoffs(config: RetentionConfig, now: Date) {
  const t = now.getTime();
  return {
    anonymiseBefore: new Date(t - config.anonymiseAfterDays * DAY),
    deleteBefore: new Date(t - config.deleteAfterDays * DAY),
    auditBefore: new Date(t - config.auditAfterDays * DAY),
    /** Rate-limit counters only matter for minutes; two days is generous. Epoch milliseconds. */
    rateLimitBefore: t - 2 * DAY,
  };
}
