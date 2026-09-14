"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import {
  useFieldArray,
  useForm,
  type Control,
  type FieldPath,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form";
import { saveLibrary } from "@/app/admin/(portal)/library/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  countSamples,
  LIBRARY_LIMITS,
  libraryInputSchema,
  PILLAR_ICONS,
  type LibraryInput,
} from "@/lib/validation/library";
import { FieldError, ItemActions, SaveBar, selectClass, useUnsavedChangesWarning } from "./form-bits";

type ListKey = keyof typeof LIBRARY_LIMITS;

const PILLAR_ICON_LABELS: Record<(typeof PILLAR_ICONS)[number], string> = {
  speed: "Speed",
  robust: "Robust / secure",
  ux: "UX",
  brand: "Brand",
  seo: "Search",
  mobile: "Mobile",
};

function SampleToggle({ name, register }: { name: FieldPath<LibraryInput>; register: UseFormRegister<LibraryInput> }) {
  return (
    <label className="flex items-center gap-2 text-[12.5px] text-ev-body">
      <input type="checkbox" className="accent-ev-fg" {...register(name)} />
      Sample <span className="text-ev-muted">(hidden on live links)</span>
    </label>
  );
}

function ListCard({
  title,
  description,
  shows,
  count,
  limit,
  samples,
  onAdd,
  onMarkReal,
  children,
}: {
  title: string;
  description: string;
  shows: string;
  count: number;
  limit: number;
  samples: number;
  onAdd: () => void;
  onMarkReal: () => void;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <CardTitle>
            {title} <span className="text-ev-muted">· {count}</span>
          </CardTitle>
          <CardDescription className="max-w-xl">
            {description} <span className="text-ev-body">Shows in: {shows}.</span>
          </CardDescription>
        </div>
        <div className="flex gap-2">
          {samples > 0 && (
            <Button type="button" variant="outline" size="sm" onClick={onMarkReal}>
              Mark {samples} as real
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" disabled={count >= limit} onClick={onAdd}>
            <Plus /> Add
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {count === 0 ? <p className="text-[13px] text-ev-muted">Nothing here. The section is hidden until you add an entry.</p> : children}
      </CardContent>
    </Card>
  );
}

function ItemBox({ sample, children }: { sample: boolean; children: React.ReactNode }) {
  return (
    <div className={`rounded-[4px] border p-4 ${sample ? "border-dashed border-ev-warning/50 bg-[#FFFBEB]/40" : "border-ev-panel"}`}>{children}</div>
  );
}

function CaseStudyResults({
  index,
  control,
  register,
  errors,
}: {
  index: number;
  control: Control<LibraryInput>;
  register: UseFormRegister<LibraryInput>;
  errors: Array<{ metric?: { message?: string }; label?: { message?: string } } | undefined> | undefined;
}) {
  const results = useFieldArray({ control, name: `caseStudies.${index}.results` });
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium">Results</span>
        <Button type="button" variant="ghost" size="sm" disabled={results.fields.length >= 3} onClick={() => results.append({ metric: "", label: "" })}>
          <Plus /> Result
        </Button>
      </div>
      {results.fields.map((field, j) => (
        <div key={field.id} className="grid gap-2 sm:grid-cols-[120px_1fr_auto]">
          <div>
            <Input aria-label={`Result ${j + 1} number`} placeholder="2.4×" {...register(`caseStudies.${index}.results.${j}.metric`)} />
            <FieldError message={errors?.[j]?.metric?.message} />
          </div>
          <div>
            <Input aria-label={`Result ${j + 1} label`} placeholder="Enquiries per month" {...register(`caseStudies.${index}.results.${j}.label`)} />
            <FieldError message={errors?.[j]?.label?.message} />
          </div>
          <ItemActions index={j} count={results.fields.length} noun="result" onMove={results.move} onRemove={results.remove} />
        </div>
      ))}
    </div>
  );
}

function markReal(key: ListKey, values: LibraryInput, setValue: UseFormSetValue<LibraryInput>) {
  (values[key] as Array<{ sample: boolean }>).forEach((_, i) => {
    setValue(`${key}.${i}.sample` as FieldPath<LibraryInput>, false, { shouldDirty: true });
  });
}

export default function LibraryForm({ defaultValues, initialSampleCount }: { defaultValues: LibraryInput; initialSampleCount: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  const form = useForm<LibraryInput>({ resolver: zodResolver(libraryInputSchema), defaultValues });
  const {
    control,
    register,
    handleSubmit,
    setError,
    setValue,
    reset,
    watch,
    formState: { errors, isDirty },
  } = form;

  const pillars = useFieldArray({ control, name: "pillars" });
  const caseStudies = useFieldArray({ control, name: "caseStudies" });
  const testimonials = useFieldArray({ control, name: "testimonials" });
  const included = useFieldArray({ control, name: "included" });
  const processSteps = useFieldArray({ control, name: "process" });
  const faqs = useFieldArray({ control, name: "faqs" });

  const values = watch();
  const samplesIn = (key: ListKey) => (values[key] as Array<{ sample: boolean }>).filter((item) => item.sample).length;
  const sampleCount = values ? countSamples(values) : initialSampleCount;

  useUnsavedChangesWarning(isDirty && !pending);

  const onSubmit = handleSubmit(
    (data) => {
      setStatus(null);
      startTransition(async () => {
        const result = await saveLibrary(data);
        if (!result.ok) {
          for (const [path, message] of Object.entries(result.fieldErrors ?? {})) {
            setError(path as FieldPath<LibraryInput>, { message });
          }
          setStatus({ kind: "error", text: result.error });
          return;
        }
        reset(data);
        setStatus({ kind: "success", text: "Saved. Every preview page now uses these entries." });
        router.refresh();
      });
    },
    () => setStatus({ kind: "error", text: "Check the highlighted fields." }),
  );

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      {sampleCount > 0 && (
        <div className="rounded-[8px] border border-dashed border-ev-warning/50 bg-[#FFFBEB] px-5 py-3.5 text-[13.5px] text-ev-body">
          <b className="font-medium text-ev-warning">{sampleCount} sample {sampleCount === 1 ? "entry" : "entries"}</b> — visible in
          admin previews only. Replace each with real content and untick Sample to show it to prospects.
        </div>
      )}

      <ListCard
        title="Why the rebuild"
        description="What makes the rebuild better beyond looks: speed, robustness, UX, brand."
        shows="Why the rebuild"
        count={pillars.fields.length}
        limit={LIBRARY_LIMITS.pillars}
        samples={samplesIn("pillars")}
        onAdd={() => pillars.append({ icon: "speed", title: "", body: "", sample: false })}
        onMarkReal={() => markReal("pillars", values, setValue)}
      >
        {pillars.fields.map((field, i) => (
          <ItemBox key={field.id} sample={values.pillars[i]?.sample ?? false}>
            <div className="grid gap-3 sm:grid-cols-[160px_1fr_auto]">
              <div className="space-y-1.5">
                <Label htmlFor={`pillars.${i}.icon`}>Icon</Label>
                <select id={`pillars.${i}.icon`} className={selectClass} {...register(`pillars.${i}.icon`)}>
                  {PILLAR_ICONS.map((icon) => (
                    <option key={icon} value={icon}>
                      {PILLAR_ICON_LABELS[icon]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`pillars.${i}.title`}>Title</Label>
                <Input id={`pillars.${i}.title`} aria-invalid={!!errors.pillars?.[i]?.title} {...register(`pillars.${i}.title`)} />
                <FieldError message={errors.pillars?.[i]?.title?.message} />
              </div>
              <div className="flex items-end">
                <ItemActions index={i} count={pillars.fields.length} noun="pillar" onMove={pillars.move} onRemove={pillars.remove} />
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              <Label htmlFor={`pillars.${i}.body`}>Text</Label>
              <Textarea id={`pillars.${i}.body`} rows={2} aria-invalid={!!errors.pillars?.[i]?.body} {...register(`pillars.${i}.body`)} />
              <FieldError message={errors.pillars?.[i]?.body?.message} />
            </div>
            <div className="mt-3">
              <SampleToggle name={`pillars.${i}.sample`} register={register} />
            </div>
          </ItemBox>
        ))}
      </ListCard>

      <ListCard
        title="Case studies"
        description="Past projects with results measured from the client's own data."
        shows="Proof"
        count={caseStudies.fields.length}
        limit={LIBRARY_LIMITS.caseStudies}
        samples={samplesIn("caseStudies")}
        onAdd={() => caseStudies.append({ client: "", industry: "", summary: "", results: [], url: "", sample: false })}
        onMarkReal={() => markReal("caseStudies", values, setValue)}
      >
        {caseStudies.fields.map((field, i) => (
          <ItemBox key={field.id} sample={values.caseStudies[i]?.sample ?? false}>
            <div className="grid gap-3 sm:grid-cols-[1fr_180px_auto]">
              <div className="space-y-1.5">
                <Label htmlFor={`caseStudies.${i}.client`}>Client</Label>
                <Input id={`caseStudies.${i}.client`} aria-invalid={!!errors.caseStudies?.[i]?.client} {...register(`caseStudies.${i}.client`)} />
                <FieldError message={errors.caseStudies?.[i]?.client?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`caseStudies.${i}.industry`}>Industry</Label>
                <Input id={`caseStudies.${i}.industry`} {...register(`caseStudies.${i}.industry`)} />
                <FieldError message={errors.caseStudies?.[i]?.industry?.message} />
              </div>
              <div className="flex items-end">
                <ItemActions index={i} count={caseStudies.fields.length} noun="case study" onMove={caseStudies.move} onRemove={caseStudies.remove} />
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              <Label htmlFor={`caseStudies.${i}.summary`}>Summary</Label>
              <Textarea id={`caseStudies.${i}.summary`} rows={2} aria-invalid={!!errors.caseStudies?.[i]?.summary} {...register(`caseStudies.${i}.summary`)} />
              <FieldError message={errors.caseStudies?.[i]?.summary?.message} />
            </div>
            <div className="mt-3 space-y-1.5">
              <Label htmlFor={`caseStudies.${i}.url`}>Live site (optional)</Label>
              <Input id={`caseStudies.${i}.url`} type="url" placeholder="https://" {...register(`caseStudies.${i}.url`)} />
              <FieldError message={errors.caseStudies?.[i]?.url?.message} />
            </div>
            <div className="mt-3">
              <CaseStudyResults index={i} control={control} register={register} errors={errors.caseStudies?.[i]?.results as never} />
            </div>
            <div className="mt-3">
              <SampleToggle name={`caseStudies.${i}.sample`} register={register} />
            </div>
          </ItemBox>
        ))}
      </ListCard>

      <ListCard
        title="Testimonials"
        description="Real quotes, with the client's permission."
        shows="Proof"
        count={testimonials.fields.length}
        limit={LIBRARY_LIMITS.testimonials}
        samples={samplesIn("testimonials")}
        onAdd={() => testimonials.append({ quote: "", name: "", role: "", sample: false })}
        onMarkReal={() => markReal("testimonials", values, setValue)}
      >
        {testimonials.fields.map((field, i) => (
          <ItemBox key={field.id} sample={values.testimonials[i]?.sample ?? false}>
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <div className="space-y-1.5">
                <Label htmlFor={`testimonials.${i}.name`}>Name</Label>
                <Input id={`testimonials.${i}.name`} aria-invalid={!!errors.testimonials?.[i]?.name} {...register(`testimonials.${i}.name`)} />
                <FieldError message={errors.testimonials?.[i]?.name?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`testimonials.${i}.role`}>Role and company</Label>
                <Input id={`testimonials.${i}.role`} {...register(`testimonials.${i}.role`)} />
                <FieldError message={errors.testimonials?.[i]?.role?.message} />
              </div>
              <div className="flex items-end">
                <ItemActions index={i} count={testimonials.fields.length} noun="testimonial" onMove={testimonials.move} onRemove={testimonials.remove} />
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              <Label htmlFor={`testimonials.${i}.quote`}>Quote</Label>
              <Textarea id={`testimonials.${i}.quote`} rows={3} aria-invalid={!!errors.testimonials?.[i]?.quote} {...register(`testimonials.${i}.quote`)} />
              <FieldError message={errors.testimonials?.[i]?.quote?.message} />
            </div>
            <div className="mt-3">
              <SampleToggle name={`testimonials.${i}.sample`} register={register} />
            </div>
          </ItemBox>
        ))}
      </ListCard>

      <ListCard
        title="What's included"
        description="Everything a rebuild comes with."
        shows="What you get"
        count={included.fields.length}
        limit={LIBRARY_LIMITS.included}
        samples={samplesIn("included")}
        onAdd={() => included.append({ title: "", body: "", sample: false })}
        onMarkReal={() => markReal("included", values, setValue)}
      >
        {included.fields.map((field, i) => (
          <ItemBox key={field.id} sample={values.included[i]?.sample ?? false}>
            <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto]">
              <div className="space-y-1.5">
                <Label htmlFor={`included.${i}.title`}>Item</Label>
                <Input id={`included.${i}.title`} aria-invalid={!!errors.included?.[i]?.title} {...register(`included.${i}.title`)} />
                <FieldError message={errors.included?.[i]?.title?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`included.${i}.body`}>Detail</Label>
                <Input id={`included.${i}.body`} {...register(`included.${i}.body`)} />
                <FieldError message={errors.included?.[i]?.body?.message} />
              </div>
              <div className="flex items-end">
                <ItemActions index={i} count={included.fields.length} noun="item" onMove={included.move} onRemove={included.remove} />
              </div>
            </div>
            <div className="mt-3">
              <SampleToggle name={`included.${i}.sample`} register={register} />
            </div>
          </ItemBox>
        ))}
      </ListCard>

      <ListCard
        title="Process"
        description="The steps from yes to launch, in order."
        shows="What you get"
        count={processSteps.fields.length}
        limit={LIBRARY_LIMITS.process}
        samples={samplesIn("process")}
        onAdd={() => processSteps.append({ title: "", duration: "", body: "", sample: false })}
        onMarkReal={() => markReal("process", values, setValue)}
      >
        {processSteps.fields.map((field, i) => (
          <ItemBox key={field.id} sample={values.process[i]?.sample ?? false}>
            <div className="grid gap-3 sm:grid-cols-[1fr_140px_auto]">
              <div className="space-y-1.5">
                <Label htmlFor={`process.${i}.title`}>Step</Label>
                <Input id={`process.${i}.title`} aria-invalid={!!errors.process?.[i]?.title} {...register(`process.${i}.title`)} />
                <FieldError message={errors.process?.[i]?.title?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`process.${i}.duration`}>When</Label>
                <Input id={`process.${i}.duration`} placeholder="Week 1" {...register(`process.${i}.duration`)} />
                <FieldError message={errors.process?.[i]?.duration?.message} />
              </div>
              <div className="flex items-end">
                <ItemActions index={i} count={processSteps.fields.length} noun="step" onMove={processSteps.move} onRemove={processSteps.remove} />
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              <Label htmlFor={`process.${i}.body`}>Detail</Label>
              <Textarea id={`process.${i}.body`} rows={2} {...register(`process.${i}.body`)} />
              <FieldError message={errors.process?.[i]?.body?.message} />
            </div>
            <div className="mt-3">
              <SampleToggle name={`process.${i}.sample`} register={register} />
            </div>
          </ItemBox>
        ))}
      </ListCard>

      <Card>
        <CardHeader>
          <CardTitle>Guarantee</CardTitle>
          <CardDescription>
            Only a promise the agency has agreed to honour. Leave the title empty to hide it.{" "}
            <span className="text-ev-body">Shows in: What you get.</span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ItemBox sample={values.guarantee?.sample ?? false}>
            <div className="space-y-1.5">
              <Label htmlFor="guarantee.title">Title</Label>
              <Input id="guarantee.title" {...register("guarantee.title")} />
              <FieldError message={errors.guarantee?.title?.message} />
            </div>
            <div className="mt-3 space-y-1.5">
              <Label htmlFor="guarantee.body">Text</Label>
              <Textarea id="guarantee.body" rows={2} {...register("guarantee.body")} />
              <FieldError message={errors.guarantee?.body?.message} />
            </div>
            <div className="mt-3">
              <SampleToggle name="guarantee.sample" register={register} />
            </div>
          </ItemBox>
        </CardContent>
      </Card>

      <ListCard
        title="FAQ"
        description="The objections prospects raise before booking."
        shows="Questions"
        count={faqs.fields.length}
        limit={LIBRARY_LIMITS.faqs}
        samples={samplesIn("faqs")}
        onAdd={() => faqs.append({ question: "", answer: "", sample: false })}
        onMarkReal={() => markReal("faqs", values, setValue)}
      >
        {faqs.fields.map((field, i) => (
          <ItemBox key={field.id} sample={values.faqs[i]?.sample ?? false}>
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <div className="space-y-1.5">
                <Label htmlFor={`faqs.${i}.question`}>Question</Label>
                <Input id={`faqs.${i}.question`} aria-invalid={!!errors.faqs?.[i]?.question} {...register(`faqs.${i}.question`)} />
                <FieldError message={errors.faqs?.[i]?.question?.message} />
              </div>
              <div className="flex items-end">
                <ItemActions index={i} count={faqs.fields.length} noun="question" onMove={faqs.move} onRemove={faqs.remove} />
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              <Label htmlFor={`faqs.${i}.answer`}>Answer</Label>
              <Textarea id={`faqs.${i}.answer`} rows={3} aria-invalid={!!errors.faqs?.[i]?.answer} {...register(`faqs.${i}.answer`)} />
              <FieldError message={errors.faqs?.[i]?.answer?.message} />
            </div>
            <div className="mt-3">
              <SampleToggle name={`faqs.${i}.sample`} register={register} />
            </div>
          </ItemBox>
        ))}
      </ListCard>

      <SaveBar dirty={isDirty} pending={pending} status={status} label="Save library" />
    </form>
  );
}
