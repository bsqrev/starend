"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useFieldArray, useForm, type FieldPath } from "react-hook-form";
import { createPreview, updatePreview } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { slugFromName } from "@/lib/slug";
import { MAX_FINDINGS, previewInputSchema, type PreviewInput } from "@/lib/validation/preview";

type Props = ({ mode: "create" } | { mode: "edit"; id: string }) & {
  defaultValues: PreviewInput;
  /** e.g. "https://bsq.agency/web/" — shown in front of the slug field. */
  publicBase: string;
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-[12.5px] text-ev-danger">{message}</p>;
}

export default function PreviewForm(props: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  // In create mode the slug follows the company name until someone edits it.
  const [slugEdited, setSlugEdited] = useState(props.mode === "edit");

  const form = useForm<PreviewInput>({
    resolver: zodResolver(previewInputSchema),
    defaultValues: props.defaultValues,
  });
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = form;
  const findings = useFieldArray({ control: form.control, name: "findings" });
  const beforeKind = watch("beforeKind");

  const onSubmit = handleSubmit((values) => {
    setStatus(null);
    startTransition(async () => {
      const result =
        props.mode === "create" ? await createPreview(values) : await updatePreview(props.id, values);

      if (!result.ok) {
        for (const [path, message] of Object.entries(result.fieldErrors ?? {})) {
          setError(path as FieldPath<PreviewInput>, { message });
        }
        setStatus({ kind: "error", text: result.error });
        return;
      }

      if (props.mode === "create") {
        router.push(`/admin/previews/${result.id}`);
      } else {
        setStatus({ kind: "success", text: "Saved." });
        router.refresh();
      }
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Lead</CardTitle>
          <CardDescription>Who the page is for, and its link.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="company" required>
              Company
            </Label>
            <Input
              id="company"
              placeholder="Guy Muller Law"
              aria-invalid={!!errors.company}
              {...register("company", {
                onChange: (e) => {
                  if (!slugEdited) setValue("slug", slugFromName(e.target.value));
                },
              })}
            />
            <FieldError message={errors.company?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contactName" required>
              Contact name
            </Label>
            <Input id="contactName" placeholder="Guy Muller" aria-invalid={!!errors.contactName} {...register("contactName")} />
            <FieldError message={errors.contactName?.message} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="slug" required>
              Link
            </Label>
            <div className="flex items-stretch overflow-hidden rounded-[3px] border border-ev-input bg-ev-fill focus-within:border-ev-fg">
              <span className="flex items-center whitespace-nowrap px-3 font-mono text-[12.5px] text-ev-muted">
                {props.publicBase}
              </span>
              <Input
                id="slug"
                className="rounded-none border-0 font-mono text-[13px]"
                aria-invalid={!!errors.slug}
                {...register("slug", { onChange: () => setSlugEdited(true) })}
              />
            </div>
            <FieldError message={errors.slug?.message} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>The two sites</CardTitle>
          <CardDescription>Their current website shows on the left, our rebuild on the right. Both load live.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="currentUrl" required>
              Lead&rsquo;s current website
            </Label>
            <Input
              id="currentUrl"
              type="url"
              placeholder="https://guymullerlaw.com/"
              aria-invalid={!!errors.currentUrl}
              {...register("currentUrl")}
            />
            <FieldError message={errors.currentUrl?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rebuildUrl" required>
              Our rebuild (Vercel)
            </Label>
            <Input
              id="rebuildUrl"
              type="url"
              placeholder="https://guymullerlaw.vercel.app/"
              aria-invalid={!!errors.rebuildUrl}
              {...register("rebuildUrl")}
            />
            <FieldError message={errors.rebuildUrl?.message} />
          </div>
          <fieldset className="space-y-2">
            <legend className="text-[13px] font-medium">Left side shows</legend>
            <div className="flex flex-wrap gap-4 text-[13.5px]">
              <label className="flex items-center gap-2">
                <input type="radio" value="LIVE" className="accent-ev-fg" {...register("beforeKind")} />
                Their live site
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" value="IMAGE" className="accent-ev-fg" {...register("beforeKind")} />
                A screenshot (when their site blocks embedding)
              </label>
            </div>
          </fieldset>
          {beforeKind === "IMAGE" && (
            <div className="space-y-1.5">
              <Label htmlFor="beforeImageUrl" required>
                Screenshot URL
              </Label>
              <Input
                id="beforeImageUrl"
                type="url"
                placeholder="https://…/full-page-screenshot.png"
                aria-invalid={!!errors.beforeImageUrl}
                {...register("beforeImageUrl")}
              />
              <FieldError message={errors.beforeImageUrl?.message} />
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pitch</CardTitle>
          <CardDescription>
            Wrap the second half of the headline in &lt;em&gt;…&lt;/em&gt; to mute it. Every claim must be true of their
            site today — see docs/NEW-PREVIEW.md.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="headline">Headline</Label>
            <Input
              id="headline"
              placeholder="You argue cases for a living. <em>The website should too.</em>"
              aria-invalid={!!errors.headline}
              {...register("headline")}
            />
            <FieldError message={errors.headline?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lede">Intro paragraph</Label>
            <Textarea id="lede" rows={4} aria-invalid={!!errors.lede} {...register("lede")} />
            <FieldError message={errors.lede?.message} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="turnaround" required>
                Turnaround
              </Label>
              <Input id="turnaround" aria-invalid={!!errors.turnaround} {...register("turnaround")} />
              <FieldError message={errors.turnaround?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="calLink" required>
                Booking link
              </Label>
              <Input id="calLink" type="url" aria-invalid={!!errors.calLink} {...register("calLink")} />
              <FieldError message={errors.calLink?.message} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex items-start justify-between gap-4">
          <div>
            <CardTitle>Findings</CardTitle>
            <CardDescription>Measured problems on their site. Four works best; up to {MAX_FINDINGS}.</CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={findings.fields.length >= MAX_FINDINGS}
            onClick={() => findings.append({ metric: "", label: "", detail: "" })}
          >
            <Plus /> Add finding
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {findings.fields.length === 0 && (
            <p className="text-[13px] text-ev-muted">No findings yet. The section is hidden on the page until you add one.</p>
          )}
          {findings.fields.map((field, index) => {
            const fieldErrors = errors.findings?.[index];
            return (
              <div key={field.id} className="rounded-[4px] border border-ev-panel p-4">
                <div className="grid gap-3 sm:grid-cols-[140px_1fr_auto]">
                  <div className="space-y-1.5">
                    <Label htmlFor={`findings.${index}.metric`}>Number</Label>
                    <Input
                      id={`findings.${index}.metric`}
                      placeholder="1 of 40"
                      aria-invalid={!!fieldErrors?.metric}
                      {...register(`findings.${index}.metric`)}
                    />
                    <FieldError message={fieldErrors?.metric?.message} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`findings.${index}.label`}>What it measures</Label>
                    <Input
                      id={`findings.${index}.label`}
                      placeholder="Pages where someone can write in"
                      aria-invalid={!!fieldErrors?.label}
                      {...register(`findings.${index}.label`)}
                    />
                    <FieldError message={fieldErrors?.label?.message} />
                  </div>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove finding ${index + 1}`}
                      onClick={() => findings.remove(index)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
                <div className="mt-3 space-y-1.5">
                  <Label htmlFor={`findings.${index}.detail`}>Detail</Label>
                  <Textarea
                    id={`findings.${index}.detail`}
                    rows={2}
                    aria-invalid={!!fieldErrors?.detail}
                    {...register(`findings.${index}.detail`)}
                  />
                  <FieldError message={fieldErrors?.detail?.message} />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" loading={pending}>
          {props.mode === "create" ? "Create draft" : "Save changes"}
        </Button>
        {status && (
          <p role={status.kind === "error" ? "alert" : "status"} className={status.kind === "error" ? "text-[13px] text-ev-danger" : "text-[13px] text-ev-success"}>
            {status.text}
          </p>
        )}
      </div>
    </form>
  );
}
