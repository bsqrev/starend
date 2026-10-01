"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { requireAdmin, requireSession } from "@/lib/auth-guard";
import { checkEmbed, checkSnippet } from "@/lib/embed-check.server";
import { prisma } from "@/lib/prisma";
import { fieldErrorsFrom, previewInputSchema, type PreviewInput } from "@/lib/validation/preview";

export type ActionResult =
  | { ok: true; id: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

function columnsFrom(input: PreviewInput) {
  return {
    company: input.company,
    contactName: input.contactName,
    slug: input.slug,
    currentUrl: input.currentUrl,
    rebuildUrl: input.rebuildUrl,
    beforeKind: input.beforeKind,
    beforeImageUrl: input.beforeImageUrl || null,
    headline: input.headline,
    lede: input.lede,
    scorecard: input.scorecard,
    scorecardNote: input.scorecardNote,
    findings: input.findings,
    brand: input.brand,
    turnaround: input.turnaround,
    calLink: input.calLink,
  };
}

async function embedColumns(currentUrl: string, rebuildUrl: string) {
  const [current, rebuild, rebuildHasSnippet] = await Promise.all([
    checkEmbed(currentUrl),
    checkEmbed(rebuildUrl),
    checkSnippet(rebuildUrl),
  ]);
  return {
    currentFrameable: current.frameable,
    currentEmbedNote: current.note,
    rebuildFrameable: rebuild.frameable,
    rebuildEmbedNote: rebuild.note,
    embedCheckedAt: new Date(),
    rebuildHasSnippet,
  };
}

function isSlugTaken(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

const SLUG_TAKEN: ActionResult = {
  ok: false,
  error: "That slug is already used by another lead.",
  fieldErrors: { slug: "Already used. Pick another" },
};

export async function createPreview(raw: unknown): Promise<ActionResult> {
  const session = await requireAdmin();
  const parsed = previewInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const input = parsed.data;

  try {
    const created = await prisma.preview.create({
      data: {
        ...columnsFrom(input),
        ...(await embedColumns(input.currentUrl, input.rebuildUrl)),
        createdById: session.user.id,
      },
      select: { id: true },
    });
    revalidatePath("/admin");
  revalidatePath("/admin/leads");
    return { ok: true, id: created.id };
  } catch (error) {
    if (isSlugTaken(error)) return SLUG_TAKEN;
    throw error;
  }
}

export async function updatePreview(id: string, raw: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = previewInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const input = parsed.data;

  const existing = await prisma.preview.findUnique({
    where: { id },
    select: { slug: true, currentUrl: true, rebuildUrl: true },
  });
  if (!existing) return { ok: false, error: "This lead no longer exists." };

  const urlsChanged = existing.currentUrl !== input.currentUrl || existing.rebuildUrl !== input.rebuildUrl;

  try {
    await prisma.preview.update({
      where: { id },
      data: {
        ...columnsFrom(input),
        ...(urlsChanged ? await embedColumns(input.currentUrl, input.rebuildUrl) : {}),
      },
    });
  } catch (error) {
    if (isSlugTaken(error)) return SLUG_TAKEN;
    throw error;
  }

  revalidatePath("/admin");
  revalidatePath("/admin/leads");
  revalidatePath(`/admin/previews/${id}`);
  revalidatePath(`/web/${existing.slug}`);
  if (existing.slug !== input.slug) revalidatePath(`/web/${input.slug}`);
  return { ok: true, id };
}

export async function setPreviewStatus(id: string, status: "DRAFT" | "PUBLISHED"): Promise<ActionResult> {
  await requireAdmin();
  const preview = await prisma.preview.findUnique({ where: { id }, select: { slug: true, headline: true } });
  if (!preview) return { ok: false, error: "This lead no longer exists." };
  if (status === "PUBLISHED" && !preview.headline.trim()) {
    return { ok: false, error: "Add a headline before publishing." };
  }

  await prisma.preview.update({
    where: { id },
    data: { status, publishedAt: status === "PUBLISHED" ? new Date() : null },
  });
  revalidatePath("/admin");
  revalidatePath("/admin/leads");
  revalidatePath(`/admin/previews/${id}`);
  revalidatePath(`/web/${preview.slug}`);
  return { ok: true, id };
}

export async function recheckEmbeds(id: string): Promise<ActionResult> {
  await requireAdmin();
  const preview = await prisma.preview.findUnique({ where: { id }, select: { currentUrl: true, rebuildUrl: true } });
  if (!preview) return { ok: false, error: "This lead no longer exists." };

  await prisma.preview.update({ where: { id }, data: await embedColumns(preview.currentUrl, preview.rebuildUrl) });
  revalidatePath(`/admin/previews/${id}`);
  return { ok: true, id };
}

export async function deletePreview(id: string): Promise<ActionResult> {
  await requireAdmin();
  const deleted = await prisma.preview.deleteMany({ where: { id } });
  if (deleted.count === 0) return { ok: false, error: "This lead no longer exists." };
  revalidatePath("/admin");
  revalidatePath("/admin/leads");
  return { ok: true, id };
}

/** The shell's Sign out. Open to any signed-in user, including one still on a temporary password. */
export async function signOutAction() {
  await requireSession();
  await auth.api.signOut({ headers: await headers() });
  redirect("/admin/login");
}
