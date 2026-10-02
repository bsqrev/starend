import assert from "node:assert/strict";
import { formatLog } from "../../src/lib/log";

export const tests: Array<[string, () => void]> = [
  ["a log line is one JSON object with level, event and time", () => {
    const line = JSON.parse(formatLog("info", "lead.published", { leadId: "abc" }, new Date("2026-10-02T00:00:00Z")));
    assert.deepEqual(line, { level: "info", event: "lead.published", time: "2026-10-02T00:00:00.000Z", leadId: "abc" });
  }],
  ["errors are flattened to name, message and a short stack", () => {
    const line = JSON.parse(formatLog("error", "x", { error: new TypeError("nope") }));
    assert.equal(line.error.name, "TypeError");
    assert.equal(line.error.message, "nope");
    assert.ok(line.error.stack.split("\n").length <= 6);
  }],
  ["secrets are redacted wherever they sit", () => {
    const line = JSON.parse(
      formatLog("warn", "x", { password: "hunter2hunter2", nested: { Authorization: "Bearer t", token: "t", ok: 1 }, cookie: "a=b" }),
    );
    assert.equal(line.password, "[redacted]");
    assert.equal(line.nested.Authorization, "[redacted]");
    assert.equal(line.nested.token, "[redacted]");
    assert.equal(line.nested.ok, 1);
    assert.equal(line.cookie, "[redacted]");
  }],
  ["circular objects and huge strings cannot break logging", () => {
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    const line = JSON.parse(formatLog("info", "x", { loop, big: "a".repeat(5000) }));
    assert.equal(line.loop.self, "[circular]");
    assert.ok(line.big.length < 1100);
  }],
];
