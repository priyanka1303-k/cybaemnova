import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface Props {
  left?: ReactNode;
  right: ReactNode;
  className?: string;
}

export default function FloatingActionBar({ left, right, className }: Props) {
  return (
    <div
      className={cn(
        'sticky bottom-4 z-30 mt-6 mx-auto max-w-5xl',
        className
      )}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-[hsl(var(--finance-glass-border))] bg-[hsl(var(--finance-glass))] backdrop-blur-xl shadow-[var(--shadow-finance-float)]">
        <div className="min-w-0 flex items-center gap-3 text-sm">{left}</div>
        <div className="flex items-center gap-2 shrink-0">{right}</div>
      </div>
    </div>
  );
}
