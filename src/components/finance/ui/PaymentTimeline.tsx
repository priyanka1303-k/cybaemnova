import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface Event {
  id: string;
  title: string;
  description?: ReactNode;
  timestamp: string | Date;
  tone?: 'default' | 'success' | 'warning' | 'destructive' | 'primary';
  icon?: ReactNode;
}

const toneCfg: Record<NonNullable<Event['tone']>, string> = {
  default: 'bg-muted text-muted-foreground',
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/15 text-warning',
  destructive: 'bg-destructive/15 text-destructive',
  primary: 'bg-primary/15 text-primary',
};

interface Props {
  events: Event[];
  className?: string;
  emptyText?: string;
}

export default function PaymentTimeline({ events, className, emptyText = 'No activity yet.' }: Props) {
  if (!events.length) {
    return <p className="text-sm text-muted-foreground py-6 text-center">{emptyText}</p>;
  }
  return (
    <ol className={cn('relative space-y-4 pl-6', className)}>
      <span className="absolute left-2.5 top-1 bottom-1 w-px bg-border" />
      {events.map((e) => (
        <li key={e.id} className="relative">
          <span
            className={cn(
              'absolute -left-6 top-1 h-5 w-5 rounded-full flex items-center justify-center ring-4 ring-background',
              toneCfg[e.tone || 'default']
            )}
          >
            {e.icon || <span className="h-1.5 w-1.5 rounded-full bg-current" />}
          </span>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-tight">{e.title}</p>
              {e.description && (
                <div className="text-xs text-muted-foreground mt-0.5">{e.description}</div>
              )}
            </div>
            <time className="text-[11px] text-muted-foreground whitespace-nowrap shrink-0 mt-0.5">
              {typeof e.timestamp === 'string'
                ? e.timestamp
                : new Date(e.timestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
            </time>
          </div>
        </li>
      ))}
    </ol>
  );
}
