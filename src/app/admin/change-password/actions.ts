"use server";

import { headers } from "next/headers";
import { APIError } from "better-auth/api";
import { audit } from "@/lib/audit.server";
import { auth } from "@/lib/auth";
import { requireSession } from "@/lib/auth-guard";
import { overLimit } from "@/lib/rate-limit.server";
import { prisma } from "@/lib/prisma";
import { changePasswordSchema } from "@/lib/validation/password";
import { fieldErrorsFrom } from "@/lib/validation/preview";

export type ChangePasswordResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export async function changePassword(raw: unknown): Promise<ChangePasswordResult> {
  const session = await requireSession();
  // auth.api.changePassword below is called directly, which skips Better Auth's HTTP rate limit, so a stolen session
  // could otherwise guess the current password without limit. Counted per account, not per caller-chosen value.
  const limit = await overLimit({ name: "change-password", who: session.user.id, limit: 5, windowMs: 60_000 });
  if (limit.over) return { ok: false, error: "Too many attempts. Wait a minute and try again." };

  const parsed = changePasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  try {
    // Verifies the current password, stores the new hash, and signs out every
    // other session. nextCookies() sets the replacement session cookie here.
    await auth.api.changePassword({
      body: {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        revokeOtherSessions: true,
      },
      headers: await headers(),
    });
  } catch (error) {
    if (error instanceof APIError) {
      if (error.body?.code === "INVALID_PASSWORD") {
        return {
          ok: false,
          error: "Your current password is incorrect.",
          fieldErrors: { currentPassword: "Incorrect password" },
        };
      }
      return { ok: false, error: error.body?.message ?? "Couldn't change the password." };
    }
    throw error;
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: { mustChangePassword: false },
  });
  await audit(session.user, "auth.password_changed");
  return { ok: true };
}
