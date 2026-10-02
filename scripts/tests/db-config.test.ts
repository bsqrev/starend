import assert from "node:assert/strict";
import { poolConfig } from "../../src/lib/db-config";

export const tests: Array<[string, () => void]> = [
  ["every wait is bounded: connecting, a query, an idle connection", () => {
    const c = poolConfig({ DATABASE_URL: "postgresql://x" });
    assert.equal(c.connectionString, "postgresql://x");
    assert.ok(c.connectionTimeoutMillis > 0 && c.connectionTimeoutMillis <= 10_000);
    assert.ok(c.query_timeout > 0 && c.query_timeout <= 30_000);
    assert.ok(c.idleTimeoutMillis > 0);
  }],
  ["the pool defaults to 2 connections and reads DATABASE_POOL_MAX", () => {
    assert.equal(poolConfig({}).max, 2);
    assert.equal(poolConfig({ DATABASE_POOL_MAX: "5" }).max, 5);
  }],
  ["a garbage or silly pool size falls back instead of becoming NaN or unbounded", () => {
    for (const bad of ["abc", "", "0", "-3", "1.5", "500"]) assert.equal(poolConfig({ DATABASE_POOL_MAX: bad }).max, 2, bad);
  }],
];
