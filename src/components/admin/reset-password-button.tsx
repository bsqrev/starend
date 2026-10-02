"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy } from "lucide-react";
import { resetAdminPassword } from "@/app/admin/(portal)/admins/actions";
import { Dialog, DialogActions, DialogContent, DialogDescription, DialogTitle } from "@/components/evacor-ui/dialog";
import { Input } from "@/components/evacor-ui/input";
import { BusyButton } from "./busy-button";
import { attempt } from "@/lib/attempt";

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
      const result = await attempt(() => resetAdminPassword(userId));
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
      <BusyButton variant="secondary" size="sm" loading={pending} onClick={reset}>
        Reset password
      </BusyButton>
      {error && (
        <p role="alert" className="m-0 mt-1.5 text-[13px] font-medium text-ind-crimson-b">
          {error}
        </p>
      )}

      <Dialog
        open={issued !== null}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <DialogContent className="text-left">
          <DialogTitle>Temporary password for {issued?.email}</DialogTitle>
          <DialogDescription>
            Shown only once. Send it to them privately, not in a group chat. They&rsquo;ll choose their own password right
            after signing in.
          </DialogDescription>
          <Input
            readOnly
            value={issued?.password ?? ""}
            aria-label="Temporary password"
            className="mt-4"
            inputClassName="font-mono"
            onFocus={(event) => event.currentTarget.select()}
          />
          <DialogActions>
            <BusyButton variant="secondary" size="sm" onClick={copy} autoFocus>
              {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
            </BusyButton>
            <BusyButton size="sm" onClick={close}>
              Done
            </BusyButton>
          </DialogActions>
        </DialogContent>
      </Dialog>
    </>
  );
}
