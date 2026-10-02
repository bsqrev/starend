"use server";

import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit.server";
import { requireAdmin } from "@/lib/auth-guard";
import { LIBRARY_ID } from "@/lib/library.server";
import { prisma } from "@/lib/prisma";
import { libraryInputSchema } from "@/lib/validation/library";
import { fieldErrorsFrom } from "@/lib/validation/preview";

export type LibraryActionResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

export async function saveLibrary(raw: unknown): Promise<LibraryActionResult> {
  const session = await requireAdmin();
  const parsed = libraryInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  await prisma.pitchLibrary.upsert({
    where: { id: LIBRARY_ID },
    create: { id: LIBRARY_ID, content: parsed.data, updatedById: session.user.id },
    update: { content: parsed.data, updatedById: session.user.id },
  });

  revalidatePath("/admin/library");
  revalidatePath("/web/[slug]", "page");
  await audit(session.user, "library.saved", { type: "library", id: LIBRARY_ID });
  return { ok: true };
}
