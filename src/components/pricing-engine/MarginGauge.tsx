import React from 'react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface MarginGaugeProps {
  margin: number;
  minMargin: number;
  recommendedMargin: number;
  className?: string;
}

const MarginGauge: React.FC<MarginGaugeProps> = ({ margin, minMargin, recommendedMargin, className }) => {
  const status = margin < minMargin ? 'danger' : margin < recommendedMargin ? 'warning' : 'success';
  const colors = {
    danger: 'bg-destructive text-destructive-foreground',
    warning: 'bg-yellow-500 text-white',
    success: 'bg-emerald-600 text-white',
  };
  const labels = {
    danger: 'Below minimum',
    warning: 'Below recommended',
    success: 'Healthy margin',
  };
  const pct = Math.max(0, Math.min(100, margin));
  return (
    <Card className={cn('p-4 space-y-3', className)}>
      <div className="flex items-baseline justify-between">
        <div>
          <div className="text-xs text-muted-foreground uppercase tracking-wide">Margin</div>
          <div className="text-3xl font-bold tabular-nums">{margin.toFixed(1)}%</div>
        </div>
        <span className={cn('px-2 py-1 rounded text-xs font-medium', colors[status])}>{labels[status]}</span>
      </div>
      <div className="relative h-2 bg-muted rounded-full overflow-hidden">
        <div className={cn('absolute inset-y-0 left-0 transition-all', colors[status])} style={{ width: `${pct}%` }} />
        <div className="absolute inset-y-0 w-[2px] bg-background" style={{ left: `${minMargin}%` }} />
        <div className="absolute inset-y-0 w-[2px] bg-background" style={{ left: `${recommendedMargin}%` }} />
      </div>
      <div className="flex justify-between text-[10px] text-muted-foreground">
        <span>Min {minMargin}%</span>
        <span>Recommended {recommendedMargin}%</span>
      </div>
    </Card>
  );
};

export default MarginGauge;
