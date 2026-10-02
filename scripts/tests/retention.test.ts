import assert from "node:assert/strict";
import { batchSize, cutoffs, drain, retentionConfig, shareOf } from "../../src/lib/retention";

const DAY = 86_400_000;

const syncTests: Array<[string, () => void]> = [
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


const asyncTests: Array<[string, () => Promise<void>]> = [
  ["drain repeats a batch until it has nothing left and adds up the work", async () => {
    const batches = [2000, 2000, 37, 0];
    const out = await drain(async () => batches.shift() ?? 0, { budgetMs: 10_000, now: () => 0 });
    assert.deepEqual(out, { total: 4037, complete: true });
  }],
  ["drain stops at its time budget and says it is not finished", async () => {
    let clock = 0;
    let calls = 0;
    const out = await drain(async () => { calls++; clock += 20_000; return 2000; }, { budgetMs: 45_000, now: () => clock });
    assert.equal(out.complete, false);
    assert.equal(out.total, calls * 2000);
    assert.ok(calls >= 2 && calls <= 3, `calls=${calls}`);
  }],
];




const hardeningTests: Array<[string, () => void | Promise<void>]> = [
  ["the batch size is a whole number from 1 up, otherwise the default", () => {
    assert.equal(batchSize({}), 500);
    assert.equal(batchSize({ RETENTION_BATCH: "50" }), 50);
    for (const bad of ["2.5", "0", "-4", "abc", ""]) assert.equal(batchSize({ RETENTION_BATCH: bad }), 500, bad);
    assert.equal(batchSize({ RETENTION_BATCH: "50000" }), 5000, "capped");
  }],
  ["each step gets at most its share of what is left, and none starts when time is up", () => {
    assert.equal(shareOf(45_000, 15_000), 15_000);
    assert.equal(shareOf(8_000, 15_000), 8_000);
    assert.equal(shareOf(0, 15_000), 0);
    assert.equal(shareOf(-5, 15_000), 0);
  }],
  ["drain does not run a batch at all when it has no time", async () => {
    let calls = 0;
    const out = await drain(async () => { calls++; return 10; }, { budgetMs: 0 });
    assert.deepEqual(out, { total: 0, complete: false });
    assert.equal(calls, 0);
  }],
];

export const tests: Array<[string, () => void | Promise<void>]> = [...syncTests, ...asyncTests, ...hardeningTests];
