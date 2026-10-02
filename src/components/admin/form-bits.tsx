"use client";

import { useEffect, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { cn } from "@/components/evacor-ui/cn";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/evacor-ui/select";
import { SuitePanel } from "@/components/suite-chrome/suite-page";
import { BusyButton } from "./busy-button";

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="m-0 text-[13px] font-medium text-ind-crimson-b">{message}</p>;
}

export function FieldLabel({
  htmlFor,
  required,
  className,
  children,
}: {
  htmlFor: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className={cn("flex items-center gap-1 text-[13px] font-medium text-t1 select-none", className)}>
      {children}
      {required && (
        <span className="text-t-meta" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

/** One labelled field: label, the control, then its error. `hideLabel` keeps the label for screen readers only. */
export function Field({
  label,
  htmlFor,
  required,
  error,
  hideLabel,
  labelClassName,
  className,
  children,
}: {
  label: ReactNode;
  htmlFor: string;
  required?: boolean;
  error?: string;
  hideLabel?: boolean;
  /** Extra label classes, e.g. `md:sr-only` to show the label on phones only. */
  labelClassName?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <FieldLabel htmlFor={htmlFor} required={required} className={cn(hideLabel && "sr-only", labelClassName)}>
        {label}
      </FieldLabel>
      {children}
      <FieldError message={error} />
    </div>
  );
}

/**
 * A form section: a panel with the standard header, an optional description and a grid body.
 * Entries inside are separated by rules (EntryBlock), never framed again.
 */
export function FormSection({
  id,
  title,
  meta,
  description,
  action,
  bodyClassName,
  children,
}: {
  id?: string;
  title?: ReactNode;
  meta?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <SuitePanel id={id} title={title} meta={meta} action={action} className="scroll-mt-20">
      {description ? <p className="m-0 mb-4 max-w-[70ch] text-[13px] leading-normal text-t-meta">{description}</p> : null}
      <div className={cn("grid gap-4", bodyClassName)}>{children}</div>
    </SuitePanel>
  );
}

/** One entry in a repeating list: after the first, a rule above it instead of a frame. */
export function EntryBlock({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("border-t border-solid border-bd-rule pt-4 first:border-t-0 first:pt-0", className)}>{children}</div>
  );
}

/** A select wired to react-hook-form: the system's Select, value kept in the form. */
export function SelectField<T extends FieldValues>({
  control,
  name,
  id,
  options,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  id: string;
  options: { value: string; label: string }[];
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Select value={field.value as string} onValueChange={(value) => field.onChange(value)} items={options}>
          <SelectTrigger id={id}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    />
  );
}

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
      <BusyButton type="button" variant="ghost" size="sm" aria-label={`Move ${noun} ${index + 1} up`} disabled={index === 0} onClick={() => onMove(index, index - 1)}>
        <ArrowUp />
      </BusyButton>
      <BusyButton
        type="button"
        variant="ghost"
        size="sm"
        aria-label={`Move ${noun} ${index + 1} down`}
        disabled={index === count - 1}
        onClick={() => onMove(index, index + 1)}
      >
        <ArrowDown />
      </BusyButton>
      <BusyButton type="button" variant="ghost" size="sm" aria-label={`Remove ${noun} ${index + 1}`} onClick={() => onRemove(index)}>
        <Trash2 />
      </BusyButton>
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

/**
 * The save row, pinned to the bottom of the viewport while the form is on screen. It floats over
 * the content, so it is opaque (`bg-raised`). The save button is the screen's one accent.
 */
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
        "sticky bottom-0 z-20 flex flex-wrap items-center gap-3 rounded border border-solid border-bd-active bg-raised px-4 py-3",
        className,
      )}
    >
      <BusyButton type="submit" variant="accent" loading={pending}>
        {label}
      </BusyButton>
      {status ? (
        <p
          role={status.kind === "error" ? "alert" : "status"}
          className={cn("m-0 text-[13px] font-medium", status.kind === "error" ? "text-ind-crimson-b" : "text-ind-mint-b")}
        >
          {status.text}
        </p>
      ) : (
        <p className="m-0 text-[13px] text-t-muted">{dirty ? "Unsaved changes" : "All changes saved"}</p>
      )}
    </div>
  );
}
