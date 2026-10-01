// Checkbox, Radio and Choice: the system's small controls in Tailwind on Base UI,
// drawn exactly as `.ev-check`, `.ev-radio` and `.ev-choice`.
//
//   <Choice><Checkbox defaultChecked /> Remember me</Choice>      a labelled row; the whole row toggles
//   <RadioGroup defaultValue="monthly" className="flex gap-2.5">
//     <Choice><Radio value="monthly" /> Monthly</Choice>
//     <Choice><Radio value="yearly" /> Yearly</Choice>
//   </RadioGroup>
//
// The tick and the radio's dot spring in; the radio is the only round control besides avatars and dots.
import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import { Radio as BaseRadio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import type { ComponentProps, LabelHTMLAttributes } from 'react';
import { cn } from './cn';

type WithClass<T> = Omit<T, 'className'> & { className?: string };

const box =
  'flex size-4 shrink-0 cursor-pointer items-center justify-center border border-solid border-bd-active bg-surface';

export function Checkbox({ className, ...props }: WithClass<ComponentProps<typeof BaseCheckbox.Root>>) {
  return (
    <BaseCheckbox.Root
      className={cn(
        box,
        'rounded-(--r) text-btn-fg transition-[background,border-color] duration-(--dur-2) ease-(--ease)',
        'data-checked:border-t1 data-checked:bg-t1',
        className,
      )}
      {...props}
    >
      <BaseCheckbox.Indicator
        keepMounted
        className="flex scale-0 transition-transform duration-(--dur-2) ease-(--spring) data-checked:scale-100"
      >
        <svg
          width="10"
          height="10"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M2 6.4l2.6 2.6L10 3.4" />
        </svg>
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  );
}

export function RadioGroup({ className, ...props }: WithClass<ComponentProps<typeof BaseRadioGroup>>) {
  return <BaseRadioGroup className={className} {...props} />;
}

export function Radio({ className, ...props }: WithClass<ComponentProps<typeof BaseRadio.Root>>) {
  return (
    <BaseRadio.Root
      className={cn(
        box,
        'rounded-full transition-[border-color] duration-(--dur-2) ease-(--ease) data-checked:border-t1',
        className,
      )}
      {...props}
    >
      <BaseRadio.Indicator
        keepMounted
        className="size-2 scale-0 rounded-full bg-t1 transition-transform duration-(--dur-2) ease-(--spring) data-checked:scale-100"
      />
    </BaseRadio.Root>
  );
}

/** A labelled checkbox, radio or switch row: the whole row is the control. */
export function Choice({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-[11px] rounded-(--r) px-0 py-[9px] text-[14px] text-t-body',
        className,
      )}
      {...props}
    />
  );
}
