import { SuiteEmpty } from "@/components/suite-chrome/suite-page";

/** Prospects land here for an unpublished or mistyped link, so it says nothing about what exists. */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <SuiteEmpty title="This page isn’t available" body="The link may be mistyped, or the page may have been taken down." />
    </div>
  );
}
