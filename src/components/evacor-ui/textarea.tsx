// Textarea: the system's multi-line field, the same frame as Input (`.ev-input`) with
// its own min-height and vertical resize.
//
//   <Textarea placeholder="Add a note" rows={4} />
import type { Ref, TextareaHTMLAttributes } from 'react';
import { cn } from './cn';
import { inputFieldClasses, inputFrameClasses } from './input';

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  /** Classes for the frame (layout: width, margin). The field itself takes `textareaClassName`. */
  className?: string;
  textareaClassName?: string;
  /** The `<textarea>` element (not the frame). A plain prop in React 19. */
  ref?: Ref<HTMLTextAreaElement>;
};

export function Textarea({ className, textareaClassName, disabled, rows = 3, ref, ...props }: TextareaProps) {
  return (
    <div className={cn(inputFrameClasses, 'h-auto items-start', className)} data-disabled={disabled ? '' : undefined}>
      <textarea
        ref={ref}
        className={cn(inputFieldClasses, 'resize-y leading-[1.5]', textareaClassName)}
        disabled={disabled}
        rows={rows}
        {...props}
      />
    </div>
  );
}
