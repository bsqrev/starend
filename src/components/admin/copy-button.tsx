"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Textarea } from "@/components/evacor-ui/textarea";
import { BusyButton } from "./busy-button";

export default function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <BusyButton
      variant="secondary"
      size="sm"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? <Check /> : <Copy />} {copied ? "Copied" : label}
    </BusyButton>
  );
}

/** A read-only snippet that selects itself on focus, with its copy button underneath. */
export function CopyField({ text, label = "Copy" }: { text: string; label?: string }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <Textarea
        readOnly
        rows={3}
        value={text}
        aria-label="Snippet"
        className="w-full"
        textareaClassName="font-mono break-all"
        onFocus={(event) => event.currentTarget.select()}
      />
      <CopyButton text={text} label={label} />
    </div>
  );
}
