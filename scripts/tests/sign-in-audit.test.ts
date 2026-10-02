import assert from "node:assert/strict";
import { auditSignIn } from "../../src/lib/sign-in-audit";

export const tests: Array<[string, () => Promise<void>]> = [
  ["a sign-in is recorded with the user and the session's address", async () => {
    const calls: unknown[][] = [];
    await auditSignIn({ userId: "u1", ipAddress: "203.0.113.5" }, {
      findUser: async () => ({ id: "u1", email: "a@example.test" }),
      record: async (...args) => { calls.push(args); },
    });
    assert.deepEqual(calls, [[{ id: "u1", email: "a@example.test" }, "203.0.113.5"]]);
  }],
  ["if the user lookup fails the sign-in still completes", async () => {
    await assert.doesNotReject(auditSignIn({ userId: "u1", ipAddress: null }, {
      findUser: async () => { throw new Error("connection terminated"); },
      record: async () => { throw new Error("must not be called"); },
    }));
  }],
  ["a failed lookup is reported to the caller's error hook, not swallowed silently", async () => {
    const seen: unknown[] = [];
    await auditSignIn({ userId: "u1", ipAddress: null }, {
      findUser: async () => { throw new Error("connection terminated"); },
      record: async () => undefined,
      onError: (error) => { seen.push(error); },
    });
    assert.equal(seen.length, 1);
    assert.match(String((seen[0] as Error).message), /connection terminated/);
  }],
  ["if recording fails the sign-in still completes, and an unknown user records nothing", async () => {
    await assert.doesNotReject(auditSignIn({ userId: "u1", ipAddress: null }, {
      findUser: async () => ({ id: "u1", email: "a@example.test" }),
      record: async () => { throw new Error("audit table missing"); },
    }));
    let called = false;
    await auditSignIn({ userId: "ghost", ipAddress: null }, { findUser: async () => null, record: async () => { called = true; } });
    assert.equal(called, false);
  }],
];
