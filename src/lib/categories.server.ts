import "server-only";
import type { CategoryOption } from "@/components/admin/category-field";
import { prisma } from "./prisma";

/** Every category with how many leads are filed under it, A to Z. */
export async function listCategories(): Promise<CategoryOption[]> {
  const rows = await prisma.leadCategory.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, _count: { select: { previews: true } } },
  });
  return rows.map((row) => ({ id: row.id, name: row.name, leads: row._count.previews }));
}
