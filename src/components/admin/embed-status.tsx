"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { recheckEmbeds } from "@/app/admin/actions";
import { Status } from "@/components/evacor-ui/status";
import { SuitePanel } from "@/components/suite-chrome/suite-page";
import { BusyButton } from "./busy-button";
import { attempt } from "@/lib/attempt";

type Side = {
  label: string;
  url: string;
  frameable: boolean | null;
  note: string | null;
  usingScreenshot: boolean;
};

export default function EmbedStatus({ id, sides, checkedAt }: { id: string; sides: Side[]; checkedAt: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <SuitePanel title="Embedding">
      <ul className="m-0 flex list-none flex-col gap-3 p-0 text-[13px]">
        {sides.map((side) => (
          <li key={side.label}>
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-t1">{side.label}</span>
              {side.frameable === null ? (
                <Status>Not checked</Status>
              ) : side.frameable ? (
                <Status tone="mint">Can be embedded</Status>
              ) : (
                // Blocked is only a problem when nothing stands in for it (no screenshot on their side).
                <Status tone={side.usingScreenshot ? "slate" : "crimson"}>Blocked</Status>
              )}
            </div>
            {side.frameable === false && (
              <p className="m-0 mt-1 text-[13px] text-t-meta">
                {side.note}
                {side.usingScreenshot
                  ? ". The left side uses a screenshot, so this is fine."
                  : side.label === "Our rebuild"
                    ? ". Remove that header from the rebuild project."
                    : ". Switch the left side to a screenshot."}
              </p>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-solid border-bd-rule pt-4">
        <span className="text-[13px] text-t-meta">Checked {checkedAt}</span>
        <BusyButton
          variant="secondary"
          size="sm"
          loading={pending}
          onClick={() => {
            setError(null);
            startTransition(async () => {
              const result = await attempt(() => recheckEmbeds(id));
              if (!result.ok) setError(result.error);
              else router.refresh();
            });
          }}
        >
          Re-check
        </BusyButton>
      </div>
      {error && (
        <p role="alert" className="m-0 mt-3 text-[13px] font-medium text-ind-crimson-b">
          {error}
        </p>
      )}
    </SuitePanel>
  );
}
