// Nav, NavItem, NavGroup, NavLabel and NavCount: the rail's navigation, drawn exactly as
// `.ev-nav`, `.ev-nav-item`, `.ev-nav-group` (a Card), `.ev-nav-label` and `.ev-nav-count`.
//
//   <NavGroup>
//     <NavLabel>Overview</NavLabel>                       Title Case, never uppercase
//     <Nav aria-label="Overview">
//       <NavItem href="/" current>Dashboard</NavItem>     the page you are on: fill + ink bar
//       <NavItem href="/invoices" count={12}>Invoices</NavItem>
//       <NavItem as={Link} href="/people">People</NavItem>   any link component (next/link)
//     </Nav>
//   </NavGroup>
//
// `current` sets aria-current="page" (the recipe's state); an item can also be a
// <button> (`as="button"`). `navItemClasses` and `navLabelClasses` style other elements,
// e.g. a collapsible group's label drawn as a button.
import type { ComponentPropsWithoutRef, ElementType, HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';
import { cardClasses } from './card';

export function Nav({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <nav className={cn('relative flex flex-col gap-0.5', className)} {...props} />;
}

export const navItemClasses = cn(
  'relative z-1 m-0 flex w-full cursor-pointer appearance-none items-center gap-3 rounded-(--r) border-0 bg-transparent py-[11px] pr-3 pl-3.5 no-underline',
  'font-[family-name:inherit] text-[15px] leading-[inherit] font-normal tracking-[-.01em] text-t-nav',
  'transition-[background,color] duration-(--dur-2) ease-(--ease)',
  // The ink bar at the left edge: grows in when the item becomes the current page.
  'before:absolute before:top-[11px] before:bottom-[11px] before:left-1 before:w-[3px] before:rounded-full before:bg-t1',
  'before:scale-y-[.3] before:opacity-0 before:transition-[opacity,scale] before:duration-(--dur-2) before:ease-(--ease)',
  'aria-[current=page]:bg-fill1 aria-[current=page]:font-medium aria-[current=page]:text-t1',
  'aria-[current=page]:before:scale-y-100 aria-[current=page]:before:opacity-100',
  'hover:not-aria-[current=page]:bg-fill2 hover:not-aria-[current=page]:text-t1',
);

export type NavItemProps<T extends ElementType = 'a'> = {
  /** The element or link component to draw: `a` (default), `button`, or e.g. next/link. */
  as?: T;
  /** The page you are on (aria-current="page"). */
  current?: boolean;
  /** A count at the row's end. */
  count?: ReactNode;
  className?: string;
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<T>, 'as' | 'className' | 'children'>;

export function NavItem<T extends ElementType = 'a'>({
  as,
  current = false,
  count,
  className,
  children,
  ...props
}: NavItemProps<T>) {
  const Tag: ElementType = as ?? 'a';
  return (
    <Tag
      className={cn(navItemClasses, className)}
      aria-current={current ? 'page' : undefined}
      {...(Tag === 'button' ? { type: 'button' } : null)}
      {...props}
    >
      {children}
      {count !== undefined && count !== null ? <NavCount>{count}</NavCount> : null}
    </Tag>
  );
}

export function NavCount({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn('ml-auto text-[13px] font-normal text-t-faint tabular-nums', className)} {...props} />;
}

export const navLabelClasses = 'px-2 pb-2 text-[11px] font-medium tracking-[.12em] text-t-faint';

export function NavLabel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn(navLabelClasses, className)} {...props} />;
}

/** A card holding a label and up to seven rows. */
export function NavGroup({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="card" className={cn(cardClasses(), 'px-2.5 py-3', className)} {...props} />;
}
