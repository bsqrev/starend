"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ListPlus, Plus } from "lucide-react";
import { Controller, useFieldArray, useForm, type FieldPath } from "react-hook-form";
import { createPreview, updatePreview } from "@/app/admin/actions";
import { buttonVariants } from "@/components/evacor-ui/button";
import { Choice, Radio, RadioGroup } from "@/components/evacor-ui/checkbox";
import { cn } from "@/components/evacor-ui/cn";
import { Input } from "@/components/evacor-ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/evacor-ui/select";
import { Textarea } from "@/components/evacor-ui/textarea";
import { formatPoints } from "@/lib/points";
import { compareRow } from "@/lib/scorecard";
import { slugFromName } from "@/lib/slug";
import {
  MAX_FINDINGS,
  MAX_POINTS,
  MAX_SCORECARD_ROWS,
  parseColors,
  previewInputSchema,
  STANDARD_SCORECARD_ROWS,
  type PreviewInput,
} from "@/lib/validation/preview";
import { FINDING_TOPIC_LABELS, type LibraryFinding } from "@/lib/validation/library";
import { BusyButton } from "./busy-button";
import {
  EntryBlock,
  Field,
  FieldError,
  FieldLabel,
  FormSection,
  ItemActions,
  SaveBar,
  SelectField,
  useUnsavedChangesWarning,
} from "./form-bits";

type Props = ({ mode: "create" } | { mode: "edit"; id: string; published: boolean }) & {
  defaultValues: PreviewInput;
  /** e.g. "https://trybsq.com/web/", shown in front of the slug field. */
  publicBase: string;
  /** The library's Findings category, to copy from. */
  libraryFindings?: LibraryFinding[];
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

const BETTER_OPTIONS = [
  { value: "lower", label: "Lower" },
  { value: "higher", label: "Higher" },
];

/** The scorecard's row columns: metric, their site, rebuild, better when, actions. */
const SCORE_COLUMNS = "md:grid-cols-[minmax(0,1fr)_96px_96px_160px_112px]";

function Swatches({ value }: { value: string }) {
  const colors = parseColors(value) ?? [];
  if (!colors.length) return null;
  return (
    <div className="flex gap-1.5">
      {colors.map((color) => (
        // The swatch shows the lead's own colour, typed in the field above: content, not a style of ours.
        <span key={color} title={color} className="size-6 rounded border border-solid border-bd-panel" style={{ backgroundColor: color }} />
      ))}
    </div>
  );
}

export default function PreviewForm(props: Props) {
  const libraryFindings = props.libraryFindings ?? [];
  const libraryOptions = libraryFindings.map((finding, i) => ({
    value: String(i),
    label: `${FINDING_TOPIC_LABELS[finding.topic]}: ${finding.label} (${formatPoints(finding.points)})`,
  }));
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
  const company = watch("company");
  const slug = watch("slug");
  const creating = props.mode === "create";
  const nameSlug = slugFromName(company);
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
    <form onSubmit={onSubmit} className="flex min-w-0 flex-col gap-4" noValidate>
      {props.mode === "edit" && (
        <nav aria-label="Form sections" className="flex flex-wrap gap-1.5">
          {PARTS.map((part) => (
            <a key={part.id} href={`#form-${part.id}`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
              {part.label}
            </a>
          ))}
        </nav>
      )}

      <FormSection id="form-lead" title="Lead" description={creating ? "Who the page is for, and its link. The link follows the company name until you change it." : "Who the page is for, and its link. All of this can be changed any time."} bodyClassName="sm:grid-cols-2">
        <Field label="Company" htmlFor="company" required error={errors.company?.message}>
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
        </Field>
        <Field label="Contact name" htmlFor="contactName" required error={errors.contactName?.message}>
          <Input id="contactName" placeholder="Guy Muller" aria-invalid={!!errors.contactName} {...register("contactName")} />
        </Field>
        <Field label="Link" htmlFor="slug" required error={errors.slug?.message} className="sm:col-span-2">
          <Input
            id="slug"
            icon={
              <>
                <span className="hidden font-mono whitespace-nowrap text-t-meta sm:inline">{props.publicBase}</span>
                <span className="font-mono text-t-meta sm:hidden" title={props.publicBase}>
                  /web/
                </span>
              </>
            }
            inputClassName="font-mono"
            aria-invalid={!!errors.slug}
            {...register("slug", { onChange: () => setSlugEdited(true) })}
          />
          {!creating && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <p className="m-0 text-[13px] text-t-meta">
                {props.mode === "edit" && props.published
                  ? "This lead is live. Changing the link stops the old one from working, so send them the new one."
                  : "Change it any time, for example to a shorter name."}
              </p>
              {slug !== nameSlug && nameSlug.length > 0 && (
                <button
                  type="button"
                  className={buttonVariants({ variant: "secondary", size: "sm" })}
                  onClick={() => setValue("slug", nameSlug, { shouldDirty: true, shouldValidate: true })}
                >
                  Use the company name ({nameSlug})
                </button>
              )}
            </div>
          )}
        </Field>
      </FormSection>

      <FormSection
        id="form-sites"
        title="The two sites"
        description="Their current website shows on the left, our rebuild on the right. Both load live."
      >
        <Field label="Lead’s current website" htmlFor="currentUrl" required error={errors.currentUrl?.message}>
          <Input
            id="currentUrl"
            type="url"
            placeholder="https://guymullerlaw.com/"
            aria-invalid={!!errors.currentUrl}
            {...register("currentUrl")}
          />
        </Field>
        <Field label="Our rebuild (Vercel)" htmlFor="rebuildUrl" required error={errors.rebuildUrl?.message}>
          <Input
            id="rebuildUrl"
            type="url"
            placeholder="https://guymullerlaw.vercel.app/"
            aria-invalid={!!errors.rebuildUrl}
            {...register("rebuildUrl")}
          />
        </Field>
        <fieldset className="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
          <legend className="mb-1 p-0 text-[13px] font-medium text-t1">Left side shows</legend>
          <Controller
            control={form.control}
            name="beforeKind"
            render={({ field }) => (
              <RadioGroup
                value={field.value}
                onValueChange={(value) => field.onChange(value)}
                aria-label="Left side shows"
                className="flex flex-wrap gap-x-5 gap-y-0"
              >
                <Choice>
                  <Radio value="LIVE" /> Their live site
                </Choice>
                <Choice>
                  <Radio value="IMAGE" /> A screenshot (when their site blocks embedding)
                </Choice>
              </RadioGroup>
            )}
          />
        </fieldset>
        {beforeKind === "IMAGE" && (
          <Field label="Screenshot URL" htmlFor="beforeImageUrl" required error={errors.beforeImageUrl?.message}>
            <Input
              id="beforeImageUrl"
              type="url"
              placeholder="https://…/full-page-screenshot.png"
              aria-invalid={!!errors.beforeImageUrl}
              {...register("beforeImageUrl")}
            />
          </Field>
        )}
      </FormSection>

      {!creating && (
      <FormSection
        id="form-intro"
        title="Intro"
        description={
          <>
            The first thing they read. Wrap the second half of the headline in &lt;em&gt;…&lt;/em&gt; to mute it. Every claim
            must be true of their site today. See docs/NEW-PREVIEW.md.
          </>
        }
      >
        <Field label="Headline" htmlFor="headline" error={errors.headline?.message}>
          <Input
            id="headline"
            placeholder="You argue cases for a living. <em>The website should too.</em>"
            aria-invalid={!!errors.headline}
            {...register("headline")}
          />
        </Field>
        <Field label="Intro paragraph" htmlFor="lede" error={errors.lede?.message}>
          <Textarea id="lede" rows={4} aria-invalid={!!errors.lede} {...register("lede")} />
        </Field>
      </FormSection>
      )}

      {!creating && (
      <FormSection
        id="form-scorecard"
        title="Scorecard"
        description={`The same test on both sites, the same day, with PageSpeed Insights or Lighthouse on mobile. The three biggest wins also show beside the headline. Up to ${MAX_SCORECARD_ROWS} rows.`}
        action={
          <>
            <BusyButton type="button" variant="secondary" size="sm" disabled={scorecard.fields.length >= MAX_SCORECARD_ROWS} onClick={addStandardRows}>
              <ListPlus /> Standard rows
            </BusyButton>
            <BusyButton
              type="button"
              variant="secondary"
              size="sm"
              disabled={scorecard.fields.length >= MAX_SCORECARD_ROWS}
              onClick={() => scorecard.append({ label: "", theirs: "", ours: "", better: "lower" })}
            >
              <Plus /> Add row
            </BusyButton>
          </>
        }
      >
        {scorecard.fields.length === 0 ? (
          <p className="m-0 text-[13px] text-t-meta">No rows yet. The section is hidden on the page until you add one.</p>
        ) : (
          <>
            <Field label="How and when you measured" htmlFor="scorecardNote" required error={errors.scorecardNote?.message}>
              <Input
                id="scorecardNote"
                placeholder="PageSpeed Insights, mobile, 14 Sep 2026"
                aria-invalid={!!errors.scorecardNote}
                {...register("scorecardNote")}
              />
            </Field>
            <div className={cn("hidden gap-3 text-[11px] font-medium tracking-[0.12em] text-t-faint md:grid", SCORE_COLUMNS)}>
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
                <div
                  key={field.id}
                  className="border-t border-solid border-bd-rule pt-4 first:border-t-0 first:pt-0 md:border-t-0 md:pt-0"
                >
                  <div className={cn("grid gap-3 md:items-start", SCORE_COLUMNS)}>
                    <Field label="Metric" htmlFor={`scorecard.${index}.label`} labelClassName="md:sr-only" error={rowErrors?.label?.message}>
                      <Input id={`scorecard.${index}.label`} placeholder="Largest content on a phone" aria-invalid={!!rowErrors?.label} {...register(`scorecard.${index}.label`)} />
                    </Field>
                    <Field label="Their site" htmlFor={`scorecard.${index}.theirs`} labelClassName="md:sr-only" error={rowErrors?.theirs?.message}>
                      <Input id={`scorecard.${index}.theirs`} placeholder="2.7s" aria-invalid={!!rowErrors?.theirs} {...register(`scorecard.${index}.theirs`)} />
                    </Field>
                    <Field label="Rebuild" htmlFor={`scorecard.${index}.ours`} labelClassName="md:sr-only" error={rowErrors?.ours?.message}>
                      <Input id={`scorecard.${index}.ours`} placeholder="0.8s" aria-invalid={!!rowErrors?.ours} {...register(`scorecard.${index}.ours`)} />
                    </Field>
                    <Field label="Better when" htmlFor={`scorecard.${index}.better`} labelClassName="md:sr-only">
                      <SelectField control={form.control} name={`scorecard.${index}.better`} id={`scorecard.${index}.better`} options={BETTER_OPTIONS} />
                    </Field>
                    <ItemActions index={index} count={scorecard.fields.length} noun="row" onMove={scorecard.move} onRemove={scorecard.remove} />
                  </div>
                  {view && (
                    <p
                      className={cn(
                        "m-0 mt-1.5 text-[13px]",
                        view.oursWins === true ? "font-medium text-ind-mint-b" : view.oursWins === false ? "font-medium text-ind-crimson-b" : "text-t-meta",
                      )}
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
      </FormSection>
      )}

      {!creating && (
      <FormSection
        id="form-findings"
        title="Findings"
        description={`What we audited on their site, shown as a list that scrolls on its own. Problems get -1 to -${MAX_POINTS}, strengths +1 to +${MAX_POINTS}: be critical, praise sparingly. Every number must be measured today, so replace the numbers in anything copied from the library. Up to ${MAX_FINDINGS}.`}
        action={
          <>
            {libraryFindings.length > 0 && (
              <div className="w-[420px] max-w-full">
                <Select
                  value=""
                  onValueChange={(value) => {
                    const picked = libraryFindings[Number(value)];
                    if (!picked || findings.fields.length >= MAX_FINDINGS) return;
                    const { metric, label, detail, points } = picked;
                    findings.append({ metric, label, detail, points });
                  }}
                  items={libraryOptions}
                >
                  <SelectTrigger aria-label="Add a finding from the library" disabled={findings.fields.length >= MAX_FINDINGS}>
                    <SelectValue>{() => <span className="text-t-meta">Add from library</span>}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {libraryOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <BusyButton
              type="button"
              variant="secondary"
              size="sm"
              disabled={findings.fields.length >= MAX_FINDINGS}
              onClick={() => findings.append({ metric: "", label: "", detail: "", points: -1 })}
            >
              <Plus /> Add finding
            </BusyButton>
          </>
        }
      >
        {findings.fields.length === 0 && (
          <p className="m-0 text-[13px] text-t-meta">No findings yet. The section is hidden on the page until you add one.</p>
        )}
        {findings.fields.map((field, index) => {
          const fieldErrors = errors.findings?.[index];
          return (
            <EntryBlock key={field.id}>
              <div className="grid gap-3 sm:grid-cols-[140px_1fr_96px_auto]">
                <Field label="Number" htmlFor={`findings.${index}.metric`} error={fieldErrors?.metric?.message}>
                  <Input
                    id={`findings.${index}.metric`}
                    placeholder="1 of 40"
                    aria-invalid={!!fieldErrors?.metric}
                    {...register(`findings.${index}.metric`)}
                  />
                </Field>
                <Field label="What it measures" htmlFor={`findings.${index}.label`} error={fieldErrors?.label?.message}>
                  <Input
                    id={`findings.${index}.label`}
                    placeholder="Pages where someone can write in"
                    aria-invalid={!!fieldErrors?.label}
                    {...register(`findings.${index}.label`)}
                  />
                </Field>
                <Field label="Points" htmlFor={`findings.${index}.points`} error={fieldErrors?.points?.message}>
                  <Input
                    id={`findings.${index}.points`}
                    type="number"
                    inputMode="numeric"
                    step={1}
                    min={-MAX_POINTS}
                    max={MAX_POINTS}
                    placeholder="-3"
                    aria-invalid={!!fieldErrors?.points}
                    {...register(`findings.${index}.points`, { valueAsNumber: true })}
                  />
                </Field>
                <div className="flex items-end">
                  <ItemActions index={index} count={findings.fields.length} noun="finding" onMove={findings.move} onRemove={findings.remove} />
                </div>
              </div>
              <Field label="Detail" htmlFor={`findings.${index}.detail`} error={fieldErrors?.detail?.message} className="mt-3">
                <Textarea
                  id={`findings.${index}.detail`}
                  rows={2}
                  aria-invalid={!!fieldErrors?.detail}
                  {...register(`findings.${index}.detail`)}
                />
              </Field>
            </EntryBlock>
          );
        })}
      </FormSection>
      )}

      {!creating && (
      <FormSection
        id="form-brand"
        title="Brand"
        description={
          <>
            Their palette and type next to the rebuild&rsquo;s, under &ldquo;Why the rebuild&rdquo;. Sample colours from the
            live sites (DevTools or a colour picker). Leave empty to hide.
          </>
        }
        bodyClassName="sm:grid-cols-2"
      >
        <div className="flex min-w-0 flex-col gap-1.5">
          <FieldLabel htmlFor="brand.theirColors">Their colours</FieldLabel>
          <Input id="brand.theirColors" placeholder="#1f3a5f, #c9a227, #ffffff" inputClassName="font-mono" aria-invalid={!!errors.brand?.theirColors} {...register("brand.theirColors")} />
          <Swatches value={brand.theirColors} />
          <FieldError message={errors.brand?.theirColors?.message} />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <FieldLabel htmlFor="brand.ourColors">Rebuild colours</FieldLabel>
          <Input id="brand.ourColors" placeholder="#0b1f33, #d4af37, #f7f6f2" inputClassName="font-mono" aria-invalid={!!errors.brand?.ourColors} {...register("brand.ourColors")} />
          <Swatches value={brand.ourColors} />
          <FieldError message={errors.brand?.ourColors?.message} />
        </div>
        <Field label="Their typefaces" htmlFor="brand.theirFont" error={errors.brand?.theirFont?.message}>
          <Input id="brand.theirFont" placeholder="Five typefaces incl. Oswald, Lato" aria-invalid={!!errors.brand?.theirFont} {...register("brand.theirFont")} />
        </Field>
        <Field label="Rebuild typefaces" htmlFor="brand.ourFont" error={errors.brand?.ourFont?.message}>
          <Input id="brand.ourFont" placeholder="Inter Display" aria-invalid={!!errors.brand?.ourFont} {...register("brand.ourFont")} />
        </Field>
        <Field label="Note" htmlFor="brand.note" error={errors.brand?.note?.message} className="sm:col-span-2">
          <Textarea id="brand.note" rows={2} aria-invalid={!!errors.brand?.note} {...register("brand.note")} />
        </Field>
      </FormSection>
      )}

      {!creating && (
      <FormSection
        id="form-booking"
        title="Booking"
        description={
          <>
            Used in &ldquo;What you get&rdquo; and the final call to action. Proof, pillars, what&rsquo;s included, the process
            and FAQ are shared by every preview. Edit them in{" "}
            <Link href="/admin/library" className="text-t1 underline underline-offset-2">
              Library
            </Link>
            .
          </>
        }
        bodyClassName="sm:grid-cols-2"
      >
        <Field label="Turnaround" htmlFor="turnaround" required error={errors.turnaround?.message}>
          <Input id="turnaround" aria-invalid={!!errors.turnaround} {...register("turnaround")} />
        </Field>
        <Field label="Booking link" htmlFor="calLink" required error={errors.calLink?.message}>
          <Input id="calLink" type="url" aria-invalid={!!errors.calLink} {...register("calLink")} />
        </Field>
      </FormSection>
      )}

      <SaveBar dirty={isDirty} pending={pending} status={status} label={props.mode === "create" ? "Create draft" : "Save changes"} />
    </form>
  );
}
