import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  kpis?: ReactNode;
  className?: string;
}

/**
 * Shared PageHeader — the canonical header for module pages.
 * Vercel/shadcn slate aesthetic: tight type scale, neutral, no decoration.
 */
export default function PageHeader({ title, subtitle, actions, kpis, className }: PageHeaderProps) {
  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
        <div className="min-w-0">
          <h1 className="text-[22px] font-semibold tracking-tight text-foreground leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </div>
      {kpis && <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{kpis}</div>}
    </div>
  );
}
