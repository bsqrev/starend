import assert from "node:assert/strict";
import { deviceFromUserAgent, formatDuration, heatOf, type EngagementTotals } from "../../src/lib/engagement";

const none: EngagementTotals = { visits: 0, visitors: 0, activeMs: 0, maxScroll: 0, ctaClicks: 0, siteInteractions: 0 };
const opened = (over: Partial<EngagementTotals>): EngagementTotals => ({ ...none, visits: 1, visitors: 1, ...over });

export const tests: Array<[string, () => void]> = [
  ["formatDuration", () => {
    assert.equal(formatDuration(0), "0s");
    assert.equal(formatDuration(45_400), "45s");
    assert.equal(formatDuration(192_000), "3m 12s");
    assert.equal(formatDuration(180_000), "3m");
    assert.equal(formatDuration(3_840_000), "1h 4m");
  }],
  ["never opened", () => {
    assert.equal(heatOf(none).heat, "unopened");
  }],
  ["a booking click is hot regardless of time", () => {
    assert.equal(heatOf(opened({ activeMs: 5_000, ctaClicks: 1 })).heat, "hot");
  }],
  ["returning with two minutes is hot; one long visit is hot", () => {
    assert.equal(heatOf(opened({ visits: 2, activeMs: 130_000 })).heat, "hot");
    assert.equal(heatOf(opened({ activeMs: 200_000 })).heat, "hot");
    assert.equal(heatOf(opened({ activeMs: 130_000 })).heat, "warm");
  }],
  ["warm from time, scroll or clicking into the sites", () => {
    assert.equal(heatOf(opened({ activeMs: 50_000 })).heat, "warm");
    assert.equal(heatOf(opened({ activeMs: 10_000, maxScroll: 70 })).heat, "warm");
    assert.equal(heatOf(opened({ activeMs: 10_000, siteInteractions: 1 })).heat, "warm");
  }],
  ["a quick bounce is cold and says how long", () => {
    assert.deepEqual(heatOf(opened({ activeMs: 8_000, maxScroll: 20 })), { heat: "cold", reason: "Opened, left after 8s" });
  }],
  ["deviceFromUserAgent", () => {
    assert.equal(deviceFromUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148"), "phone");
    assert.equal(deviceFromUserAgent("Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Safari/537.36"), "phone");
    assert.equal(deviceFromUserAgent("Mozilla/5.0 (Linux; Android 13; SM-X700) Safari/537.36"), "tablet");
    assert.equal(deviceFromUserAgent("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)"), "tablet");
    assert.equal(deviceFromUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"), "desktop");
    assert.equal(deviceFromUserAgent(null), "desktop");
  }],
];
