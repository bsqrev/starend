"use client";

import { useEffect } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-[12.5px] text-ev-danger">{message}</p>;
}

export const selectClass =
  "flex h-10 w-full rounded-[3px] border border-ev-input bg-ev-subtle px-2.5 text-[14px] text-ev-fg outline-none transition-colors focus:border-ev-fg focus:bg-ev-surface";

/** Move up / move down / remove for one entry in a list. */
export function ItemActions({
  index,
  count,
  noun,
  onMove,
  onRemove,
}: {
  index: number;
  count: number;
  noun: string;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <div className="flex items-center gap-0.5">
      <Button type="button" variant="ghost" size="sm" aria-label={`Move ${noun} ${index + 1} up`} disabled={index === 0} onClick={() => onMove(index, index - 1)}>
        <ArrowUp />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={`Move ${noun} ${index + 1} down`}
        disabled={index === count - 1}
        onClick={() => onMove(index, index + 1)}
      >
        <ArrowDown />
      </Button>
      <Button type="button" variant="ghost" size="sm" aria-label={`Remove ${noun} ${index + 1}`} onClick={() => onRemove(index)}>
        <Trash2 />
      </Button>
    </div>
  );
}

/** Warns before leaving the page with unsaved edits. */
export function useUnsavedChangesWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);
}

/** The save row, pinned to the bottom of the viewport while the form is on screen. */
export function SaveBar({
  dirty,
  pending,
  label,
  status,
  className,
}: {
  dirty: boolean;
  pending: boolean;
  label: string;
  status: { kind: "error" | "success"; text: string } | null;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "sticky bottom-0 z-20 -mx-1 flex flex-wrap items-center gap-3 rounded-t-[8px] border border-b-0 border-ev-panel bg-ev-surface/95 px-4 py-3 shadow-[0_-8px_24px_-16px_rgba(0,0,0,0.25)] backdrop-blur",
        className,
      )}
    >
      <Button type="submit" size="lg" loading={pending}>
        {label}
      </Button>
      {status ? (
        <p
          role={status.kind === "error" ? "alert" : "status"}
          className={status.kind === "error" ? "text-[13px] text-ev-danger" : "text-[13px] text-ev-success"}
        >
          {status.text}
        </p>
      ) : (
        <p className="text-[13px] text-ev-muted">{dirty ? "Unsaved changes" : "All changes saved"}</p>
      )}
    </div>
  );
}
