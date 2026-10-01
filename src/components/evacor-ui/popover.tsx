// Popover: a panel of arbitrary content (a calendar, a searchable list, a filter form)
// opened from a trigger, on Base UI. Drawn with the same frame and motion as Menu and Select
// (`popupFrame`, `dropdownMotion`), and stacked like them: above a dialog, because most
// popovers open from inside one.
//
// Use it when the panel holds other controls. A Menu is a list of rows with `role="menu"`,
// typeahead and arrow-key handling that would swallow the keys of a field or a calendar put
// inside it; a Popover has none of that.
//
//   <Popover>
//     <PopoverTrigger render={<Button variant="secondary" />}>Filter</PopoverTrigger>
//     <PopoverContent padding="form" className="w-[280px]">
//       <PopoverTitle>Filter tasks</PopoverTitle>
//       <Input placeholder="Search" aria-label="Search" />
//       <PopoverClose render={<Button size="sm" />}>Done</PopoverClose>
//     </PopoverContent>
//   </Popover>
//
// Opened from a table cell, pass `modal` to <Popover> so an outside click closes it without
// also reaching the row behind (it also locks page scroll while open). `anchor` opens it from
// another element than the trigger; `matchTriggerWidth` makes it as wide as that element, for a
// list that hangs off a field.
import { Popover as BasePopover } from '@base-ui/react/popover';
import type { ComponentProps } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './cn';
import { dropdownMotion, layer, popupFrame } from './popup';

type WithClass<T> = Omit<T, 'className'> & { className?: string };

export const Popover = BasePopover.Root;
export const PopoverTrigger = BasePopover.Trigger;
export const PopoverClose = BasePopover.Close;

const popoverClasses = cva('outline-none', {
  variants: {
    /** The space round the content: the menu's 4px, none (a calendar brings its own), or a form's 14px. */
    padding: { menu: 'p-1', none: 'p-0', form: 'p-3.5' },
    /** As wide as the trigger (or `anchor`), or as wide as its content. */
    width: { content: '', trigger: 'w-(--anchor-width)' },
  },
  defaultVariants: { padding: 'menu', width: 'content' },
});

/** The classes of a popover's panel (frame, motion and padding), for code that draws one itself. */
export function popoverVariants(props?: VariantProps<typeof popoverClasses> & { glass?: boolean }): string {
  const { glass, ...variants } = props ?? {};
  return cn(popupFrame(glass), dropdownMotion, popoverClasses(variants));
}

export type PopoverContentProps = WithClass<ComponentProps<typeof BasePopover.Popup>> &
  VariantProps<typeof popoverClasses> & {
    side?: ComponentProps<typeof BasePopover.Positioner>['side'];
    align?: ComponentProps<typeof BasePopover.Positioner>['align'];
    sideOffset?: number;
    /** Along the edge: positive moves it inwards from the aligned edge. */
    alignOffset?: number;
    /** The element it opens from, when that is not the trigger. */
    anchor?: ComponentProps<typeof BasePopover.Positioner>['anchor'];
    /** `fixed` for a popover opened from a fixed or sticky bar, so it stays with the bar while the page scrolls. */
    positionMethod?: ComponentProps<typeof BasePopover.Positioner>['positionMethod'];
    /** Where it is rendered (default: the end of <body>). */
    container?: ComponentProps<typeof BasePopover.Portal>['container'];
    /** How it avoids the viewport's edges. By default it flips to the other side when there is no room. */
    collisionAvoidance?: ComponentProps<typeof BasePopover.Positioner>['collisionAvoidance'];
    /** As wide as the trigger or anchor: shorthand for `width="trigger"`. */
    matchTriggerWidth?: boolean;
    /** Brand theme: the page-overlay glass, for a popover opened from page content. */
    glass?: boolean;
  };

export function PopoverContent({
  className,
  side = 'bottom',
  align = 'start',
  sideOffset = 5,
  alignOffset = 0,
  anchor,
  positionMethod,
  container,
  collisionAvoidance,
  padding,
  width,
  matchTriggerWidth = false,
  glass = false,
  ...props
}: PopoverContentProps) {
  return (
    <BasePopover.Portal container={container}>
      <BasePopover.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        anchor={anchor}
        positionMethod={positionMethod}
        collisionAvoidance={collisionAvoidance}
        className={cn(layer.popup, 'outline-none')}
      >
        <BasePopover.Popup
          className={cn(
            popoverVariants({ padding, width: width ?? (matchTriggerWidth ? 'trigger' : 'content'), glass }),
            className,
          )}
          {...props}
        />
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}

/** A heading for the panel; it names the popover for assistive tech (`aria-labelledby`). */
export function PopoverTitle({ className, ...props }: WithClass<ComponentProps<typeof BasePopover.Title>>) {
  return (
    <BasePopover.Title className={cn('m-0 text-[15px] font-medium tracking-[-.01em] text-t1', className)} {...props} />
  );
}

export function PopoverDescription({ className, ...props }: WithClass<ComponentProps<typeof BasePopover.Description>>) {
  return <BasePopover.Description className={cn('m-0 text-[14px] leading-[1.5] text-t-sub', className)} {...props} />;
}
