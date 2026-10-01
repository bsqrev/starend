// Shared by every floating surface (menu, select, popover, dialog, tooltip): the frame, the
// motion and the stacking.
import { cn } from './cn';

/**
 * Where each kind of floating surface stacks. They are portalled to the end of <body>, so
 * these z-indexes are all that orders them, and the order is the point: a menu, a select or a
 * popover is opened from a control, and that control is often inside a dialog (a status menu in
 * a task dialog, a team select in a form), so a dropdown must sit ABOVE the dialog, and a
 * tooltip above the dropdown it hangs off. Below them all sit the shell's chrome (z-30 to z-45).
 * Written out in full so Tailwind finds each class.
 */
export const layer = {
  /** A dialog and its scrim. */
  dialog: 'z-60',
  /** A menu, a select's list or a popover: opened from inside a dialog as often as from a page. */
  popup: 'z-70',
  /** A tooltip, over whatever it labels. */
  tooltip: 'z-80',
} as const;

/**
 * The popup frame: opaque `--raised`, a 1px `--bd-active` edge, no shadow. With
 * `glass`, the Brand theme draws the page-overlay glass instead (suite-colors.css
 * `--overlay`): for a popup opened from page content rather than from the shell.
 */
export function popupFrame(glass = false): string {
  return cn(
    'rounded-[var(--r-panel)] border border-solid border-bd-active bg-raised shadow-none',
    glass &&
      "[[data-theme='brand']_&]:border-(--overlay-bd) [[data-theme='brand']_&]:[background:var(--overlay)] [[data-theme='brand']_&]:backdrop-blur-[40px] [[data-theme='brand']_&]:backdrop-saturate-150",
  );
}

/** A dropdown's motion: in from 4px above on --ease, out on --ease-in, from its anchor's edge. */
export const dropdownMotion = cn(
  'origin-(--transform-origin) transition-[opacity,transform] duration-(--dur-2) ease-(--ease)',
  'data-starting-style:-translate-y-1 data-starting-style:scale-[.97] data-starting-style:opacity-0',
  'data-ending-style:-translate-y-[3px] data-ending-style:scale-[.98] data-ending-style:opacity-0',
  'data-ending-style:duration-(--dur-1) data-ending-style:ease-(--ease-in)',
);

/** A row in a menu or a select's list. */
export const itemClasses = cn(
  'flex min-h-9 w-full cursor-pointer items-center gap-2.5 rounded-(--r) border-0 bg-transparent px-2.5 text-left outline-none',
  'text-[14px] tracking-[-.01em] text-t-body',
  'transition-[background,color] duration-(--dur-1) ease-(--ease)',
  'hover:bg-fill1 hover:text-t1 active:bg-fill2 data-highlighted:bg-fill1 data-highlighted:text-t1',
  'data-disabled:cursor-default data-disabled:opacity-40',
);

/** A small uppercase heading over a group of rows. */
export const labelClasses = 'px-1.5 pt-1 pb-2 text-[11px] font-medium tracking-[.12em] text-t-faint uppercase';
