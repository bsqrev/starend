import assert from "node:assert/strict";
import { cutoffs, retentionConfig } from "../../src/lib/retention";

const DAY = 86_400_000;

export const tests: Array<[string, () => void]> = [
  ["defaults: anonymise visits at 90 days, delete at 24 months, audit trail 12 months", () => {
    assert.deepEqual(retentionConfig({}), { anonymiseAfterDays: 90, deleteAfterDays: 730, auditAfterDays: 365 });
  }],
  ["values come from the environment", () => {
    assert.deepEqual(
      retentionConfig({ RETENTION_ANONYMISE_DAYS: "30", RETENTION_DELETE_DAYS: "400", RETENTION_AUDIT_DAYS: "180" }),
      { anonymiseAfterDays: 30, deleteAfterDays: 400, auditAfterDays: 180 },
    );
  }],
  ["nonsense falls back to the default instead of purging everything", () => {
    const c = retentionConfig({ RETENTION_ANONYMISE_DAYS: "0", RETENTION_DELETE_DAYS: "abc", RETENTION_AUDIT_DAYS: "-5" });
    assert.deepEqual(c, { anonymiseAfterDays: 90, deleteAfterDays: 730, auditAfterDays: 365 });
  }],
  ["deleting can never come before anonymising", () => {
    const c = retentionConfig({ RETENTION_ANONYMISE_DAYS: "200", RETENTION_DELETE_DAYS: "100" });
    assert.equal(c.deleteAfterDays, 200);
  }],
  ["cutoffs are counted back from now", () => {
    const now = new Date("2026-10-02T00:00:00Z");
    const c = cutoffs({ anonymiseAfterDays: 90, deleteAfterDays: 730, auditAfterDays: 365 }, now);
    assert.equal(c.anonymiseBefore.getTime(), now.getTime() - 90 * DAY);
    assert.equal(c.deleteBefore.getTime(), now.getTime() - 730 * DAY);
    assert.equal(c.auditBefore.getTime(), now.getTime() - 365 * DAY);
    assert.equal(c.rateLimitBefore, now.getTime() - 2 * DAY);
  }],
];
