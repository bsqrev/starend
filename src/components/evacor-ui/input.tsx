// Input: the system's text field in Tailwind, drawn exactly as `.ev-input`.
//
//   <Input placeholder="Search" icon={<SearchIcon />} aria-label="Search" />
//   <Input defaultValue="Filled" disabled />
//   <Input ref={fieldRef} />       the ref is the <input>, not the frame (React 19: `ref` is a prop)
//
// The frame is a <label>, so a click anywhere in it (the icon included) focuses the field.
// Its border and fill change while the field has focus, as the recipe does.
import type { InputHTMLAttributes, ReactNode, Ref } from 'react';
import { cn } from './cn';

export const inputFrameClasses = cn(
  'flex items-center gap-2.5 rounded-(--r) border border-solid border-bd-input bg-subtle px-3.5 py-3',
  'text-[15px] font-normal text-t1',
  'transition-[border-color,background] duration-(--dur-2) ease-(--ease)',
  'focus-within:border-t1 focus-within:bg-surface',
  'data-disabled:bg-muted data-disabled:text-t-faint',
  '[&>svg]:shrink-0 [&>svg]:text-t-icon',
);

export const inputFieldClasses =
  'min-w-0 flex-1 border-0 bg-transparent p-0 font-[family-name:inherit] text-inherit outline-none placeholder:text-t-faint';

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  /** A 16-18px outline icon (currentColor), drawn before the field. */
  icon?: ReactNode;
  /** Classes for the frame (layout: width, margin). The field itself takes `inputClassName`. */
  className?: string;
  inputClassName?: string;
  /** The `<input>` element (not the frame). A plain prop in React 19; React 18 does not pass `ref` to a function component. */
  ref?: Ref<HTMLInputElement>;
};

export function Input({ icon, className, inputClassName, disabled, ref, ...props }: InputProps) {
  return (
    <label className={cn(inputFrameClasses, className)} data-disabled={disabled ? '' : undefined}>
      {icon}
      <input ref={ref} className={cn(inputFieldClasses, inputClassName)} disabled={disabled} {...props} />
    </label>
  );
}
