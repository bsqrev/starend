import Link from "next/link";
import { notFound } from "next/navigation";
import PreviewPage from "@/components/preview/preview-page";
import { requireAdmin } from "@/lib/auth-guard";
import { getLibrary } from "@/lib/library.server";
import { prisma } from "@/lib/prisma";
import { toPreviewModel } from "@/lib/preview-model";

export const dynamic = "force-dynamic";

/** Full-bleed render of any preview, drafts included, for admins. Never tracked. */
export default async function AdminViewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [preview, library] = await Promise.all([prisma.preview.findUnique({ where: { id } }), getLibrary()]);
  if (!preview) notFound();

  return (
    <>
      {/* The portal's own strip over the prospect page: the monochrome button colours, no accent. */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-btn-bg px-4 py-2 font-sans text-[13px] text-btn-fg">
        <span>
          Admin preview · {preview.status === "PUBLISHED" ? "Published" : "Draft, not public"} · opens here aren&rsquo;t counted · sample Library entries show here only
        </span>
        <Link href={`/admin/previews/${preview.id}`} className="text-btn-fg underline underline-offset-2">
          Back to editing
        </Link>
      </div>
      <PreviewPage model={toPreviewModel(preview, library, { showSamples: true })} track={false} />
    </>
  );
}
