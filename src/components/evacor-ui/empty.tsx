// Empty: the empty state, drawn exactly as the handbook's: centred in whatever space its
// panel has, an optional icon, a title, one or two lines, and one action.
//
//   <Empty icon={<FolderIcon />} title="No files yet." body="Files you upload show up here."
//          action={<Button variant="secondary" size="sm">Upload a file</Button>} />
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

export type EmptyProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
};

export function Empty({ title, body, action, icon, className, ...props }: EmptyProps) {
  return (
    <div
      className={cn('flex min-h-40 flex-1 flex-col items-center justify-center gap-1 px-4 py-6 text-center', className)}
      {...props}
    >
      {icon ? <div className="mb-2.5 text-t-icon">{icon}</div> : null}
      <div className="text-[15px] font-medium text-t1">{title}</div>
      {body ? <div className="max-w-[42ch] text-[13px] font-normal text-t-meta">{body}</div> : null}
      {action ? <div className="mt-3.5">{action}</div> : null}
    </div>
  );
}
