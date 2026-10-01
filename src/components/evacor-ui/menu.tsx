// Menu: the system's dropdown menu on Base UI, drawn exactly as `.ev-menu` and
// `.ev-menu-item`. It opens under its trigger, 5px below, as wide as the trigger.
//
//   <Menu>
//     <MenuTrigger render={<Button variant="secondary" />}>Workspace</MenuTrigger>
//     <MenuContent>
//       <MenuGroup>
//         <MenuLabel>Switch to</MenuLabel>
//         <MenuRadioGroup value={id} onValueChange={setId}>
//           <MenuRadioItem value="bsq">Brandsquare</MenuRadioItem>
//         </MenuRadioGroup>
//       </MenuGroup>
//       <MenuSeparator />
//       <MenuItem onClick={signOut}>Sign out</MenuItem>
//     </MenuContent>
//   </Menu>
import { Menu as BaseMenu } from '@base-ui/react/menu';
import type { ComponentProps } from 'react';
import { cn } from './cn';
import { dropdownMotion, itemClasses, labelClasses, layer, popupFrame } from './popup';

type WithClass<T> = Omit<T, 'className'> & { className?: string };

export const Menu = BaseMenu.Root;
export const MenuTrigger = BaseMenu.Trigger;
export const MenuGroup = BaseMenu.Group;
export const MenuRadioGroup = BaseMenu.RadioGroup;

export type MenuContentProps = WithClass<ComponentProps<typeof BaseMenu.Popup>> & {
  side?: ComponentProps<typeof BaseMenu.Positioner>['side'];
  align?: ComponentProps<typeof BaseMenu.Positioner>['align'];
  sideOffset?: number;
  /** Along the edge: positive moves it inwards from the aligned edge. */
  alignOffset?: number;
  /** The element it opens from, when that is not the trigger (the shell's menus open from the tray). */
  anchor?: ComponentProps<typeof BaseMenu.Positioner>['anchor'];
  /** `fixed` for a menu opened from a fixed or sticky bar, so it stays with the bar while the page scrolls. */
  positionMethod?: ComponentProps<typeof BaseMenu.Positioner>['positionMethod'];
  /**
   * Where it is rendered (default: the end of <body>). The shell renders its menus inside the
   * bar they hang from, as the recipe did, so they share its stacking, scope and pixel grid;
   * the portal's own element then takes no room there.
   */
  container?: ComponentProps<typeof BaseMenu.Portal>['container'];
  /** How it avoids the viewport's edges. By default it flips to the other side when there is no room. */
  collisionAvoidance?: ComponentProps<typeof BaseMenu.Positioner>['collisionAvoidance'];
  /** As wide as the trigger (default), or as wide as its content. */
  matchTriggerWidth?: boolean;
  /** Brand theme: the page-overlay glass, for a menu opened from page content. */
  glass?: boolean;
};

export function MenuContent({
  className,
  side = 'bottom',
  align = 'start',
  sideOffset = 5,
  alignOffset = 0,
  anchor,
  positionMethod,
  container,
  collisionAvoidance,
  matchTriggerWidth = true,
  glass = false,
  ...props
}: MenuContentProps) {
  return (
    <BaseMenu.Portal container={container} className={container ? 'contents' : undefined}>
      <BaseMenu.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        anchor={anchor}
        positionMethod={positionMethod}
        collisionAvoidance={collisionAvoidance}
        className={cn(layer.popup, 'outline-none')}
      >
        <BaseMenu.Popup
          className={cn(
            popupFrame(glass),
            dropdownMotion,
            'p-1 outline-none',
            matchTriggerWidth && 'w-(--anchor-width)',
            className,
          )}
          {...props}
        />
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
}

export function MenuItem({ className, ...props }: WithClass<ComponentProps<typeof BaseMenu.Item>>) {
  return <BaseMenu.Item className={cn(itemClasses, className)} {...props} />;
}

/** A row that is a link (`render={<Link href="..." />}` for a router link). */
export function MenuLinkItem({ className, ...props }: WithClass<ComponentProps<typeof BaseMenu.LinkItem>>) {
  return <BaseMenu.LinkItem className={cn(itemClasses, className)} {...props} />;
}

/** A choice among several; the chosen one is filled and set in 500. */
export function MenuRadioItem({ className, ...props }: WithClass<ComponentProps<typeof BaseMenu.RadioItem>>) {
  return (
    <BaseMenu.RadioItem
      className={cn(itemClasses, 'data-checked:bg-fill1 data-checked:font-medium data-checked:text-t1', className)}
      {...props}
    />
  );
}

/** An on/off row; on is filled and set in 500. */
export function MenuCheckboxItem({ className, ...props }: WithClass<ComponentProps<typeof BaseMenu.CheckboxItem>>) {
  return (
    <BaseMenu.CheckboxItem
      className={cn(itemClasses, 'data-checked:bg-fill1 data-checked:font-medium data-checked:text-t1', className)}
      {...props}
    />
  );
}

export function MenuLabel({ className, ...props }: WithClass<ComponentProps<typeof BaseMenu.GroupLabel>>) {
  return <BaseMenu.GroupLabel className={cn(labelClasses, className)} {...props} />;
}

/** A thin rule between groups of rows (`role="separator"`). */
export function MenuSeparator({ className, ...props }: WithClass<ComponentProps<typeof BaseMenu.Separator>>) {
  return <BaseMenu.Separator className={cn('mx-1.5 my-1 h-px shrink-0 border-0 bg-bd-rule', className)} {...props} />;
}
