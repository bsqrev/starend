import LibraryForm from "@/components/admin/library-form";
import { requireAdmin } from "@/lib/auth-guard";
import { getLibrary } from "@/lib/library.server";
import { countSamples } from "@/lib/validation/library";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  await requireAdmin();
  const library = await getLibrary();

  return (
    <>
      <h1 className="text-[26px] font-medium tracking-[-0.03em]">Library</h1>
      <p className="mt-1 max-w-3xl text-[14px] text-ev-muted">
        The sections every preview page shares: why the rebuild is better, proof, what&rsquo;s included, the process, the
        guarantee and FAQ. Edit them once here. Entries marked <b className="font-medium text-ev-fg">Sample</b> are filler:
        they show in admin previews so you can see the layout, and never on a prospect&rsquo;s link.
      </p>
      <div className="mt-8">
        <LibraryForm defaultValues={library} initialSampleCount={countSamples(library)} />
      </div>
    </>
  );
}
