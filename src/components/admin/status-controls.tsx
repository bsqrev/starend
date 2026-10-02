"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, ExternalLink } from "lucide-react";
import { deletePreview, setPreviewStatus } from "@/app/admin/actions";
import { buttonVariants } from "@/components/evacor-ui/button";
import { cn } from "@/components/evacor-ui/cn";
import { Status } from "@/components/evacor-ui/status";
import { SuitePanel } from "@/components/suite-chrome/suite-page";
import { BusyButton } from "./busy-button";
import { attempt } from "@/lib/attempt";

type Props = { id: string; published: boolean; publicUrl: string; publishedAt: string };

export default function StatusControls({ id, published, publicUrl, publishedAt }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function run(action: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError(null);
    startTransition(async () => {
      const result = await attempt(action);
      if (!result.ok) {
        setError(result.error ?? "Something went wrong.");
        return;
      }
      if (after) after();
      else router.refresh();
    });
  }

  async function copyLink() {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <SuitePanel title="Status" meta={published ? <Status tone="sky">Live</Status> : <Status>Draft</Status>}>
      <div className="flex flex-col gap-4">
        <div>
          <p className="m-0 font-mono text-[13px] break-all text-t-body">{publicUrl}</p>
          <p className="m-0 mt-1 text-[13px] text-t-meta">
            {published ? `Published ${publishedAt}. Anyone with the link can open it.` : "Not public. The link returns “not found” until you publish."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {published ? (
            <BusyButton variant="secondary" size="sm" loading={pending} onClick={() => run(() => setPreviewStatus(id, "DRAFT"))}>
              Unpublish
            </BusyButton>
          ) : (
            <BusyButton size="sm" loading={pending} onClick={() => run(() => setPreviewStatus(id, "PUBLISHED"))}>
              Publish
            </BusyButton>
          )}
          <BusyButton variant="secondary" size="sm" onClick={copyLink}>
            {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy link"}
          </BusyButton>
          <Link
            href={`/admin/view/${id}`}
            target="_blank"
            className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "[&_svg]:size-4 [&_svg]:shrink-0")}
          >
            <ExternalLink /> Preview
          </Link>
        </div>

        {error && (
          <p role="alert" className="m-0 text-[13px] font-medium text-ind-crimson-b">
            {error}
          </p>
        )}

        <div className="border-t border-solid border-bd-rule pt-4">
          <BusyButton
            variant="secondary"
            size="sm"
            disabled={pending}
            onClick={() => {
              if (!window.confirm("Delete this lead and its visit history? Its link stops working. This can't be undone.")) return;
              run(() => deletePreview(id), () => router.replace("/admin/leads"));
            }}
          >
            Delete lead
          </BusyButton>
        </div>
      </div>
    </SuitePanel>
  );
}
