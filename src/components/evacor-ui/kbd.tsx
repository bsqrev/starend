// Kbd: a keyboard shortcut chip ("Ctrl K"), drawn exactly as `.ev-kbd`. Hidden on touch screens.
import type { HTMLAttributes } from 'react';
import { cn } from './cn';

export function Kbd({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        'flex h-[22px] shrink-0 items-center rounded-(--r) border border-solid border-bd-chip bg-fill1 px-[7px]',
        'font-[family-name:inherit] text-[11px] font-medium text-t-muted',
        'pointer-coarse:hidden! [@media(hover:none)]:hidden!',
        className,
      )}
      {...props}
    />
  );
}
