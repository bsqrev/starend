import assert from "node:assert/strict";
import { idSchema, statusSchema } from "../../src/lib/validation/action-input";

export const tests: Array<[string, () => void]> = [
  ["ids must be short non-empty strings", () => {
    assert.ok(idSchema.safeParse("cmg1x2y3z0000abcd").success);
    for (const bad of ["", " ", 5, null, undefined, {}, ["a"], "x".repeat(65)]) assert.equal(idSchema.safeParse(bad).success, false, String(bad));
  }],
  ["ids with characters outside a-z, 0-9, dash and underscore are rejected", () => {
    for (const bad of ["a b", "a;drop", "../x", "a\u0000b", "id'--"]) assert.equal(idSchema.safeParse(bad).success, false, bad);
  }],
  ["status is exactly DRAFT or PUBLISHED", () => {
    assert.ok(statusSchema.safeParse("DRAFT").success);
    assert.ok(statusSchema.safeParse("PUBLISHED").success);
    for (const bad of ["draft", "ARCHIVED", "", 1, null]) assert.equal(statusSchema.safeParse(bad).success, false, String(bad));
  }],
];
