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
      <SuitePanel title="Shared sections">
        <p className="m-0 max-w-[70ch] text-[14px] leading-normal text-t-body">
          The sections every preview page shares: why the rebuild is better, proof, what&rsquo;s included, the process, the
          guarantee and FAQ. Edit them once here. Entries marked <b className="font-medium text-t1">Sample</b> are filler:
          they show in admin previews so you can see the layout, and never on a prospect&rsquo;s link.
        </p>
      </SuitePanel>
      <LibraryForm defaultValues={library} initialSampleCount={countSamples(library)} />
    </>
  );
}
