// Button and IconButton: the system's buttons in Tailwind, drawn exactly as the
// `.ev-btn` and `.ev-icon-btn` recipes in tokens.css (the visual baseline proves it).
//
//   <Button variant="accent">Save</Button>        the ONE commit action on a screen
//   <Button>Solid</Button> · variant="secondary" · variant="ghost"
//   <Button size="sm">...</Button>                 34px, for hero actions and toolbars
//   <a className={buttonVariants({ variant: 'secondary' })} href="...">Open</a>
//   <IconButton aria-label="Add"><PlusIcon /></IconButton>   40px (size="sm": 36px)
//   <Button ref={buttonRef}>...</Button>                    `ref` is a plain prop in React 19
//
// Motion reads the tokens (--dur-*, --ease, --spring), so it follows the system too.
import type { ButtonHTMLAttributes, Ref } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './cn';

const buttonClasses = cva(
  [
    'inline-block cursor-pointer rounded-[var(--r-panel)] border-0 font-[family-name:inherit] text-[15px] font-medium no-underline shadow-none',
    'transition-transform duration-(--dur-1) ease-(--ease) active:scale-[.97]',
    'disabled:cursor-default disabled:opacity-40 disabled:active:scale-100',
    'aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:active:scale-100',
  ],
  {
    variants: {
      variant: {
        /** Monochrome, the default primary. */
        solid: 'bg-btn-bg px-5 py-3 text-btn-fg hover:text-btn-fg',
        /** Same as solid; kept for code that names it. */
        fill: 'bg-btn-bg px-5 py-3 text-btn-fg hover:text-btn-fg',
        /** The brand accent. At most one per screen, on the main commit action. */
        accent: [
          // Tokens read directly, not through the theme's `accent` colour (shadcn.css makes that its
          // hover fill) nor --accent-grad (defined only in colors/suite-colors.css).
          'border border-solid border-(--accent-hover) bg-(--accent) bg-[linear-gradient(180deg,var(--accent-a)_0%,var(--accent)_100%)]',
          'px-[19px] py-[11px] text-(--accent-fg) hover:text-(--accent-fg)',
          'transition-[filter,transform] duration-(--dur-2) ease-(--spring)',
          // not-disabled, not `enabled`: a link styled as the accent is never :enabled, and must darken too.
          'not-disabled:not-aria-disabled:hover:bg-(--accent-hover) not-disabled:not-aria-disabled:hover:bg-none',
          'not-disabled:not-aria-disabled:hover:brightness-95',
          'disabled:border-bd-inner disabled:bg-muted disabled:bg-none disabled:text-t-faint disabled:filter-none',
          'aria-disabled:border-transparent aria-disabled:bg-muted aria-disabled:bg-none aria-disabled:text-t-faint aria-disabled:filter-none',
        ],
        /** Outlined on the subtle fill. */
        secondary: [
          'rounded-(--r) border border-solid border-bd-chip bg-subtle px-[19px] py-[11px] text-t1 hover:text-t1',
          'transition-[border-color,transform] duration-(--dur-2) ease-(--ease) hover:border-t1',
        ],
        /** Text only, until hovered. */
        ghost: [
          'rounded-(--r) bg-transparent px-5 py-3 text-t3',
          'transition-[background,color] duration-(--dur-2) ease-(--ease) hover:bg-fill3 hover:text-t1',
        ],
      },
      size: {
        default: '',
        sm: 'inline-flex h-[34px] items-center gap-1.5 px-3.5 py-0 text-[13px]',
      },
    },
    compoundVariants: [{ size: 'sm', variant: ['accent', 'secondary'], className: 'px-[13px]' }],
    defaultVariants: { variant: 'solid', size: 'default' },
  },
);

/**
 * The classes for a button of this variant and size, conflicts already resolved
 * (a variant's border, radius and transition replace the base ones), so they are
 * right on any element: `<a className={buttonVariants({ variant: 'secondary' })}>`.
 */
export function buttonVariants(props?: VariantProps<typeof buttonClasses>): string {
  return cn(buttonClasses(props));
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonClasses> & {
    /** The `<button>`. A plain prop in React 19; React 18 does not pass `ref` to a function component. */
    ref?: Ref<HTMLButtonElement>;
  };

export function Button({ className, variant, size, type = 'button', ref, ...props }: ButtonProps) {
  return <button ref={ref} type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

const iconButtonClasses = cva(
  [
    'm-0 inline-flex shrink-0 cursor-pointer appearance-none items-center justify-center p-0 font-[family-name:inherit] leading-[inherit]',
    'rounded-(--r) border border-solid border-bd-input bg-surface text-t-nav',
    'transition-[background,color,border-color,transform] duration-(--dur-1) ease-(--ease)',
    'hover:border-bd-active hover:bg-fill1 hover:text-t1 active:scale-[.94]',
    // A 44px hit area around the button on touch screens.
    'pointer-coarse:relative pointer-coarse:before:absolute pointer-coarse:before:-inset-1.5 pointer-coarse:before:content-[""]',
  ],
  {
    variants: { size: { default: 'size-10', sm: 'size-9' } },
    defaultVariants: { size: 'default' },
  },
);

/** The classes for an icon button of this size, for use on another element. */
export function iconButtonVariants(props?: VariantProps<typeof iconButtonClasses>): string {
  return cn(iconButtonClasses(props));
}

export type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof iconButtonClasses> & {
    /** The `<button>`. A plain prop in React 19. */
    ref?: Ref<HTMLButtonElement>;
  };

export function IconButton({ className, size, type = 'button', ref, ...props }: IconButtonProps) {
  return <button ref={ref} type={type} className={cn(iconButtonVariants({ size }), className)} {...props} />;
}
