import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  label: string;
  value: string;
  sub?: string;
  icon?: LucideIcon;
  tone?: 'default' | 'success' | 'warning' | 'info';
}

const toneMap: Record<NonNullable<Props['tone']>, string> = {
  default: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  success: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300',
  warning: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300',
  info: 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300',
};

export const KPI: React.FC<Props> = ({ label, value, sub, icon: Icon, tone = 'default' }) => (
  <Card className="border-border/60 rounded-xl shadow-[0_1px_2px_0_hsl(240_10%_4%/0.04)]">
    <CardContent className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">{label}</p>
          <p className="text-[22px] font-semibold tabular-nums mt-1 truncate tracking-tight">{value}</p>
          {sub && <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{sub}</p>}
        </div>
        {Icon && (
          <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', toneMap[tone])}>
            <Icon className="h-[18px] w-[18px]" />
          </div>
        )}
      </div>
    </CardContent>
  </Card>
);

export default KPI;
