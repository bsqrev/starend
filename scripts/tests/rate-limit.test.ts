import assert from "node:assert/strict";
import { bucketKey, requestIp, retryAfterSeconds } from "../../src/lib/rate-limit";

const headers = (init: Record<string, string>) => ({ get: (name: string) => init[name.toLowerCase()] ?? null });

export const tests: Array<[string, () => void]> = [
  ["the client is the first x-forwarded-for entry, trimmed", () => {
    assert.equal(requestIp(headers({ "x-forwarded-for": " 203.0.113.9 , 10.0.0.1" })), "203.0.113.9");
  }],
  ["x-real-ip is the fallback and a missing header is 'unknown'", () => {
    assert.equal(requestIp(headers({ "x-real-ip": "198.51.100.4" })), "198.51.100.4");
    assert.equal(requestIp(headers({})), "unknown");
  }],
  ["junk or oversized values cannot become keys", () => {
    assert.equal(requestIp(headers({ "x-forwarded-for": "not an ip; drop table" })), "unknown");
    assert.equal(requestIp(headers({ "x-forwarded-for": "1".repeat(200) })), "unknown");
  }],
  ["a bucket key is stable inside a window and changes at the boundary", () => {
    const w = 60_000;
    const start = 60_000 * 1000; // the start of a window
    const a = bucketKey("track", "1.2.3.4", w, start);
    const b = bucketKey("track", "1.2.3.4", w, start + 30_000);
    const c = bucketKey("track", "1.2.3.4", w, start + 60_000);
    assert.equal(a, b);
    assert.notEqual(a, c);
    assert.ok(a.startsWith("app:track:1.2.3.4:"));
  }],
  ["retry-after is the time left in the window, at least one second", () => {
    assert.equal(retryAfterSeconds(60_000, 120_000 + 59_500), 1);
    assert.equal(retryAfterSeconds(60_000, 120_000), 60);
  }],
];
