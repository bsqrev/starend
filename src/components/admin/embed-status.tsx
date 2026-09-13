"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { recheckEmbeds } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
    <Card>
      <CardHeader>
        <CardTitle>Embedding</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="space-y-3 text-[13px]">
          {sides.map((side) => (
            <li key={side.label}>
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium">{side.label}</span>
                <span className={side.frameable === false && !side.usingScreenshot ? "text-ev-danger" : "text-ev-muted"}>
                  {side.frameable === null ? "Not checked" : side.frameable ? "Can be embedded" : "Blocked"}
                </span>
              </div>
              {side.frameable === false && (
                <p className="mt-1 text-[12.5px] text-ev-muted">
                  {side.note}
                  {side.usingScreenshot
                    ? " — the left side uses a screenshot, so this is fine."
                    : side.label === "Our rebuild"
                      ? " — remove that header from the rebuild project."
                      : " — switch the left side to a screenshot."}
                </p>
              )}
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between gap-3 border-t border-ev-panel pt-3">
          <span className="text-[12.5px] text-ev-muted">Checked {checkedAt}</span>
          <Button
            variant="outline"
            size="sm"
            loading={pending}
            onClick={() => {
              setError(null);
              startTransition(async () => {
                const result = await recheckEmbeds(id);
                if (!result.ok) setError(result.error);
                else router.refresh();
              });
            }}
          >
            Re-check
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-[13px] text-ev-danger">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
