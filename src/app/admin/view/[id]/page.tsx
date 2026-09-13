import Link from "next/link";
import { notFound } from "next/navigation";
import PreviewPage from "@/components/preview/preview-page";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { toPreviewModel } from "@/lib/preview-model";

export const dynamic = "force-dynamic";

/** Full-bleed render of any preview, drafts included, for admins. Never tracked. */
export default async function AdminViewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const preview = await prisma.preview.findUnique({ where: { id } });
  if (!preview) notFound();

  return (
    <>
      <div className="flex items-center justify-between gap-4 bg-ev-btn px-4 py-2 font-sans text-[12.5px] text-ev-btn-fg">
        <span>
          Admin preview · {preview.status === "PUBLISHED" ? "Published" : "Draft — not public"} · opens here aren&rsquo;t counted
        </span>
        <Link href={`/admin/previews/${preview.id}`} className="underline underline-offset-2">
          Back to editing
        </Link>
      </div>
      <PreviewPage model={toPreviewModel(preview)} track={false} />
    </>
  );
}
