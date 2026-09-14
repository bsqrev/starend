import assert from "node:assert/strict";
import { compareRow, parseMetric } from "../../src/lib/scorecard";

export const tests: Array<[string, () => void]> = [
  ["parseMetric reads the first number", () => {
    assert.equal(parseMetric("2.7s"), 2.7);
    assert.equal(parseMetric("1,240 KB"), 1240);
    assert.equal(parseMetric("98/100"), 98);
    assert.equal(parseMetric("none"), null);
  }],
  ["lower-is-better win shows a percentage drop", () => {
    const view = compareRow("2.7s", "0.6s", "lower");
    assert.equal(view.oursWins, true);
    assert.equal(view.delta, "−78%");
    assert.equal(view.theirsPct, 100);
    assert.ok(view.oursPct !== null && Math.abs(view.oursPct - 22.2) < 0.1);
  }],
  ["higher-is-better win shows the difference", () => {
    const view = compareRow("52", "98", "higher");
    assert.equal(view.oursWins, true);
    assert.equal(view.delta, "+46");
    assert.equal(view.oursPct, 100);
  }],
  ["no delta when their site wins or ties", () => {
    assert.deepEqual(
      { wins: compareRow("0.5s", "0.9s", "lower").oursWins, delta: compareRow("0.5s", "0.9s", "lower").delta },
      { wins: false, delta: null },
    );
    assert.equal(compareRow("90", "90", "higher").oursWins, null);
    assert.equal(compareRow("90", "90", "higher").delta, null);
  }],
  ["non-numeric values get no bars", () => {
    assert.deepEqual(compareRow("Yes", "No", "higher"), { theirsPct: null, oursPct: null, delta: null, oursWins: null });
  }],
];
