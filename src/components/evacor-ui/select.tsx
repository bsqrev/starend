// Select: the system's select on Base UI. The trigger is an Input frame with a caret
// that turns while open (`.ev-input.ev-select`); the list is a menu under it
// (`.ev-menu`), the chosen row filled, set in 500 and ticked.
//
//   <Select value={period} onValueChange={setPeriod} items={PERIODS}>
//     <SelectTrigger aria-label="Period"><SelectValue /></SelectTrigger>
//     <SelectContent>
//       {PERIODS.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
//     </SelectContent>
//   </Select>
import { Select as BaseSelect } from '@base-ui/react/select';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from './cn';
import { inputFrameClasses } from './input';
import { dropdownMotion, itemClasses, layer, popupFrame } from './popup';

type WithClass<T> = Omit<T, 'className'> & { className?: string };

export const Select = BaseSelect.Root;

export function SelectTrigger({
  className,
  children,
  ...props
}: WithClass<ComponentProps<typeof BaseSelect.Trigger>> & { children?: ReactNode }) {
  return (
    <BaseSelect.Trigger
      className={cn(
        inputFrameClasses,
        'w-full cursor-pointer text-left font-[family-name:inherit] data-popup-open:border-t1 data-popup-open:bg-surface',
        className,
      )}
      {...props}
    >
      {children}
      <BaseSelect.Icon className="ml-auto flex shrink-0 text-t-icon transition-transform duration-(--dur-2) ease-(--ease) in-data-popup-open:rotate-180">
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden
        >
          <path d="M3 5.2l4 4 4-4" />
        </svg>
      </BaseSelect.Icon>
    </BaseSelect.Trigger>
  );
}

export function SelectValue({ className, ...props }: WithClass<ComponentProps<typeof BaseSelect.Value>>) {
  return <BaseSelect.Value className={cn('min-w-0 flex-1', className)} {...props} />;
}

export function SelectContent({
  className,
  glass = false,
  collisionAvoidance,
  ...props
}: WithClass<ComponentProps<typeof BaseSelect.Popup>> & {
  glass?: boolean;
  /** How the list avoids the viewport's edges. By default it flips above the field when there is no room below. */
  collisionAvoidance?: ComponentProps<typeof BaseSelect.Positioner>['collisionAvoidance'];
}) {
  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner
        alignItemWithTrigger={false}
        side="bottom"
        align="start"
        sideOffset={5}
        collisionAvoidance={collisionAvoidance}
        className={cn(layer.popup, 'outline-none')}
      >
        <BaseSelect.Popup
          className={cn(popupFrame(glass), dropdownMotion, 'w-(--anchor-width) p-1 outline-none', className)}
          {...props}
        />
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}

export function SelectItem({ className, children, ...props }: WithClass<ComponentProps<typeof BaseSelect.Item>>) {
  return (
    <BaseSelect.Item
      className={cn(itemClasses, 'data-selected:bg-fill1 data-selected:font-medium data-selected:text-t1', className)}
      {...props}
    >
      <BaseSelect.ItemText className="flex-1">{children}</BaseSelect.ItemText>
      <BaseSelect.ItemIndicator className="flex">
        <svg
          width="13"
          height="13"
          viewBox="0 0 14 14"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M2.4 7.4l3 3L11.6 4" />
        </svg>
      </BaseSelect.ItemIndicator>
    </BaseSelect.Item>
  );
}
