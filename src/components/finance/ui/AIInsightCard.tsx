import { ReactNode } from 'react';
import { Sparkles, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface Props {
  title: string;
  description: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'ai' | 'success' | 'warning' | 'destructive';
  className?: string;
}

const toneCfg = {
  ai: { ring: 'hsl(var(--finance-ai))', bg: 'bg-[hsl(var(--finance-ai))]/5', border: 'border-[hsl(var(--finance-ai))]/20' },
  success: { ring: 'hsl(var(--success))', bg: 'bg-success/5', border: 'border-success/20' },
  warning: { ring: 'hsl(var(--warning))', bg: 'bg-warning/5', border: 'border-warning/20' },
  destructive: { ring: 'hsl(var(--destructive))', bg: 'bg-destructive/5', border: 'border-destructive/20' },
};

export default function AIInsightCard({
  title,
  description,
  actionLabel,
  onAction,
  tone = 'ai',
  className,
}: Props) {
  const cfg = toneCfg[tone];
  return (
    <div
      className={cn(
        'relative rounded-xl border p-4 overflow-hidden',
        cfg.bg,
        cfg.border,
        className
      )}
    >
      <div
        className="absolute -top-12 -right-12 h-32 w-32 rounded-full opacity-20 blur-2xl"
        style={{ background: cfg.ring }}
      />
      <div className="flex items-start gap-3">
        <div
          className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: `linear-gradient(135deg, ${cfg.ring}, ${cfg.ring}80)` }}
        >
          <Sparkles className="h-4 w-4 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-tight">{title}</p>
          <div className="text-xs text-muted-foreground mt-1 leading-relaxed">{description}</div>
          {actionLabel && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onAction}
              className="mt-2 h-7 px-2 text-xs font-semibold hover:bg-background/60"
              style={{ color: cfg.ring }}
            >
              {actionLabel} <ChevronRight className="h-3 w-3 ml-0.5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
