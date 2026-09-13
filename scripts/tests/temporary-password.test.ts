import assert from "node:assert/strict";
import { generateTemporaryPassword } from "../../src/lib/temporary-password";
import { PASSWORD_MIN, changePasswordSchema } from "../../src/lib/validation/password";

export const tests: Array<[string, () => void]> = [
  ["is 24 URL-safe characters", () => {
    const password = generateTemporaryPassword();
    assert.equal(password.length, 24);
    assert.match(password, /^[A-Za-z0-9_-]{24}$/);
  }],
  ["is long enough to satisfy the password rules", () => {
    assert.ok(generateTemporaryPassword().length >= PASSWORD_MIN);
  }],
  ["can be replaced by a new password through the change-password form", () => {
    const temporary = generateTemporaryPassword();
    const result = changePasswordSchema.safeParse({
      currentPassword: temporary,
      newPassword: "a-password-they-chose",
      confirmPassword: "a-password-they-chose",
    });
    assert.ok(result.success);
  }],
  ["is different every time", () => {
    const seen = new Set(Array.from({ length: 50 }, () => generateTemporaryPassword()));
    assert.equal(seen.size, 50);
  }],
];
