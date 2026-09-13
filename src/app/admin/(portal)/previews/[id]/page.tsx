import Link from "next/link";
import { notFound } from "next/navigation";
import EmbedStatus from "@/components/admin/embed-status";
import PreviewForm from "@/components/admin/preview-form";
import StatusControls from "@/components/admin/status-controls";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { toFormValues } from "@/lib/preview-model";
import { appOrigin, publicPreviewUrl } from "@/lib/public-url";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EditPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const preview = await prisma.preview.findUnique({
    where: { id },
    include: {
      views: { orderBy: { openedAt: "desc" }, take: 10 },
      _count: { select: { views: true } },
    },
  });
  if (!preview) notFound();

  const published = preview.status === "PUBLISHED";

  return (
    <>
      <Link href="/admin" className="text-[13px] text-ev-muted hover:text-ev-fg">
        ← Previews
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-[26px] font-medium tracking-[-0.03em]">{preview.company}</h1>
        <Badge variant={published ? "emphasis" : "neutral"}>{published ? "Published" : "Draft"}</Badge>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <PreviewForm
          mode="edit"
          id={preview.id}
          defaultValues={toFormValues(preview)}
          publicBase={`${appOrigin()}/web/`}
        />

        <aside className="space-y-6 lg:sticky lg:top-6">
          <StatusControls
            id={preview.id}
            published={published}
            publicUrl={publicPreviewUrl(preview.slug)}
            publishedAt={formatDateTime(preview.publishedAt)}
          />

          <EmbedStatus
            id={preview.id}
            checkedAt={formatDateTime(preview.embedCheckedAt)}
            sides={[
              { label: "Their site", url: preview.currentUrl, frameable: preview.currentFrameable, note: preview.currentEmbedNote, usingScreenshot: preview.beforeKind === "IMAGE" },
              { label: "Our rebuild", url: preview.rebuildUrl, frameable: preview.rebuildFrameable, note: preview.rebuildEmbedNote, usingScreenshot: false },
            ]}
          />

          <Card>
            <CardHeader>
              <CardTitle>
                Opens <span className="text-ev-muted">· {preview._count.views}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {preview.views.length === 0 ? (
                <p className="text-[13px] text-ev-muted">
                  {published ? "Not opened yet." : "Opens are counted once the preview is published."} Your own visits
                  while signed in aren&rsquo;t counted.
                </p>
              ) : (
                <ul className="space-y-2 text-[13px]">
                  {preview.views.map((view) => (
                    <li key={view.id} className="flex justify-between gap-3">
                      <span>{formatDateTime(view.openedAt)}</span>
                      <span className="truncate text-ev-muted" title={view.userAgent ?? undefined}>
                        {/iPhone|Android|Mobile/i.test(view.userAgent ?? "") ? "Phone" : "Desktop"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </>
  );
}
