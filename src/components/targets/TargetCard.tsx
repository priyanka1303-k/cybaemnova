import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Target as TargetIcon, TrendingUp, Calendar } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { PERIOD_LABELS, TYPE_LABELS, type TargetWithAchievement } from '@/hooks/useTargets';

interface Props {
  target: TargetWithAchievement;
  onClick?: () => void;
  showUser?: boolean;
}

const colorFor = (pct: number) => {
  if (pct >= 100) return 'bg-green-500';
  if (pct >= 50) return 'bg-amber-500';
  return 'bg-red-500';
};

const TargetCard: React.FC<Props> = ({ target, onClick, showUser }) => {
  const a = target.achievement;
  const pct = a?.achievement_percent || 0;
  const eff = a?.effective_target || target.target_amount;
  const achieved = a?.achieved_revenue || 0;
  const remaining = a?.remaining_amount || Math.max(eff - achieved, 0);

  return (
    <Card
      onClick={onClick}
      className={cn('cursor-pointer hover:shadow-md transition-shadow border-border/60', onClick && 'hover:border-primary/40')}
    >
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            {showUser && (
              <p className="text-xs font-medium text-foreground/80">{target.user_name || 'Unknown user'}</p>
            )}
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <TargetIcon className="h-3 w-3" /> {TYPE_LABELS[target.target_type]}
              <span>·</span>
              <Calendar className="h-3 w-3" /> {PERIOD_LABELS[target.target_period]}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {format(new Date(target.target_start_date), 'd MMM')} – {format(new Date(target.target_end_date), 'd MMM yyyy')}
            </p>
          </div>
          <Badge variant="outline" className={cn(
            'text-[10px] capitalize',
            pct >= 100 && 'border-green-500/40 text-green-600',
            pct >= 50 && pct < 100 && 'border-amber-500/40 text-amber-600',
            pct < 50 && 'border-red-500/40 text-red-600',
          )}>
            {a?.status?.replace('_', ' ') || 'pending'}
          </Badge>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <p className="text-[10px] text-muted-foreground uppercase">Target</p>
            <p className="text-sm font-semibold">{formatCurrency(eff)}</p>
            {target.carried_forward_amount > 0 && (
              <p className="text-[10px] text-amber-600">+{formatCurrency(target.carried_forward_amount)} carry</p>
            )}
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase">Achieved</p>
            <p className="text-sm font-semibold text-green-600">{formatCurrency(achieved)}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase">Remaining</p>
            <p className="text-sm font-semibold text-foreground/70">{formatCurrency(remaining)}</p>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-muted-foreground flex items-center gap-1">
              <TrendingUp className="h-3 w-3" /> Achievement
            </span>
            <span className="font-semibold">{Math.round(pct)}%</span>
          </div>
          <div className="relative h-2 w-full rounded-full overflow-hidden bg-muted">
            <div
              className={cn('h-full transition-all', colorFor(pct))}
              style={{ width: `${Math.min(pct, 100)}%` }}
            />
          </div>
          {target.deal_count_target && (
            <p className="text-[10px] text-muted-foreground">
              Deals: {a?.achieved_deal_count || 0} / {target.deal_count_target}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default TargetCard;
