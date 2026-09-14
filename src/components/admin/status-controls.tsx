"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, ExternalLink } from "lucide-react";
import { deletePreview, setPreviewStatus } from "@/app/admin/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Props = { id: string; published: boolean; publicUrl: string; publishedAt: string };

export default function StatusControls({ id, published, publicUrl, publishedAt }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function run(action: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError(null);
    startTransition(async () => {
      const result = await action();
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
    <Card>
      <CardHeader>
        <CardTitle>{published ? "Live" : "Draft"}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="break-all font-mono text-[12.5px] text-ev-body">{publicUrl}</p>
          <p className="mt-1 text-[12.5px] text-ev-muted">
            {published ? `Published ${publishedAt}. Anyone with the link can open it.` : "Not public. The link returns “not found” until you publish."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {published ? (
            <Button variant="outline" size="sm" loading={pending} onClick={() => run(() => setPreviewStatus(id, "DRAFT"))}>
              Unpublish
            </Button>
          ) : (
            <Button size="sm" loading={pending} onClick={() => run(() => setPreviewStatus(id, "PUBLISHED"))}>
              Publish
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={copyLink}>
            {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy link"}
          </Button>
          <Link href={`/admin/view/${id}`} target="_blank" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <ExternalLink /> Preview
          </Link>
        </div>

        {error && (
          <p role="alert" className="text-[13px] text-ev-danger">
            {error}
          </p>
        )}

        <div className="border-t border-ev-panel pt-4">
          <Button
            variant="danger"
            size="sm"
            disabled={pending}
            onClick={() => {
              if (!window.confirm("Delete this preview and its visit history? The link stops working. This can't be undone.")) return;
              run(() => deletePreview(id), () => router.replace("/admin"));
            }}
          >
            Delete preview
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
