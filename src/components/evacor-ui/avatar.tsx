// Avatar, Presence and AvatarButton: drawn exactly as `.ev-avatar` (+ `--sm` `--md`
// `--lg`), `.ev-presence` and `.ev-avatar-btn`. Round is only for avatars and dots.
//
//   <Avatar>KS</Avatar>                         32px initials (size="sm" 26, "md" 36, "lg" 38)
//   <Avatar size="md" src={user.image} />       a photo (the initials are not drawn)
//   <Presence><Avatar size="lg">KS</Avatar></Presence>        with the online dot
//   <AvatarButton aria-expanded={open} aria-haspopup="menu" aria-label="Account: Khaled">KS</AvatarButton>
//
// AvatarButton is the 32px account button: a ring shows while its menu is open or under a
// pointer, and it presses in. With `src` it draws the photo inside the ring.
import type { ButtonHTMLAttributes, HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './cn';

const avatarClasses = cva(
  'flex shrink-0 items-center justify-center rounded-full bg-avatar font-medium text-avatar-fg',
  {
    variants: {
      size: {
        default: 'size-8 text-[12px]',
        sm: 'size-[26px] text-[11px]',
        md: 'size-9 text-[13px]',
        lg: 'size-[38px] text-[14px]',
      },
    },
    defaultVariants: { size: 'default' },
  },
);

/** The classes of an avatar of this size, for another element. */
export function avatarVariants(props?: VariantProps<typeof avatarClasses>): string {
  return cn(avatarClasses(props));
}

export type AvatarProps = HTMLAttributes<HTMLElement> &
  VariantProps<typeof avatarClasses> & {
    /** A photo: drawn cropped to the circle instead of the initials. */
    src?: string | null;
  };

export function Avatar({ className, size, src, children, ...props }: AvatarProps) {
  const cls = cn(avatarVariants({ size }), className);
  if (src) {
    return <img className={cn(cls, 'overflow-hidden object-cover')} src={src} alt="" {...props} />;
  }
  return (
    <span className={cls} {...props}>
      {children}
    </span>
  );
}

/** The online dot at an avatar's lower right: 11px, ringed 2px in the surface colour. */
export const presenceClasses = cn(
  'relative shrink-0',
  'after:absolute after:-right-px after:-bottom-px after:box-content after:size-[11px] after:rounded-full',
  'after:border-2 after:border-solid after:border-surface after:bg-t1',
);

export function Presence({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn(presenceClasses, className)} {...props} />;
}

export const avatarButtonClasses = cn(
  avatarVariants(),
  'm-0 cursor-pointer appearance-none border-0 p-0 font-[family-name:inherit] leading-[inherit]',
  '[outline:2px_solid_transparent] outline-offset-0',
  '[transition:outline-color_var(--dur-1)_var(--ease),scale_var(--dur-2)_var(--spring)]',
  'hover:outline-bd-active aria-expanded:outline-bd-active',
  'active:scale-[.94] active:[transition:outline-color_var(--dur-1)_var(--ease),scale_var(--dur-1)_var(--ease)]',
);

export type AvatarButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** A photo, drawn inside the ring instead of the initials. */
  src?: string | null;
};

export function AvatarButton({ className, src, children, type = 'button', ...props }: AvatarButtonProps) {
  return (
    <button type={type} className={cn(avatarButtonClasses, src && 'overflow-hidden', className)} {...props}>
      {src ? <img src={src} alt="" className="block size-full rounded-[inherit] object-cover" /> : children}
    </button>
  );
}
