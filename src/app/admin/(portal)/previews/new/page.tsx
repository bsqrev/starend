import Link from "next/link";
import PreviewForm from "@/components/admin/preview-form";
import { requireAdmin } from "@/lib/auth-guard";
import { appOrigin } from "@/lib/public-url";
import { EMPTY_PREVIEW_INPUT } from "@/lib/validation/preview";

export default async function NewPreviewPage() {
  await requireAdmin();

  return (
    <>
      <Link href="/admin" className="text-[13px] text-ev-muted hover:text-ev-fg">
        ← Previews
      </Link>
      <h1 className="mt-3 text-[26px] font-medium tracking-[-0.03em]">New preview</h1>
      <p className="mt-1 max-w-2xl text-[14px] text-ev-muted">
        Paste the two links. Saving checks that both sites can be embedded and creates a draft — nothing is public
        until you publish it.
      </p>
      <div className="mt-8 max-w-3xl">
        <PreviewForm mode="create" defaultValues={EMPTY_PREVIEW_INPUT} publicBase={`${appOrigin()}/web/`} />
      </div>
    </>
  );
}
