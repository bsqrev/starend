"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy } from "lucide-react";
import { resetAdminPassword } from "@/app/admin/(portal)/admins/actions";
import { Button } from "@/components/ui/button";

export default function ResetPasswordButton({ userId, email }: { userId: string; email: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [issued, setIssued] = useState<{ email: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);

  function reset() {
    const confirmed = window.confirm(
      `Reset the password for ${email}?\n\nThey'll be signed out everywhere and need the temporary password you'll get next.`,
    );
    if (!confirmed) return;

    setError(null);
    startTransition(async () => {
      const result = await resetAdminPassword(userId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setIssued({ email: result.email, password: result.temporaryPassword });
    });
  }

  async function copy() {
    if (!issued) return;
    await navigator.clipboard.writeText(issued.password);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function close() {
    // Drop the password from memory as soon as the dialog closes.
    setIssued(null);
    setCopied(false);
    router.refresh();
  }

  return (
    <>
      <Button variant="outline" size="sm" loading={pending} onClick={reset}>
        Reset password
      </Button>
      {error && (
        <p role="alert" className="mt-1.5 text-[12.5px] text-ev-danger">
          {error}
        </p>
      )}

      {issued && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 px-4 text-left sm:px-6" onClick={close}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="temporary-password-title"
            className="w-full max-w-md rounded-[8px] border border-ev-panel bg-ev-surface p-6 shadow-[0_2px_8px_rgba(0,0,0,0.14)]"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="temporary-password-title" className="text-[16px] font-medium tracking-[-0.01em] text-ev-fg">
              Temporary password for {issued.email}
            </h2>
            <p className="mt-1.5 text-[13px] text-ev-muted">
              Shown only once. Send it to them privately — not in a group chat. They&rsquo;ll choose their own password
              right after signing in.
            </p>
            <div className="mt-4 flex flex-col items-stretch gap-2 min-[420px]:flex-row">
              <code className="flex flex-1 items-center break-all rounded-[3px] border border-ev-input bg-ev-subtle px-3 py-2 font-mono text-[14px] text-ev-fg">
                {issued.password}
              </code>
              <Button variant="outline" onClick={copy} autoFocus>
                {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <div className="mt-6 flex justify-end">
              <Button onClick={close}>Done</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
