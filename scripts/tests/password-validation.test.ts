import assert from "node:assert/strict";
import { changePasswordSchema } from "../../src/lib/validation/password";
import { fieldErrorsFrom } from "../../src/lib/validation/preview";

function errorsFor(input: unknown) {
  const result = changePasswordSchema.safeParse(input);
  return result.success ? {} : fieldErrorsFrom(result.error);
}

const valid = {
  currentPassword: "temporary-password-1",
  newPassword: "a-new-long-password",
  confirmPassword: "a-new-long-password",
};

export const tests: Array<[string, () => void]> = [
  ["a matching new password of 12+ characters is valid", () => {
    assert.deepEqual(errorsFor(valid), {});
  }],
  ["new password shorter than 12 characters is rejected", () => {
    assert.ok(errorsFor({ ...valid, newPassword: "short-pw", confirmPassword: "short-pw" }).newPassword);
  }],
  ["confirmation must match", () => {
    assert.ok(errorsFor({ ...valid, confirmPassword: "something-else-entirely" }).confirmPassword);
  }],
  ["new password can't be the temporary one", () => {
    const same = { currentPassword: valid.newPassword, newPassword: valid.newPassword, confirmPassword: valid.newPassword };
    assert.ok(errorsFor(same).newPassword);
  }],
  ["current password is required", () => {
    assert.ok(errorsFor({ ...valid, currentPassword: "" }).currentPassword);
  }],
];
