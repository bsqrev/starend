// Only a node built-in import: this file is compiled into the plain-node test build.
import { randomBytes } from "node:crypto";

/**
 * 24 URL-safe characters (144 bits). Shown once to the admin who issued it, and
 * only valid until the recipient chooses their own password.
 */
export function generateTemporaryPassword(): string {
  return randomBytes(18).toString("base64url");
}
