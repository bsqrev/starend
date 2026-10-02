import assert from "node:assert/strict";
import { cached } from "../../src/lib/cached";

export const tests: Array<[string, () => Promise<void>]> = [
  ["a fresh result is reused instead of asking again, then it expires", async () => {
    let calls = 0;
    let clock = 1_000;
    const get = cached(async () => ++calls, { ttlMs: 5_000, now: () => clock });
    assert.equal(await get(), 1);
    clock += 4_999;
    assert.equal(await get(), 1);
    assert.equal(calls, 1);
    clock += 2;
    assert.equal(await get(), 2);
  }],
  ["simultaneous callers share one in-flight call", async () => {
    let calls = 0;
    const get = cached(async () => { calls++; await new Promise((r) => setTimeout(r, 10)); return calls; }, { ttlMs: 5_000 });
    const results = await Promise.all([get(), get(), get()]);
    assert.deepEqual(results, [1, 1, 1]);
    assert.equal(calls, 1);
  }],
  ["a failure is not kept: the next caller asks again", async () => {
    let calls = 0;
    const get = cached(async () => { if (++calls === 1) throw new Error("down"); return calls; }, { ttlMs: 5_000 });
    await assert.rejects(get(), /down/);
    assert.equal(await get(), 2);
  }],
];
