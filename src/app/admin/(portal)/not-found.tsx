import { SuiteEmpty } from "@/components/suite-chrome/suite-page";
import { buttonVariants } from "@/components/evacor-ui/button";
import Link from "next/link";

/** A lead or page that doesn't exist, drawn inside the portal shell. */
export default function PortalNotFound() {
  return (
    <div className="flex min-h-[60vh] flex-1 flex-col">
      <SuiteEmpty
        title="This page isn’t available"
        body="It may have been deleted, or the link is mistyped."
        action={
          <Link className={buttonVariants({ variant: "secondary", size: "sm" })} href="/admin/leads">
            Back to leads
          </Link>
        }
      />
    </div>
  );
}
