// Form: React Hook Form wiring for the system's fields, styled from tokens. `Form` is
// react-hook-form's own `FormProvider`; `FormField` wraps its `Controller`. The row
// (label, control, description, error) is `.ev-input`-styled but not a new recipe: it
// wires ids and `aria-*` onto whatever single field you give `FormControl` (Input,
// Textarea, Select, Checkbox, Choice...).
//
//   const form = useForm({ resolver: zodResolver(schema) });
//   <Form {...form}>
//     <form onSubmit={form.handleSubmit(onSubmit)}>
//       <FormField control={form.control} name="email" render={({ field }) => (
//         <FormItem>
//           <FormLabel>Email</FormLabel>
//           <FormControl><Input type="email" {...field} /></FormControl>
//           <FormDescription>We only use this to send receipts.</FormDescription>
//           <FormMessage />
//         </FormItem>
//       )} />
//     </form>
//   </Form>
//
// A destructive action stays a monochrome button (Never, CLAUDE.md); FormMessage's crimson
// is destructive TEXT, the one case shadcn.css's own `--destructive` mapping already covers.
'use client';

import {
  cloneElement,
  createContext,
  useContext,
  useId,
  type HTMLAttributes,
  type LabelHTMLAttributes,
  type ReactElement,
} from 'react';
import {
  Controller,
  FormProvider,
  useFormContext,
  useFormState,
  type ControllerProps,
  type FieldPath,
  type FieldValues,
} from 'react-hook-form';
import { cn } from './cn';

export const Form = FormProvider;

interface FormFieldContextValue {
  name: string;
}
const FormFieldContext = createContext<FormFieldContextValue | null>(null);

export function FormField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>(props: ControllerProps<TFieldValues, TName>) {
  return (
    <FormFieldContext.Provider value={{ name: props.name }}>
      <Controller {...props} />
    </FormFieldContext.Provider>
  );
}

interface FormItemContextValue {
  id: string;
}
const FormItemContext = createContext<FormItemContextValue | null>(null);

export function useFormField() {
  const fieldContext = useContext(FormFieldContext);
  const itemContext = useContext(FormItemContext);
  const { getFieldState } = useFormContext();
  if (!fieldContext) throw new Error('useFormField must be used within <FormField>');
  if (!itemContext) throw new Error('useFormField must be used within <FormItem>');
  const formState = useFormState({ name: fieldContext.name });
  const fieldState = getFieldState(fieldContext.name, formState);
  const { id } = itemContext;
  return {
    id,
    name: fieldContext.name,
    formItemId: `${id}-form-item`,
    formDescriptionId: `${id}-form-item-description`,
    formMessageId: `${id}-form-item-message`,
    ...fieldState,
  };
}

export function FormItem({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const id = useId();
  return (
    <FormItemContext.Provider value={{ id }}>
      <div className={cn('space-y-1.5', className)} {...props} />
    </FormItemContext.Provider>
  );
}

export function FormLabel({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  const { formItemId } = useFormField();
  return <label htmlFor={formItemId} className={cn('block text-[13px] font-medium text-t1', className)} {...props} />;
}

/** Wires id, aria-describedby and aria-invalid onto its one child: give it exactly one field element. */
export function FormControl({ children }: { children: ReactElement }) {
  const { formItemId, formDescriptionId, formMessageId, error } = useFormField();
  return cloneElement(children, {
    id: formItemId,
    'aria-describedby': error ? `${formDescriptionId} ${formMessageId}` : formDescriptionId,
    'aria-invalid': !!error,
  } as Record<string, unknown>);
}

export function FormDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  const { formDescriptionId } = useFormField();
  return <p id={formDescriptionId} className={cn('text-[13px] text-t-meta', className)} {...props} />;
}

export function FormMessage({ className, children, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  const { error, formMessageId } = useFormField();
  const body = error ? String(error.message ?? '') : children;
  if (!body) return null;
  return (
    <p
      id={formMessageId}
      role="alert"
      className={cn('text-[13px] font-medium text-ind-crimson-b', className)}
      {...props}
    >
      {body}
    </p>
  );
}
