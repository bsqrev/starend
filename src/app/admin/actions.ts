"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/lib/audit.server";
import { auth } from "@/lib/auth";
import { requireAdmin, requireSession } from "@/lib/auth-guard";
import { checkEmbed, checkSnippet } from "@/lib/embed-check.server";
import { prisma } from "@/lib/prisma";
import { compactCopy } from "@/lib/page-copy";
import { INVALID_REQUEST, idSchema, statusSchema } from "@/lib/validation/action-input";
import { fieldErrorsFrom, previewInputSchema, type PreviewInput } from "@/lib/validation/preview";

export type ActionResult =
  | { ok: true; id: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

function columnsFrom(input: PreviewInput) {
  return {
    company: input.company,
    contactName: input.contactName,
    notes: input.notes,
    categoryId: input.categoryId || null,
    slug: input.slug,
    currentUrl: input.currentUrl,
    rebuildUrl: input.rebuildUrl,
    beforeKind: input.beforeKind,
    beforeImageUrl: input.beforeImageUrl || null,
    headline: input.headline,
    lede: input.lede,
    findings: input.findings,
    brand: input.brand,
    turnaround: input.turnaround,
    copy: compactCopy(input.copy),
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

function isMissingCategory(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
}

const CATEGORY_GONE: ActionResult = {
  ok: false,
  error: "That category was deleted. Pick another.",
  fieldErrors: { categoryId: "Deleted. Pick another" },
};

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
    await audit(session.user, "lead.created", { type: "lead", id: created.id, summary: input.company });
    return { ok: true, id: created.id };
  } catch (error) {
    if (isSlugTaken(error)) return SLUG_TAKEN;
    if (isMissingCategory(error)) return CATEGORY_GONE;
    throw error;
  }
}

export async function updatePreview(id: string, raw: unknown): Promise<ActionResult> {
  const session = await requireAdmin();
  if (!idSchema.safeParse(id).success) return { ok: false, error: INVALID_REQUEST };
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
    if (isMissingCategory(error)) return CATEGORY_GONE;
    throw error;
  }

  revalidatePath("/admin");
  revalidatePath("/admin/leads");
  revalidatePath(`/admin/previews/${id}`);
  revalidatePath(`/web/${existing.slug}`);
  if (existing.slug !== input.slug) revalidatePath(`/web/${input.slug}`);
  await audit(session.user, "lead.updated", { type: "lead", id, summary: input.company });
  return { ok: true, id };
}

export async function setPreviewStatus(id: string, status: "DRAFT" | "PUBLISHED"): Promise<ActionResult> {
  const session = await requireAdmin();
  if (!idSchema.safeParse(id).success) return { ok: false, error: INVALID_REQUEST };
  if (!statusSchema.safeParse(status).success) return { ok: false, error: INVALID_REQUEST };
  const preview = await prisma.preview.findUnique({ where: { id }, select: { slug: true, headline: true, company: true } });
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
  await audit(session.user, status === "PUBLISHED" ? "lead.published" : "lead.unpublished", { type: "lead", id, summary: preview.company });
  return { ok: true, id };
}

export async function recheckEmbeds(id: string): Promise<ActionResult> {
  const session = await requireAdmin();
  if (!idSchema.safeParse(id).success) return { ok: false, error: INVALID_REQUEST };
  const preview = await prisma.preview.findUnique({ where: { id }, select: { currentUrl: true, rebuildUrl: true, company: true } });
  if (!preview) return { ok: false, error: "This lead no longer exists." };

  await prisma.preview.update({ where: { id }, data: await embedColumns(preview.currentUrl, preview.rebuildUrl) });
  revalidatePath(`/admin/previews/${id}`);
  await audit(session.user, "lead.embed_rechecked", { type: "lead", id, summary: preview.company });
  return { ok: true, id };
}

export async function deletePreview(id: string): Promise<ActionResult> {
  const session = await requireAdmin();
  if (!idSchema.safeParse(id).success) return { ok: false, error: INVALID_REQUEST };
  const existing = await prisma.preview.findUnique({ where: { id }, select: { company: true } });
  const deleted = await prisma.preview.deleteMany({ where: { id } });
  if (deleted.count === 0) return { ok: false, error: "This lead no longer exists." };
  revalidatePath("/admin");
  revalidatePath("/admin/leads");
  await audit(session.user, "lead.deleted", { type: "lead", id, summary: existing?.company });
  return { ok: true, id };
}

export type CategoryResult = { ok: true; id: string } | { ok: false; error: string };

const categoryNameSchema = z.string().trim().min(1, "Give it a name").max(40, "40 characters max");

function revalidateCategories() {
  revalidatePath("/admin/leads");
  revalidatePath("/admin/previews/[id]", "page");
  revalidatePath("/admin/previews/new");
}

/** Names are unique ignoring case: "Healthcare" and "healthcare" are the same category. */
async function nameTaken(name: string, exceptId?: string): Promise<boolean> {
  const clash = await prisma.leadCategory.findFirst({
    where: { name: { equals: name, mode: "insensitive" }, ...(exceptId ? { NOT: { id: exceptId } } : {}) },
    select: { id: true },
  });
  return clash !== null;
}

export async function createCategory(rawName: unknown): Promise<CategoryResult> {
  const session = await requireAdmin();
  const parsed = categoryNameSchema.safeParse(rawName);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Give it a name" };
  if (await nameTaken(parsed.data)) return { ok: false, error: "That category already exists." };
  const created = await prisma.leadCategory.create({ data: { name: parsed.data }, select: { id: true } });
  revalidateCategories();
  await audit(session.user, "category.created", { type: "category", id: created.id, summary: parsed.data });
  return { ok: true, id: created.id };
}

export async function renameCategory(id: string, rawName: unknown): Promise<CategoryResult> {
  const session = await requireAdmin();
  if (!idSchema.safeParse(id).success) return { ok: false, error: INVALID_REQUEST };
  const parsed = categoryNameSchema.safeParse(rawName);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Give it a name" };
  if (await nameTaken(parsed.data, id)) return { ok: false, error: "That category already exists." };
  const updated = await prisma.leadCategory.updateMany({ where: { id }, data: { name: parsed.data } });
  if (updated.count === 0) return { ok: false, error: "This category no longer exists." };
  revalidateCategories();
  await audit(session.user, "category.renamed", { type: "category", id, summary: parsed.data });
  return { ok: true, id };
}

/** Leads filed under it become uncategorised (the relation sets their category to null). */
export async function deleteCategory(id: string): Promise<CategoryResult> {
  const session = await requireAdmin();
  if (!idSchema.safeParse(id).success) return { ok: false, error: INVALID_REQUEST };
  const existing = await prisma.leadCategory.findUnique({ where: { id }, select: { name: true } });
  const deleted = await prisma.leadCategory.deleteMany({ where: { id } });
  if (deleted.count === 0) return { ok: false, error: "This category no longer exists." };
  revalidateCategories();
  await audit(session.user, "category.deleted", { type: "category", id, summary: existing?.name });
  return { ok: true, id };
}

/** The shell's Sign out. Open to any signed-in user, including one still on a temporary password. */
export async function signOutAction() {
  const session = await requireSession();
  await audit(session.user, "auth.signed_out");
  await auth.api.signOut({ headers: await headers() });
  redirect("/admin/login");
}
