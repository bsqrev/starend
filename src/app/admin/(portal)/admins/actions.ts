"use server";

import { hashPassword } from "better-auth/crypto";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit.server";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { INVALID_REQUEST, idSchema } from "@/lib/validation/action-input";
import { generateTemporaryPassword } from "@/lib/temporary-password";

export type ResetPasswordResult =
  | { ok: true; email: string; temporaryPassword: string }
  | { ok: false; error: string };

/**
 * Gives another admin a new temporary password. It's returned once so the
 * caller can pass it on; it's never logged or stored in plain text. The admin is
 * signed out everywhere and must choose their own password at next sign-in.
 */
export async function resetAdminPassword(userId: string): Promise<ResetPasswordResult> {
  const session = await requireAdmin();
  if (!idSchema.safeParse(userId).success) return { ok: false, error: INVALID_REQUEST };
  if (session.user.id === userId) {
    return { ok: false, error: "Use “Change password” to change your own password." };
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true } });
  if (!user) return { ok: false, error: "That admin no longer exists." };

  const temporaryPassword = generateTemporaryPassword();
  // Better Auth's own hasher, the same one sign-in verifies against.
  const hash = await hashPassword(temporaryPassword);

  await prisma.$transaction(async (tx) => {
    const updated = await tx.account.updateMany({
      where: { userId: user.id, providerId: "credential" },
      data: { password: hash },
    });
    if (updated.count === 0) {
      await tx.account.create({
        data: { accountId: user.id, providerId: "credential", userId: user.id, password: hash },
      });
    }
    await tx.user.update({ where: { id: user.id }, data: { mustChangePassword: true } });
    await tx.session.deleteMany({ where: { userId: user.id } });
  });

  await audit(session.user, "admin.password_reset", { type: "admin", id: user.id, summary: user.email });
  revalidatePath("/admin/admins");
  return { ok: true, email: user.email, temporaryPassword };
}
