// Runtime checks for the plain arguments server actions receive. TypeScript types are erased, and a
// server action is a public POST endpoint, so an id or status arrives as whatever a client sends.
// Only relative imports: this file is compiled into the plain-node test build.
import { z } from "zod";

/** Prisma cuids and the ids Better Auth makes: letters, digits, dash, underscore. */
export const idSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/);

export const statusSchema = z.enum(["DRAFT", "PUBLISHED"]);

export const INVALID_REQUEST = "That request wasn’t valid. Reload the page and try again.";
