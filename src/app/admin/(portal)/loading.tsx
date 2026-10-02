import { Skeleton } from "@/components/evacor-ui/skeleton";

/** Shown while the next admin page is being read from the database; the shell stays put. */
export default function PortalLoading() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label="Loading">
      <Skeleton className="h-[160px] w-full" />
      <Skeleton className="h-[280px] w-full" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
