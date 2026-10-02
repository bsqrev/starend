"use client";

import { useEffect } from "react";
import { Button } from "@/components/evacor-ui/button";
import { SuiteEmpty } from "@/components/suite-chrome/suite-page";

/**
 * What an unhandled render or server error shows. The error itself is never printed (it can hold
 * internals); the digest is, so a report can be matched to the server log line Next.js writes for it.
 */
export default function ErrorState({
  error,
  reset,
  home,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  home: { href: string; label: string };
}) {
  useEffect(() => {
    console.error("[ui] unhandled error", error.digest ?? "", error.message);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-1 flex-col">
      <SuiteEmpty
        title="Something went wrong"
        body={
          <>
            It wasn’t your fault. Try again, and if it keeps happening, tell us what you were doing.
            {error.digest ? <span className="mt-2 block">Reference: {error.digest}</span> : null}
          </>
        }
        action={
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button variant="secondary" size="sm" onClick={reset}>
              Try again
            </Button>
            <a className="ev-btn ev-btn--secondary ev-btn--sm" href={home.href}>
              {home.label}
            </a>
          </div>
        }
      />
    </div>
  );
}
