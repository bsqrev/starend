"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ListPlus, Plus } from "lucide-react";
import { useFieldArray, useForm, type FieldPath } from "react-hook-form";
import { createPreview, updatePreview } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { compareRow } from "@/lib/scorecard";
import { slugFromName } from "@/lib/slug";
import {
  MAX_FINDINGS,
  MAX_SCORECARD_ROWS,
  parseColors,
  previewInputSchema,
  STANDARD_SCORECARD_ROWS,
  type PreviewInput,
} from "@/lib/validation/preview";
import { FieldError, ItemActions, SaveBar, selectClass, useUnsavedChangesWarning } from "./form-bits";

type Props = ({ mode: "create" } | { mode: "edit"; id: string }) & {
  defaultValues: PreviewInput;
  /** e.g. "https://bsq.agency/web/", shown in front of the slug field. */
  publicBase: string;
};

const PARTS = [
  { id: "lead", label: "Lead" },
  { id: "sites", label: "Sites" },
  { id: "intro", label: "Intro" },
  { id: "scorecard", label: "Scorecard" },
  { id: "findings", label: "Findings" },
  { id: "brand", label: "Brand" },
  { id: "booking", label: "Booking" },
] as const;

function Swatches({ value }: { value: string }) {
  const colors = parseColors(value) ?? [];
  if (!colors.length) return null;
  return (
    <div className="flex gap-1.5">
      {colors.map((color) => (
        <span key={color} title={color} className="h-6 w-6 rounded-[3px] border border-ev-panel" style={{ backgroundColor: color }} />
      ))}
    </div>
  );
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
    reset,
    formState: { errors, isDirty },
  } = form;
  const findings = useFieldArray({ control: form.control, name: "findings" });
  const scorecard = useFieldArray({ control: form.control, name: "scorecard" });
  const beforeKind = watch("beforeKind");
  const scorecardValues = watch("scorecard");
  const brand = watch("brand");

  useUnsavedChangesWarning(isDirty && !pending);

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
        reset(values);
        router.push(`/admin/previews/${result.id}`);
      } else {
        reset(values);
        setStatus({ kind: "success", text: "Saved." });
        router.refresh();
      }
    });
  }, () => setStatus({ kind: "error", text: "Check the highlighted fields." }));

  const addStandardRows = () => {
    const existing = new Set(scorecardValues.map((row) => row.label));
    const room = MAX_SCORECARD_ROWS - scorecard.fields.length;
    scorecard.append(STANDARD_SCORECARD_ROWS.filter((row) => !existing.has(row.label)).slice(0, room));
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      {props.mode === "edit" && (
        <nav aria-label="Form sections" className="flex flex-wrap gap-1 text-[13px]">
          {PARTS.map((part) => (
            <a key={part.id} href={`#form-${part.id}`} className="rounded-[3px] border border-ev-panel bg-ev-surface px-2.5 py-1 text-ev-muted hover:border-ev-fg hover:text-ev-fg">
              {part.label}
            </a>
          ))}
        </nav>
      )}

      <Card id="form-lead" className="scroll-mt-6">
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
              <span className="hidden items-center whitespace-nowrap px-3 font-mono text-[12.5px] text-ev-muted sm:flex">
                {props.publicBase}
              </span>
              <span className="flex items-center pl-3 font-mono text-[12.5px] text-ev-muted sm:hidden" title={props.publicBase}>
                /web/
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

      <Card id="form-sites" className="scroll-mt-6">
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

      <Card id="form-intro" className="scroll-mt-6">
        <CardHeader>
          <CardTitle>Intro</CardTitle>
          <CardDescription>
            The first thing they read. Wrap the second half of the headline in &lt;em&gt;…&lt;/em&gt; to mute it. Every
            claim must be true of their site today. See docs/NEW-PREVIEW.md.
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
        </CardContent>
      </Card>

      <Card id="form-scorecard" className="scroll-mt-6">
        <CardHeader className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle>Scorecard</CardTitle>
            <CardDescription className="max-w-xl">
              The same test on both sites, the same day, with PageSpeed Insights or Lighthouse on mobile. The three biggest wins
              also show beside the headline. Up to {MAX_SCORECARD_ROWS} rows.
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" disabled={scorecard.fields.length >= MAX_SCORECARD_ROWS} onClick={addStandardRows}>
              <ListPlus /> Standard rows
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={scorecard.fields.length >= MAX_SCORECARD_ROWS}
              onClick={() => scorecard.append({ label: "", theirs: "", ours: "", better: "lower" })}
            >
              <Plus /> Add row
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {scorecard.fields.length === 0 ? (
            <p className="text-[13px] text-ev-muted">No rows yet. The section is hidden on the page until you add one.</p>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="scorecardNote" required>
                  How and when you measured
                </Label>
                <Input
                  id="scorecardNote"
                  placeholder="PageSpeed Insights, mobile, 14 Sep 2026"
                  aria-invalid={!!errors.scorecardNote}
                  {...register("scorecardNote")}
                />
                <FieldError message={errors.scorecardNote?.message} />
              </div>
              <div className="hidden grid-cols-[minmax(0,1fr)_96px_96px_120px_112px] gap-3 text-[11px] font-medium uppercase tracking-[0.12em] text-ev-muted md:grid">
                <span>Metric</span>
                <span>Their site</span>
                <span>Rebuild</span>
                <span>Better when</span>
                <span />
              </div>
              {scorecard.fields.map((field, index) => {
                const rowErrors = errors.scorecard?.[index];
                const row = scorecardValues[index];
                const view = row?.theirs && row?.ours ? compareRow(row.theirs, row.ours, row.better) : null;
                return (
                  <div key={field.id} className="rounded-[4px] border border-ev-panel p-3 md:border-0 md:p-0">
                    <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_96px_96px_120px_112px] md:items-start">
                      <div className="space-y-1">
                        <Label htmlFor={`scorecard.${index}.label`} className="md:sr-only">
                          Metric
                        </Label>
                        <Input id={`scorecard.${index}.label`} placeholder="Largest content on a phone" aria-invalid={!!rowErrors?.label} {...register(`scorecard.${index}.label`)} />
                        <FieldError message={rowErrors?.label?.message} />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`scorecard.${index}.theirs`} className="md:sr-only">
                          Their site
                        </Label>
                        <Input id={`scorecard.${index}.theirs`} placeholder="2.7s" aria-invalid={!!rowErrors?.theirs} {...register(`scorecard.${index}.theirs`)} />
                        <FieldError message={rowErrors?.theirs?.message} />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`scorecard.${index}.ours`} className="md:sr-only">
                          Rebuild
                        </Label>
                        <Input id={`scorecard.${index}.ours`} placeholder="0.8s" aria-invalid={!!rowErrors?.ours} {...register(`scorecard.${index}.ours`)} />
                        <FieldError message={rowErrors?.ours?.message} />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`scorecard.${index}.better`} className="md:sr-only">
                          Better when
                        </Label>
                        <select id={`scorecard.${index}.better`} className={selectClass} {...register(`scorecard.${index}.better`)}>
                          <option value="lower">Lower</option>
                          <option value="higher">Higher</option>
                        </select>
                      </div>
                      <ItemActions index={index} count={scorecard.fields.length} noun="row" onMove={scorecard.move} onRemove={scorecard.remove} />
                    </div>
                    {view && (
                      <p
                        className={`mt-1.5 text-[12.5px] ${
                          view.oursWins === true ? "text-ev-success" : view.oursWins === false ? "text-ev-danger" : "text-ev-muted"
                        }`}
                      >
                        {view.oursWins === true && `Rebuild wins${view.delta ? ` (${view.delta})` : ""}`}
                        {view.oursWins === false && "Their site wins this one. Fix the rebuild or remove the row."}
                        {view.oursWins === null && (view.theirsPct === null ? "Couldn't read a number, so no bars or change will show." : "A tie, so no change will show.")}
                      </p>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </CardContent>
      </Card>

      <Card id="form-findings" className="scroll-mt-6">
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
                    <ItemActions index={index} count={findings.fields.length} noun="finding" onMove={findings.move} onRemove={findings.remove} />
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

      <Card id="form-brand" className="scroll-mt-6">
        <CardHeader>
          <CardTitle>Brand</CardTitle>
          <CardDescription>
            Their palette and type next to the rebuild&rsquo;s, under &ldquo;Why the rebuild&rdquo;. Sample colours from
            the live sites (DevTools or a colour picker). Leave empty to hide.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="brand.theirColors">Their colours</Label>
            <Input id="brand.theirColors" placeholder="#1f3a5f, #c9a227, #ffffff" className="font-mono text-[13px]" aria-invalid={!!errors.brand?.theirColors} {...register("brand.theirColors")} />
            <Swatches value={brand.theirColors} />
            <FieldError message={errors.brand?.theirColors?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="brand.ourColors">Rebuild colours</Label>
            <Input id="brand.ourColors" placeholder="#0b1f33, #d4af37, #f7f6f2" className="font-mono text-[13px]" aria-invalid={!!errors.brand?.ourColors} {...register("brand.ourColors")} />
            <Swatches value={brand.ourColors} />
            <FieldError message={errors.brand?.ourColors?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="brand.theirFont">Their typefaces</Label>
            <Input id="brand.theirFont" placeholder="Five typefaces incl. Oswald, Lato" aria-invalid={!!errors.brand?.theirFont} {...register("brand.theirFont")} />
            <FieldError message={errors.brand?.theirFont?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="brand.ourFont">Rebuild typefaces</Label>
            <Input id="brand.ourFont" placeholder="Inter Display" aria-invalid={!!errors.brand?.ourFont} {...register("brand.ourFont")} />
            <FieldError message={errors.brand?.ourFont?.message} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="brand.note">Note</Label>
            <Textarea id="brand.note" rows={2} aria-invalid={!!errors.brand?.note} {...register("brand.note")} />
            <FieldError message={errors.brand?.note?.message} />
          </div>
        </CardContent>
      </Card>

      <Card id="form-booking" className="scroll-mt-6">
        <CardHeader>
          <CardTitle>Booking</CardTitle>
          <CardDescription>
            Used in &ldquo;What you get&rdquo; and the final call to action. Proof, pillars, what&rsquo;s included, the
            process and FAQ are shared by every preview. Edit them in{" "}
            <Link href="/admin/library" className="text-ev-fg underline underline-offset-2">
              Library
            </Link>
            .
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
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
        </CardContent>
      </Card>

      <SaveBar dirty={isDirty} pending={pending} status={status} label={props.mode === "create" ? "Create draft" : "Save changes"} />
    </form>
  );
}
