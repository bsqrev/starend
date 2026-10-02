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

export type DrainResult = { total: number; complete: boolean };

/**
 * Runs `batch` (which handles up to one batch and returns how many rows it touched) until it reports 0 or the
 * time budget is spent. Keeping each statement small stops a large backlog from running into the database's
 * client-side query timeout, and the budget stops the whole job from outliving the function's maximum duration.
 */
export async function drain(batch: () => Promise<number>, opts: { budgetMs: number; now?: () => number }): Promise<DrainResult> {
  if (opts.budgetMs <= 0) return { total: 0, complete: false }; // no time left: do not start a batch we cannot finish
  const now = opts.now ?? Date.now;
  const started = now();
  let total = 0;
  for (;;) {
    const done = await batch();
    total += done;
    if (done === 0) return { total, complete: true };
    if (now() - started >= opts.budgetMs) return { total, complete: false };
  }
}

/** Rows per batch: RETENTION_BATCH if it is a whole number from 1 up (capped at 5000), otherwise 500. */
export function batchSize(env: Record<string, string | undefined>): number {
  const parsed = Number(env.RETENTION_BATCH);
  return Number.isInteger(parsed) && parsed >= 1 ? Math.min(parsed, 5000) : 500;
}

/** What a step may spend: its own cap, or whatever is left of the job's budget, never negative. */
export function shareOf(remainingMs: number, capMs: number): number {
  return Math.max(0, Math.min(remainingMs, capMs));
}
