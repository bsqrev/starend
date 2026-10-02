"use client";

import { useState, useTransition, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, Plus } from "lucide-react";
import { Controller, useFieldArray, useForm, type FieldErrors, type FieldPath, type UseFormRegisterReturn } from "react-hook-form";
import { createPreview, updatePreview } from "@/app/admin/actions";
import { buttonVariants } from "@/components/evacor-ui/button";
import { Choice, Radio, RadioGroup } from "@/components/evacor-ui/checkbox";
import { cn } from "@/components/evacor-ui/cn";
import { Input } from "@/components/evacor-ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/evacor-ui/select";
import { Textarea } from "@/components/evacor-ui/textarea";
import { LEAD_TABS, type TabId } from "@/lib/lead-tabs";
import { COPY, COPY_GROUPS, COPY_KEYS, type CopyKey } from "@/lib/page-copy";
import { formatPoints } from "@/lib/points";
import { slugFromName } from "@/lib/slug";
import { MAX_FINDINGS, MAX_POINTS, parseColors, previewInputSchema, type PreviewInput } from "@/lib/validation/preview";
import { FINDING_TOPIC_LABELS, type LibraryFinding } from "@/lib/validation/library";
import { BusyButton } from "./busy-button";
import CategoryField, { type CategoryOption } from "./category-field";
import {
  EntryBlock,
  Field,
  FieldError,
  FieldLabel,
  FormSection,
  ItemActions,
  SaveBar,
  useUnsavedChangesWarning,
} from "./form-bits";
import { attempt } from "@/lib/attempt";

type Props = ({ mode: "create" } | { mode: "edit"; id: string; published: boolean; initialTab?: TabId }) & {
  defaultValues: PreviewInput;
  /** e.g. "https://trybsq.com/web/", shown in front of the slug field. */
  publicBase: string;
  /** The library's Findings category, to copy from. */
  libraryFindings?: LibraryFinding[];
  categories: CategoryOption[];
  /** Beside the form on the Lead, Links and Content tabs: publish, copy link, delete. */
  aside?: ReactNode;
  /** Under the link fields on the Links tab. */
  links?: ReactNode;
  /** The Analytics tab. */
  analytics?: ReactNode;
};

/** Which tab a field lives on, so an error on a hidden tab can bring that tab forward. */
function tabOf(path: string): TabId {
  const root = path.split(".")[0];
  if (root === "slug" || root === "currentUrl" || root === "rebuildUrl" || root === "beforeKind" || root === "beforeImageUrl") return "links";
  if (root === "company" || root === "contactName" || root === "categoryId" || root === "notes") return "lead";
  return "content";
}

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
  const editing = props.mode === "edit";
  const [tab, setTab] = useState<TabId>(props.mode === "edit" ? (props.initialTab ?? "lead") : "lead");

  const form = useForm<PreviewInput>({
    resolver: zodResolver(previewInputSchema),
    defaultValues: props.defaultValues,
  });
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    setError,
    watch,
    reset,
    formState: { errors, isDirty },
  } = form;
  const findings = useFieldArray({ control: form.control, name: "findings" });
  const beforeKind = watch("beforeKind");
  const company = watch("company");
  const slug = watch("slug");
  const creating = props.mode === "create";
  const nameSlug = slugFromName(company);
  const brand = watch("brand");
  const copyValues = watch("copy");

  useUnsavedChangesWarning(isDirty && !pending);

  const showTab = (next: TabId) => {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    url.hash = "";
    window.history.replaceState(null, "", url);
  };

  const showFirstError = (paths: string[]) => {
    const first = paths[0];
    if (editing && first) showTab(tabOf(first));
  };

  const onSubmit = handleSubmit(
    (values) => {
      setStatus(null);
      startTransition(async () => {
        const result = await attempt(() =>
          props.mode === "create" ? createPreview(values) : updatePreview(props.id, values),
        );

        if (!result.ok) {
          const paths = Object.keys(result.fieldErrors ?? {});
          for (const [path, message] of Object.entries(result.fieldErrors ?? {})) {
            setError(path as FieldPath<PreviewInput>, { message });
          }
          showFirstError(paths);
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
    },
    (invalid: FieldErrors<PreviewInput>) => {
      showFirstError(Object.keys(invalid));
      setStatus({ kind: "error", text: "Check the highlighted fields." });
    },
  );

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = LEAD_TABS[(LEAD_TABS.findIndex((t) => t.id === tab) + step + LEAD_TABS.length) % LEAD_TABS.length]!;
    showTab(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  };

  const leadPanel = (
    <FormSection bodyClassName="sm:grid-cols-2">
      <Field label="Name" htmlFor="company" required error={errors.company?.message}>
        <Input
          id="company"
          aria-invalid={!!errors.company}
          {...register("company", {
            onChange: (e) => {
              if (!slugEdited) setValue("slug", slugFromName(e.target.value));
            },
          })}
        />
      </Field>
      <Field label="Contact name" htmlFor="contactName" required error={errors.contactName?.message}>
        <Input id="contactName" aria-invalid={!!errors.contactName} {...register("contactName")} />
      </Field>
      <Field label="Category" htmlFor="categoryId" error={errors.categoryId?.message}>
        <CategoryField
          control={form.control}
          categories={props.categories}
          error={errors.categoryId?.message}
          onDeleted={(id) => {
            if (getValues("categoryId") === id) setValue("categoryId", "", { shouldDirty: true });
          }}
        />
      </Field>
      <Field label="Notes" htmlFor="notes" error={errors.notes?.message} className="sm:col-span-2">
        <Textarea id="notes" rows={4} aria-invalid={!!errors.notes} {...register("notes")} />
      </Field>
    </FormSection>
  );

  const linksPanel = (
    <FormSection bodyClassName="sm:grid-cols-2">
      <Field label="Link we send them" htmlFor="slug" required error={errors.slug?.message} className="sm:col-span-2">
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
            {props.mode === "edit" && props.published && (
              <p className="m-0 text-[13px] text-t-meta">Live: changing the link breaks the old one.</p>
            )}
            {slug !== nameSlug && nameSlug.length > 0 && (
              <button
                type="button"
                className={buttonVariants({ variant: "secondary", size: "sm" })}
                onClick={() => setValue("slug", nameSlug, { shouldDirty: true, shouldValidate: true })}
              >
                Use the name ({nameSlug})
              </button>
            )}
          </div>
        )}
      </Field>
      <Field label="Their current website" htmlFor="currentUrl" required error={errors.currentUrl?.message}>
        <Input id="currentUrl" type="url" aria-invalid={!!errors.currentUrl} {...register("currentUrl")} />
      </Field>
      <Field label="Our rebuild" htmlFor="rebuildUrl" required error={errors.rebuildUrl?.message}>
        <Input id="rebuildUrl" type="url" aria-invalid={!!errors.rebuildUrl} {...register("rebuildUrl")} />
      </Field>
      <fieldset className="m-0 flex min-w-0 flex-col gap-1 border-0 p-0 sm:col-span-2">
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
                <Radio value="IMAGE" /> A screenshot
              </Choice>
            </RadioGroup>
          )}
        />
      </fieldset>
      {beforeKind === "IMAGE" && (
        <Field label="Screenshot URL" htmlFor="beforeImageUrl" required error={errors.beforeImageUrl?.message} className="sm:col-span-2">
          <Input id="beforeImageUrl" type="url" aria-invalid={!!errors.beforeImageUrl} {...register("beforeImageUrl")} />
        </Field>
      )}
    </FormSection>
  );

  const introPanel = (
    <FormSection title="Intro">
      <Field label="Headline" htmlFor="headline" error={errors.headline?.message}>
        <Input id="headline" aria-invalid={!!errors.headline} {...register("headline")} />
      </Field>
      <Field label="Intro paragraph" htmlFor="lede" error={errors.lede?.message}>
        <Textarea id="lede" rows={4} aria-invalid={!!errors.lede} {...register("lede")} />
      </Field>
    </FormSection>
  );

  const findingsPanel = (
    <FormSection
      title="Findings"
      meta={`${findings.fields.length} of ${MAX_FINDINGS}`}
      action={
        // The header's action slot sizes to its content, so the cap is in viewport units: the picker and the
        // button wrap onto two lines on a phone instead of pushing the page wider than the screen.
        <div className="flex max-w-[calc(100vw-96px)] flex-wrap items-center gap-2">
          {libraryFindings.length > 0 && (
            <div className="w-[min(420px,calc(100vw-96px))]">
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
        </div>
      }
    >
      {findings.fields.map((field, index) => {
        const fieldErrors = errors.findings?.[index];
        return (
          <EntryBlock key={field.id}>
            <div className="grid gap-3 sm:grid-cols-[140px_1fr_96px_auto]">
              <Field label="Number" htmlFor={`findings.${index}.metric`} error={fieldErrors?.metric?.message}>
                <Input id={`findings.${index}.metric`} aria-invalid={!!fieldErrors?.metric} {...register(`findings.${index}.metric`)} />
              </Field>
              <Field label="What it measures" htmlFor={`findings.${index}.label`} error={fieldErrors?.label?.message}>
                <Input id={`findings.${index}.label`} aria-invalid={!!fieldErrors?.label} {...register(`findings.${index}.label`)} />
              </Field>
              <Field label="Points" htmlFor={`findings.${index}.points`} error={fieldErrors?.points?.message}>
                <Input
                  id={`findings.${index}.points`}
                  type="number"
                  inputMode="numeric"
                  step={1}
                  min={-MAX_POINTS}
                  max={MAX_POINTS}
                  aria-invalid={!!fieldErrors?.points}
                  {...register(`findings.${index}.points`, { valueAsNumber: true })}
                />
              </Field>
              <div className="flex items-end">
                <ItemActions index={index} count={findings.fields.length} noun="finding" onMove={findings.move} onRemove={findings.remove} />
              </div>
            </div>
            <Field label="Detail" htmlFor={`findings.${index}.detail`} error={fieldErrors?.detail?.message} className="mt-3">
              <Textarea id={`findings.${index}.detail`} rows={2} aria-invalid={!!fieldErrors?.detail} {...register(`findings.${index}.detail`)} />
            </Field>
          </EntryBlock>
        );
      })}
    </FormSection>
  );

  const brandPanel = (
    <FormSection title="Brand" bodyClassName="sm:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-1.5">
        <FieldLabel htmlFor="brand.theirColors">Their colours</FieldLabel>
        <Input id="brand.theirColors" inputClassName="font-mono" aria-invalid={!!errors.brand?.theirColors} {...register("brand.theirColors")} />
        <Swatches value={brand.theirColors} />
        <FieldError message={errors.brand?.theirColors?.message} />
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <FieldLabel htmlFor="brand.ourColors">Rebuild colours</FieldLabel>
        <Input id="brand.ourColors" inputClassName="font-mono" aria-invalid={!!errors.brand?.ourColors} {...register("brand.ourColors")} />
        <Swatches value={brand.ourColors} />
        <FieldError message={errors.brand?.ourColors?.message} />
      </div>
      <Field label="Their typefaces" htmlFor="brand.theirFont" error={errors.brand?.theirFont?.message}>
        <Input id="brand.theirFont" aria-invalid={!!errors.brand?.theirFont} {...register("brand.theirFont")} />
      </Field>
      <Field label="Rebuild typefaces" htmlFor="brand.ourFont" error={errors.brand?.ourFont?.message}>
        <Input id="brand.ourFont" aria-invalid={!!errors.brand?.ourFont} {...register("brand.ourFont")} />
      </Field>
      <Field label="Note" htmlFor="brand.note" error={errors.brand?.note?.message} className="sm:col-span-2">
        <Textarea id="brand.note" rows={2} aria-invalid={!!errors.brand?.note} {...register("brand.note")} />
      </Field>
    </FormSection>
  );

  const pageTextPanel = (
    <FormSection
      title="Page text"
      meta="Fill-ins: {company}, {first}, {domain}, {turnaround}"
      action={
        <Link href="/admin/library" className={buttonVariants({ variant: "secondary", size: "sm" })}>
          Pillars, proof, offer and FAQ
        </Link>
      }
    >
      <Field label="Turnaround" htmlFor="turnaround" required error={errors.turnaround?.message} className="max-w-sm">
        <Input id="turnaround" aria-invalid={!!errors.turnaround} {...register("turnaround")} />
      </Field>
      <div className="border-b border-solid border-bd-rule">
        {COPY_GROUPS.map((group) => {
          const keys = COPY_KEYS.filter((key) => COPY[key].group === group.id);
          const edited = keys.filter((key) => (copyValues?.[key] ?? COPY[key].text) !== COPY[key].text).length;
          return (
            <details key={group.id} className="group border-t border-solid border-bd-rule">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[15px] font-medium text-t1 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-3">
                  {group.label}
                  {edited > 0 && <span className="text-[13px] font-normal text-t-meta">{edited} edited</span>}
                </span>
                <ChevronDown className="size-4 shrink-0 text-t-icon transition-transform duration-(--dur-2) ease-(--ease) group-open:rotate-180" aria-hidden />
              </summary>
              <div className="grid gap-4 pb-5 sm:grid-cols-2">
                {keys.map((key) => (
                  <CopyFieldRow
                    key={key}
                    copyKey={key}
                    value={copyValues?.[key] ?? COPY[key].text}
                    error={errors.copy?.[key]?.message}
                    register={register(`copy.${key}`)}
                    onReset={() => setValue(`copy.${key}`, COPY[key].text, { shouldDirty: true })}
                  />
                ))}
              </div>
            </details>
          );
        })}
      </div>
    </FormSection>
  );

  const panels: Record<Exclude<TabId, "analytics">, ReactNode> = {
    lead: leadPanel,
    links: (
      <>
        {linksPanel}
        {props.links}
      </>
    ),
    content: (
      <>
        {introPanel}
        {findingsPanel}
        {brandPanel}
        {pageTextPanel}
      </>
    ),
  };

  const onAnalytics = tab === "analytics" && editing;

  const formBody = (
    <form onSubmit={onSubmit} className={cn("flex min-w-0 flex-col gap-4", onAnalytics && "hidden")} noValidate>
      {editing ? (
        (Object.keys(panels) as Array<keyof typeof panels>).map((id) => (
          <div
            key={id}
            id={`panel-${id}`}
            role="tabpanel"
            aria-labelledby={`tab-${id}`}
            hidden={tab !== id}
            className={cn("min-w-0 flex-col gap-4", tab === id && "flex")}
          >
            {panels[id]}
          </div>
        ))
      ) : (
        <>
          {leadPanel}
          {linksPanel}
        </>
      )}
      <SaveBar dirty={isDirty} pending={pending} status={status} label={creating ? "Create draft" : "Save changes"} />
    </form>
  );

  if (!editing) return formBody;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div role="tablist" aria-label="Lead" className="flex gap-1.5 overflow-x-auto">
        {LEAD_TABS.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            aria-controls={t.id === "analytics" ? "panel-analytics" : `panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            className={cn(buttonVariants({ variant: tab === t.id ? "secondary" : "ghost", size: "sm" }), "shrink-0")}
            onClick={() => showTab(t.id)}
            onKeyDown={onTabKey}
          >
            {t.label}
          </button>
        ))}
      </div>

      {onAnalytics ? (
        <div id="panel-analytics" role="tabpanel" aria-labelledby="tab-analytics" className="flex min-w-0 flex-col gap-4">
          {props.analytics}
        </div>
      ) : null}

      <div className={cn("grid items-start gap-4", !onAnalytics && props.aside && "lg:grid-cols-[minmax(0,1fr)_320px]")}>
        {formBody}
        {!onAnalytics && props.aside ? (
          <aside className="order-first flex min-w-0 flex-col gap-4 lg:sticky lg:top-[72px] lg:order-none">{props.aside}</aside>
        ) : null}
      </div>
    </div>
  );
}

/** One editable piece of page text: its label, the field, and Reset once it differs from the default. */
function CopyFieldRow({
  copyKey,
  value,
  error,
  register,
  onReset,
}: {
  copyKey: CopyKey;
  value: string;
  error?: string;
  register: UseFormRegisterReturn;
  onReset: () => void;
}) {
  const def = COPY[copyKey];
  const id = `copy.${copyKey}`;
  const multiline = "multiline" in def && def.multiline;
  const hideable = "hideable" in def && def.hideable;
  const placeholder = hideable ? "Hidden" : def.text;
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", multiline && "sm:col-span-2")}>
      <div className="flex items-center justify-between gap-3">
        <FieldLabel htmlFor={id}>{def.label}</FieldLabel>
        {value !== def.text && (
          <button type="button" className="min-h-6 text-[13px] text-t-meta underline-offset-4 hover:text-t1 hover:underline" onClick={onReset}>
            Reset
          </button>
        )}
      </div>
      {multiline ? (
        <Textarea id={id} rows={3} placeholder={placeholder} aria-invalid={!!error} {...register} />
      ) : (
        <Input id={id} placeholder={placeholder} aria-invalid={!!error} {...register} />
      )}
      <FieldError message={error} />
    </div>
  );
}
