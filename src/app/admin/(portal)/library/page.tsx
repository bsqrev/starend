import LibraryForm from "@/components/admin/library-form";
import { SuitePanel } from "@/components/suite-chrome/suite-page";
import { requireAdmin } from "@/lib/auth-guard";
import { getLibrary } from "@/lib/library.server";
import { countSamples } from "@/lib/validation/library";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  await requireAdmin();
  const library = await getLibrary();

  return (
    <>
      <SuitePanel title="Library">
        <p className="m-0 max-w-[70ch] text-[14px] leading-normal text-t-body">
          Everything reusable, in five categories. <b className="font-medium text-t1">Findings</b> is the audit catalogue you copy
          from when writing a lead&rsquo;s audit. <b className="font-medium text-t1">Why the rebuild</b>,{" "}
          <b className="font-medium text-t1">Proof</b>, <b className="font-medium text-t1">Offer</b> and{" "}
          <b className="font-medium text-t1">Questions</b> are shared by every preview page: edit them once here. Entries marked{" "}
          <b className="font-medium text-t1">Sample</b> are drafts: they show in admin previews so you can see the layout, and never
          on a prospect&rsquo;s link until you untick Sample.
        </p>
      </SuitePanel>
      <LibraryForm defaultValues={library} initialSampleCount={countSamples(library)} />
    </>
  );
}
