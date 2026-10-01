// Switch: the system's toggle (42x24 track, square knob) in Tailwind on Base UI,
// drawn exactly as `.ev-switch`. The knob travels on the spring.
//
//   <Switch checked={on} onCheckedChange={setOn} aria-label="Email alerts" />
import { Switch as BaseSwitch } from '@base-ui/react/switch';
import type { ComponentProps } from 'react';
import { cn } from './cn';

export type SwitchProps = Omit<ComponentProps<typeof BaseSwitch.Root>, 'className'> & { className?: string };

export function Switch({ className, ...props }: SwitchProps) {
  return (
    <BaseSwitch.Root
      className={cn(
        'flex h-6 w-[42px] shrink-0 cursor-pointer appearance-none justify-start rounded-(--r) border-0 bg-fill1 p-[3px]',
        'transition-[background] duration-(--dur-2) ease-(--ease) data-checked:bg-t1',
        className,
      )}
      {...props}
    >
      <BaseSwitch.Thumb
        className={cn(
          'size-[18px] rounded-(--r) border border-solid border-bd-active bg-surface',
          '[transition:transform_var(--dur-2)_var(--spring),background_var(--dur-2)_var(--ease),border-color_var(--dur-2)_var(--ease)]',
          'data-checked:translate-x-[18px] data-checked:border-transparent data-checked:bg-btn-fg',
        )}
      />
    </BaseSwitch.Root>
  );
}
