// Tooltip: a short label on hover or focus, on Base UI, drawn as `.ev-tooltip`
// (the ink chip, 13px). Wrap the app once in <TooltipProvider>.
//
//   <Tooltip>
//     <TooltipTrigger render={<IconButton aria-label="Share" />}><ShareIcon /></TooltipTrigger>
//     <TooltipContent>Copy link</TooltipContent>
//   </Tooltip>
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import type { ComponentProps } from 'react';
import { cn } from './cn';
import { layer } from './popup';

type WithClass<T> = Omit<T, 'className'> & { className?: string };

export const TooltipProvider = BaseTooltip.Provider;
export const Tooltip = BaseTooltip.Root;
export const TooltipTrigger = BaseTooltip.Trigger;

/** The chip itself, for anything that should look like a tooltip. */
export const tooltipClasses =
  'inline-flex items-center gap-[7px] rounded-(--r) bg-t1 px-2.5 py-[7px] text-[13px] font-normal text-btn-fg';

export function TooltipContent({
  className,
  side = 'top',
  sideOffset = 6,
  ...props
}: WithClass<ComponentProps<typeof BaseTooltip.Popup>> & {
  side?: ComponentProps<typeof BaseTooltip.Positioner>['side'];
  sideOffset?: number;
}) {
  return (
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner side={side} sideOffset={sideOffset} className={layer.tooltip}>
        <BaseTooltip.Popup
          className={cn(
            tooltipClasses,
            'origin-(--transform-origin) transition-[opacity,transform] duration-(--dur-1) ease-(--ease)',
            'data-starting-style:scale-[.96] data-starting-style:opacity-0 data-ending-style:opacity-0',
            className,
          )}
          {...props}
        />
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  );
}
