// Toaster and toast: the system's toasts, on Sonner (the stack's toast library). Mount one
// Toaster at the root of the app; call toast() from anywhere.
//
//   <Toaster />                                  once, in the root layout
//   toast('Saved');                              a toast, bottom centre, 28px up
//   toast.success('Invoice sent', { description: 'Acme Ltd has it.' })   the icon takes the status colour
//
// The look comes from shell/sonner.css (import it after tokens.css; README section 9): opaque
// --raised, a 1px --bd-active border, 3px, no shadow, 14px / 500, every type monochrome but
// its icon. Sonner keeps its own layout (a 356px column that stacks and swipes; full width
// on phones), so a toast is not a pixel copy of the old `.ev-toast`, only the same look.
import { Toaster as Sonner, type ToasterProps } from 'sonner';

export { toast } from 'sonner';

export function Toaster(props: ToasterProps) {
  return <Sonner position="bottom-center" offset={28} mobileOffset={{ bottom: 28 }} {...props} />;
}
