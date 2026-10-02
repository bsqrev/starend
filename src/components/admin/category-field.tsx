"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, Trash2 } from "lucide-react";
import { Controller, type Control } from "react-hook-form";
import { createCategory, deleteCategory, renameCategory, type CategoryResult } from "@/app/admin/actions";
import { buttonVariants } from "@/components/evacor-ui/button";
import { cn } from "@/components/evacor-ui/cn";
import { Dialog, DialogActions, DialogClose, DialogContent, DialogTitle } from "@/components/evacor-ui/dialog";
import { Input } from "@/components/evacor-ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/evacor-ui/select";
import type { PreviewInput } from "@/lib/validation/preview";
import { BusyButton } from "./busy-button";
import { attempt } from "@/lib/attempt";

export type CategoryOption = { id: string; name: string; leads: number };

/** Stands for "no category" in the select, which has no empty value of its own. */
const NONE = "__none";

function CategoryRow({ category, onDeleted, run }: { category: CategoryOption; onDeleted: (id: string) => void; run: (work: () => Promise<CategoryResult>, after?: () => void) => void }) {
  const [name, setName] = useState(category.name);
  const changed = name.trim() !== category.name;
  const save = () => {
    if (changed) run(() => renameCategory(category.id, name));
  };
  return (
    <li className="flex items-center gap-2">
      <Input
        aria-label={`Rename ${category.name}`}
        className="min-w-0 flex-1"
        value={name}
        maxLength={40}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            save();
          }
          if (e.key === "Escape") setName(category.name);
        }}
      />
      <BusyButton type="button" variant="secondary" size="sm" aria-label={`Save name for ${category.name}`} disabled={!changed} onClick={save}>
        <Check />
      </BusyButton>
      <BusyButton
        type="button"
        variant="ghost"
        size="sm"
        aria-label={`Delete ${category.name}`}
        onClick={() => {
          const used = category.leads;
          const question =
            used > 0
              ? `Delete “${category.name}”? ${used} ${used === 1 ? "lead is" : "leads are"} filed under it and will have no category.`
              : `Delete “${category.name}”?`;
          if (window.confirm(question)) run(() => deleteCategory(category.id), () => onDeleted(category.id));
        }}
      >
        <Trash2 />
      </BusyButton>
    </li>
  );
}

/** The category dropdown, with a dialog to add, rename and delete the categories themselves. Those save at once; the choice saves with the lead. */
export default function CategoryField({
  control,
  categories,
  onDeleted,
  error,
}: {
  control: Control<PreviewInput>;
  categories: CategoryOption[];
  /** A category the form had selected was deleted. */
  onDeleted: (id: string) => void;
  error?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState("");
  const [pending, startTransition] = useTransition();
  const [problem, setProblem] = useState<string | null>(null);

  const run = (work: () => Promise<CategoryResult>, after?: () => void) => {
    setProblem(null);
    startTransition(async () => {
      const result = await attempt(work);
      if (!result.ok) {
        setProblem(result.error);
        return;
      }
      after?.();
      router.refresh();
    });
  };

  const items = [{ value: NONE, label: "No category" }, ...categories.map((c) => ({ value: c.id, label: c.name }))];

  return (
    <>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <Controller
            control={control}
            name="categoryId"
            render={({ field }) => (
              <Select
                value={categories.some((c) => c.id === field.value) ? field.value : NONE}
                onValueChange={(value) => field.onChange(value === NONE ? "" : value)}
                items={items}
              >
                <SelectTrigger id="categoryId" aria-invalid={!!error}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {items.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>
        <button type="button" className={cn(buttonVariants({ variant: "secondary" }), "h-[46px] shrink-0 whitespace-nowrap py-0")} onClick={() => setOpen(true)}>
          Edit list
        </button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Categories</DialogTitle>
          <div className="mt-4 flex flex-col gap-3">
            {categories.length > 0 && (
              <ul className="m-0 flex max-h-[320px] list-none flex-col gap-2 overflow-y-auto p-0">
                {categories.map((category) => (
                  <CategoryRow key={`${category.id}:${category.name}`} category={category} run={run} onDeleted={onDeleted} />
                ))}
              </ul>
            )}
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!adding.trim()) return;
                run(() => createCategory(adding), () => setAdding(""));
              }}
            >
              <Input aria-label="New category" className="min-w-0 flex-1" value={adding} maxLength={40} onChange={(e) => setAdding(e.target.value)} />
              <BusyButton type="submit" variant="secondary" size="sm" loading={pending} disabled={!adding.trim()}>
                <Plus /> Add
              </BusyButton>
            </form>
            {problem && (
              <p role="alert" className="m-0 text-[13px] font-medium text-ind-crimson-b">
                {problem}
              </p>
            )}
          </div>
          <DialogActions>
            <DialogClose render={<BusyButton type="button" size="sm" variant="secondary" />}>Done</DialogClose>
          </DialogActions>
        </DialogContent>
      </Dialog>
    </>
  );
}
