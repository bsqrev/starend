// Dialog: the system's dialog on Base UI, drawn as `.ev-dialog` on `.ev-scrim`:
// 440px, centred with a 20px margin, popping in on the spring. Title, description
// and actions follow the handbook.
//
//   <Dialog open={open} onOpenChange={setOpen}>
//     <DialogContent>
//       <DialogTitle>Delete this workspace?</DialogTitle>
//       <DialogDescription>Every member loses access.</DialogDescription>
//       <DialogActions>
//         <DialogClose render={<Button variant="secondary" size="sm" />}>Cancel</DialogClose>
//         <Button size="sm" onClick={remove}>Delete</Button>
//       </DialogActions>
//     </DialogContent>
//   </Dialog>
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import type { ComponentProps, HTMLAttributes } from 'react';
import { cn } from './cn';
import { layer, popupFrame } from './popup';

type WithClass<T> = Omit<T, 'className'> & { className?: string };

export const Dialog = BaseDialog.Root;
export const DialogTrigger = BaseDialog.Trigger;
export const DialogClose = BaseDialog.Close;

export function DialogContent({
  className,
  glass = false,
  ...props
}: WithClass<ComponentProps<typeof BaseDialog.Popup>> & { glass?: boolean }) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop
        className={cn(
          'fixed inset-0 bg-scrim transition-opacity duration-(--dur-2) ease-(--ease-soft)',
          layer.dialog,
          'data-starting-style:opacity-0 data-ending-style:opacity-0',
        )}
      />
      <BaseDialog.Popup
        className={cn(
          popupFrame(glass),
          layer.dialog,
          'fixed inset-0 m-auto h-fit w-[min(440px,calc(100%-40px))] px-7 pt-[26px] pb-6 outline-none',
          'transition-[opacity,transform,filter] duration-(--dur-3) ease-(--spring)',
          'data-starting-style:translate-y-1.5 data-starting-style:scale-[.96] data-starting-style:opacity-0 data-starting-style:blur-[6px]',
          'data-ending-style:translate-y-1 data-ending-style:scale-[.98] data-ending-style:opacity-0',
          'data-ending-style:duration-(--dur-2) data-ending-style:ease-(--ease-in)',
          className,
        )}
        {...props}
      />
    </BaseDialog.Portal>
  );
}

export function DialogTitle({ className, ...props }: WithClass<ComponentProps<typeof BaseDialog.Title>>) {
  return <BaseDialog.Title className={cn('m-0 text-[20px] font-medium tracking-[-.02em]', className)} {...props} />;
}

export function DialogDescription({ className, ...props }: WithClass<ComponentProps<typeof BaseDialog.Description>>) {
  return (
    <BaseDialog.Description className={cn('m-0 mt-[9px] text-[15px] leading-[1.5] text-t-sub', className)} {...props} />
  );
}

/** The dialog's buttons, at its foot on the right: the safe one first, the commit last. */
export function DialogActions({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('mt-6 flex justify-end gap-2', className)} {...props} />;
}
