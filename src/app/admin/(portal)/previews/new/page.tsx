import Link from "next/link";
import PreviewForm from "@/components/admin/preview-form";
import { buttonVariants } from "@/components/evacor-ui/button";
import { SuitePanel } from "@/components/suite-chrome/suite-page";
import { requireAdmin } from "@/lib/auth-guard";
import { getLibrary } from "@/lib/library.server";
import { appOrigin } from "@/lib/public-url";
import { EMPTY_PREVIEW_INPUT } from "@/lib/validation/preview";

export default async function NewPreviewPage() {
  await requireAdmin();
  const library = await getLibrary();

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <SuitePanel
        title="Add a lead"
        action={
          <Link href="/admin/leads" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            Back to leads
          </Link>
        }
      >
        <p className="m-0 max-w-[70ch] text-[14px] leading-normal text-t-body">
          Just the basics: who it’s for and the two sites. Saving checks that both can be embedded and creates a draft.
          Add the intro, scorecard, findings and the rest from the lead’s page whenever you like. Nothing is public until
          you publish it.
        </p>
      </SuitePanel>
      <PreviewForm mode="create" defaultValues={EMPTY_PREVIEW_INPUT} publicBase={`${appOrigin()}/web/`} libraryFindings={library.findings} />
    </div>
  );
}
