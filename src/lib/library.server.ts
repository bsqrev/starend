import "server-only";
import { prisma } from "./prisma";
import { parseLibrary } from "./preview-model";
import type { LibraryInput } from "./validation/library";

export const LIBRARY_ID = "default";

export async function getLibrary(): Promise<LibraryInput> {
  const row = await prisma.pitchLibrary.findUnique({ where: { id: LIBRARY_ID }, select: { content: true } });
  return parseLibrary(row?.content);
}
