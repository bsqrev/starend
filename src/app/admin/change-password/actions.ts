"use server";

import { headers } from "next/headers";
import { APIError } from "better-auth/api";
import { audit } from "@/lib/audit.server";
import { auth } from "@/lib/auth";
import { requireSession } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { changePasswordSchema } from "@/lib/validation/password";
import { fieldErrorsFrom } from "@/lib/validation/preview";

export type ChangePasswordResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export async function changePassword(raw: unknown): Promise<ChangePasswordResult> {
  const session = await requireSession();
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
