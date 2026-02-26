import React from 'react';
import { Badge } from '@/components/ui/badge';
import { useProjectProfitability } from '@/hooks/useProjectProfitability';
import { DollarSign, TrendingUp, TrendingDown, Clock, Target } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface ProjectProfitabilityCardProps {
  projectId?: string;
}

const ProjectProfitabilityCard: React.FC<ProjectProfitabilityCardProps> = ({ projectId }) => {
  const { single: data, isLoading } = useProjectProfitability(projectId);

  if (isLoading || !data) {
    return (
      <div className="bg-card border rounded-lg p-6 text-center text-sm text-muted-foreground">
        {isLoading ? 'Loading profitability...' : 'No profitability data available.'}
      </div>
    );
  }

  const totalHours = Math.round(data.total_minutes / 60 * 10) / 10;
  const billableHours = Math.round(data.billable_minutes / 60 * 10) / 10;
  const isProfitable = data.profit >= 0;
  const budgetUsedPercent = data.estimated_budget > 0
    ? Math.min(Math.round((data.total_cost / data.estimated_budget) * 100), 100)
    : 0;

  const kpis = [
    { label: 'Revenue', value: `$${data.total_revenue.toLocaleString()}`, icon: DollarSign, className: 'text-success' },
    { label: 'Cost', value: `$${data.total_cost.toLocaleString()}`, icon: TrendingDown, className: 'text-destructive' },
    { label: isProfitable ? 'Profit' : 'Loss', value: `$${Math.abs(data.profit).toLocaleString()}`, icon: isProfitable ? TrendingUp : TrendingDown, className: isProfitable ? 'text-success' : 'text-destructive' },
    { label: 'Margin', value: `${data.profit_margin_percent}%`, icon: Target, className: cn(data.profit_margin_percent >= 20 ? 'text-success' : data.profit_margin_percent >= 0 ? 'text-warning' : 'text-destructive') },
    { label: 'Billable', value: `${data.billable_ratio}%`, icon: Clock, className: '' },
  ];

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-foreground">Profitability</h3>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {kpis.map(k => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="bg-card border rounded-lg p-3">
              <div className="flex items-center gap-2">
                <Icon className={cn('h-4 w-4', k.className || 'text-muted-foreground')} />
                <div>
                  <p className={cn('text-base font-bold tabular-nums', k.className)}>{k.value}</p>
                  <p className="text-[10px] text-muted-foreground">{k.label}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Budget bar */}
      {data.estimated_budget > 0 && (
        <div className="bg-card border rounded-lg p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium text-foreground">Budget Usage</span>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              ${data.total_cost.toLocaleString()} / ${data.estimated_budget.toLocaleString()}
            </span>
          </div>
          <Progress value={budgetUsedPercent} className="h-1.5" />
        </div>
      )}

      {/* Hours breakdown */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-card border rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1">Hours</p>
          <p className="text-base font-bold tabular-nums">{totalHours}h</p>
          <div className="flex gap-2 mt-1.5">
            <Badge variant="default" className="text-[10px]">{billableHours}h billable</Badge>
            <Badge variant="secondary" className="text-[10px]">{Math.round((data.total_minutes - data.billable_minutes) / 60 * 10) / 10}h non-bill</Badge>
          </div>
        </div>
        {data.estimated_hours > 0 && (
          <div className="bg-card border rounded-lg p-3">
            <p className="text-[11px] text-muted-foreground mb-1">vs Estimate</p>
            <p className="text-base font-bold tabular-nums">{totalHours}h <span className="text-muted-foreground font-normal text-xs">/ {data.estimated_hours}h</span></p>
            <Progress value={Math.min(Math.round((totalHours / data.estimated_hours) * 100), 100)} className="h-1.5 mt-2" />
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectProfitabilityCard;
