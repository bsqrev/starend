"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import {
  Controller,
  useFieldArray,
  useForm,
  type Control,
  type FieldPath,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form";
import { saveLibrary } from "@/app/admin/(portal)/library/actions";
import { Checkbox, Choice } from "@/components/evacor-ui/checkbox";
import { Input } from "@/components/evacor-ui/input";
import { Status } from "@/components/evacor-ui/status";
import { Textarea } from "@/components/evacor-ui/textarea";
import { SuitePanel } from "@/components/suite-chrome/suite-page";
import {
  countSamples,
  LIBRARY_LIMITS,
  libraryInputSchema,
  PILLAR_ICONS,
  type LibraryInput,
} from "@/lib/validation/library";
import { BusyButton } from "./busy-button";
import { EntryBlock, Field, FieldError, FormSection, ItemActions, SaveBar, SelectField, useUnsavedChangesWarning } from "./form-bits";

type ListKey = keyof typeof LIBRARY_LIMITS;

const PILLAR_ICON_LABELS: Record<(typeof PILLAR_ICONS)[number], string> = {
  speed: "Speed",
  robust: "Robust / secure",
  ux: "UX",
  brand: "Brand",
  seo: "Search",
  mobile: "Mobile",
};

const PILLAR_ICON_OPTIONS = PILLAR_ICONS.map((icon) => ({ value: icon, label: PILLAR_ICON_LABELS[icon] }));

function SampleToggle({ name, control }: { name: FieldPath<LibraryInput>; control: Control<LibraryInput> }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Choice className="w-fit py-1.5 text-[13px]">
          <Checkbox checked={!!field.value} onCheckedChange={(checked) => field.onChange(checked)} />
          <span>
            Sample <span className="text-t-meta">(hidden on live links)</span>
          </span>
        </Choice>
      )}
    />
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
    <FormSection
      title={title}
      meta={`${count} ${count === 1 ? "entry" : "entries"}`}
      description={
        <>
          {description} <span className="text-t-body">Shows in: {shows}.</span>
        </>
      }
      action={
        <>
          {samples > 0 && (
            <BusyButton type="button" variant="secondary" size="sm" onClick={onMarkReal}>
              Mark {samples} as real
            </BusyButton>
          )}
          <BusyButton type="button" variant="secondary" size="sm" disabled={count >= limit} onClick={onAdd}>
            <Plus /> Add
          </BusyButton>
        </>
      }
    >
      {count === 0 ? <p className="m-0 text-[13px] text-t-meta">Nothing here. The section is hidden until you add an entry.</p> : children}
    </FormSection>
  );
}

/** One entry in a list. A sample entry says so; it is separated from its neighbours by a rule, not a frame. */
function ItemBox({ sample, children }: { sample: boolean; children: React.ReactNode }) {
  return (
    <EntryBlock>
      {sample && (
        <Status tone="coral" className="mb-3">
          Sample
        </Status>
      )}
      {children}
    </EntryBlock>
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
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-t1">Results</span>
        <BusyButton type="button" variant="ghost" size="sm" disabled={results.fields.length >= 3} onClick={() => results.append({ metric: "", label: "" })}>
          <Plus /> Result
        </BusyButton>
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
    <form onSubmit={onSubmit} className="flex min-w-0 flex-col gap-4" noValidate>
      {sampleCount > 0 && (
        <SuitePanel>
          <p className="m-0 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[14px] text-t-body">
            <Status tone="coral">
              {sampleCount} sample {sampleCount === 1 ? "entry" : "entries"}
            </Status>
            <span>Visible in admin previews only. Replace each with real content and untick Sample to show it to prospects.</span>
          </p>
        </SuitePanel>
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
              <Field label="Icon" htmlFor={`pillars.${i}.icon`}>
                <SelectField control={control} name={`pillars.${i}.icon`} id={`pillars.${i}.icon`} options={PILLAR_ICON_OPTIONS} />
              </Field>
              <Field label="Title" htmlFor={`pillars.${i}.title`} error={errors.pillars?.[i]?.title?.message}>
                <Input id={`pillars.${i}.title`} aria-invalid={!!errors.pillars?.[i]?.title} {...register(`pillars.${i}.title`)} />
              </Field>
              <div className="flex items-end">
                <ItemActions index={i} count={pillars.fields.length} noun="pillar" onMove={pillars.move} onRemove={pillars.remove} />
              </div>
            </div>
            <Field label="Text" htmlFor={`pillars.${i}.body`} error={errors.pillars?.[i]?.body?.message} className="mt-3">
              <Textarea id={`pillars.${i}.body`} rows={2} aria-invalid={!!errors.pillars?.[i]?.body} {...register(`pillars.${i}.body`)} />
            </Field>
            <div className="mt-3">
              <SampleToggle name={`pillars.${i}.sample`} control={control} />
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
              <Field label="Client" htmlFor={`caseStudies.${i}.client`} error={errors.caseStudies?.[i]?.client?.message}>
                <Input id={`caseStudies.${i}.client`} aria-invalid={!!errors.caseStudies?.[i]?.client} {...register(`caseStudies.${i}.client`)} />
              </Field>
              <Field label="Industry" htmlFor={`caseStudies.${i}.industry`} error={errors.caseStudies?.[i]?.industry?.message}>
                <Input id={`caseStudies.${i}.industry`} {...register(`caseStudies.${i}.industry`)} />
              </Field>
              <div className="flex items-end">
                <ItemActions index={i} count={caseStudies.fields.length} noun="case study" onMove={caseStudies.move} onRemove={caseStudies.remove} />
              </div>
            </div>
            <Field label="Summary" htmlFor={`caseStudies.${i}.summary`} error={errors.caseStudies?.[i]?.summary?.message} className="mt-3">
              <Textarea id={`caseStudies.${i}.summary`} rows={2} aria-invalid={!!errors.caseStudies?.[i]?.summary} {...register(`caseStudies.${i}.summary`)} />
            </Field>
            <Field label="Live site (optional)" htmlFor={`caseStudies.${i}.url`} error={errors.caseStudies?.[i]?.url?.message} className="mt-3">
              <Input id={`caseStudies.${i}.url`} type="url" placeholder="https://" {...register(`caseStudies.${i}.url`)} />
            </Field>
            <div className="mt-3">
              <CaseStudyResults index={i} control={control} register={register} errors={errors.caseStudies?.[i]?.results as never} />
            </div>
            <div className="mt-3">
              <SampleToggle name={`caseStudies.${i}.sample`} control={control} />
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
              <Field label="Name" htmlFor={`testimonials.${i}.name`} error={errors.testimonials?.[i]?.name?.message}>
                <Input id={`testimonials.${i}.name`} aria-invalid={!!errors.testimonials?.[i]?.name} {...register(`testimonials.${i}.name`)} />
              </Field>
              <Field label="Role and company" htmlFor={`testimonials.${i}.role`} error={errors.testimonials?.[i]?.role?.message}>
                <Input id={`testimonials.${i}.role`} {...register(`testimonials.${i}.role`)} />
              </Field>
              <div className="flex items-end">
                <ItemActions index={i} count={testimonials.fields.length} noun="testimonial" onMove={testimonials.move} onRemove={testimonials.remove} />
              </div>
            </div>
            <Field label="Quote" htmlFor={`testimonials.${i}.quote`} error={errors.testimonials?.[i]?.quote?.message} className="mt-3">
              <Textarea id={`testimonials.${i}.quote`} rows={3} aria-invalid={!!errors.testimonials?.[i]?.quote} {...register(`testimonials.${i}.quote`)} />
            </Field>
            <div className="mt-3">
              <SampleToggle name={`testimonials.${i}.sample`} control={control} />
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
              <Field label="Item" htmlFor={`included.${i}.title`} error={errors.included?.[i]?.title?.message}>
                <Input id={`included.${i}.title`} aria-invalid={!!errors.included?.[i]?.title} {...register(`included.${i}.title`)} />
              </Field>
              <Field label="Detail" htmlFor={`included.${i}.body`} error={errors.included?.[i]?.body?.message}>
                <Input id={`included.${i}.body`} {...register(`included.${i}.body`)} />
              </Field>
              <div className="flex items-end">
                <ItemActions index={i} count={included.fields.length} noun="item" onMove={included.move} onRemove={included.remove} />
              </div>
            </div>
            <div className="mt-3">
              <SampleToggle name={`included.${i}.sample`} control={control} />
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
              <Field label="Step" htmlFor={`process.${i}.title`} error={errors.process?.[i]?.title?.message}>
                <Input id={`process.${i}.title`} aria-invalid={!!errors.process?.[i]?.title} {...register(`process.${i}.title`)} />
              </Field>
              <Field label="When" htmlFor={`process.${i}.duration`} error={errors.process?.[i]?.duration?.message}>
                <Input id={`process.${i}.duration`} placeholder="Week 1" {...register(`process.${i}.duration`)} />
              </Field>
              <div className="flex items-end">
                <ItemActions index={i} count={processSteps.fields.length} noun="step" onMove={processSteps.move} onRemove={processSteps.remove} />
              </div>
            </div>
            <Field label="Detail" htmlFor={`process.${i}.body`} error={errors.process?.[i]?.body?.message} className="mt-3">
              <Textarea id={`process.${i}.body`} rows={2} {...register(`process.${i}.body`)} />
            </Field>
            <div className="mt-3">
              <SampleToggle name={`process.${i}.sample`} control={control} />
            </div>
          </ItemBox>
        ))}
      </ListCard>

      <FormSection
        title="Guarantee"
        description={
          <>
            Only a promise the agency has agreed to honour. Leave the title empty to hide it.{" "}
            <span className="text-t-body">Shows in: What you get.</span>
          </>
        }
      >
        <ItemBox sample={values.guarantee?.sample ?? false}>
          <Field label="Title" htmlFor="guarantee.title" error={errors.guarantee?.title?.message}>
            <Input id="guarantee.title" {...register("guarantee.title")} />
          </Field>
          <Field label="Text" htmlFor="guarantee.body" error={errors.guarantee?.body?.message} className="mt-3">
            <Textarea id="guarantee.body" rows={2} {...register("guarantee.body")} />
          </Field>
          <div className="mt-3">
            <SampleToggle name="guarantee.sample" control={control} />
          </div>
        </ItemBox>
      </FormSection>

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
              <Field label="Question" htmlFor={`faqs.${i}.question`} error={errors.faqs?.[i]?.question?.message}>
                <Input id={`faqs.${i}.question`} aria-invalid={!!errors.faqs?.[i]?.question} {...register(`faqs.${i}.question`)} />
              </Field>
              <div className="flex items-end">
                <ItemActions index={i} count={faqs.fields.length} noun="question" onMove={faqs.move} onRemove={faqs.remove} />
              </div>
            </div>
            <Field label="Answer" htmlFor={`faqs.${i}.answer`} error={errors.faqs?.[i]?.answer?.message} className="mt-3">
              <Textarea id={`faqs.${i}.answer`} rows={3} aria-invalid={!!errors.faqs?.[i]?.answer} {...register(`faqs.${i}.answer`)} />
            </Field>
            <div className="mt-3">
              <SampleToggle name={`faqs.${i}.sample`} control={control} />
            </div>
          </ItemBox>
        ))}
      </ListCard>

      <SaveBar dirty={isDirty} pending={pending} status={status} label="Save library" />
    </form>
  );
}
