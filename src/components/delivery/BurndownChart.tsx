import React from 'react';
import { useSprintBurndown } from '@/hooks/useSprintBurndown';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { CheckCircle2, AlertTriangle, TrendingDown } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

interface BurndownChartProps {
  sprintId?: string;
  projectId?: string;
  compact?: boolean;
}

const BurndownChart: React.FC<BurndownChartProps> = ({ sprintId, projectId, compact = false }) => {
  const { liveBurndown, chartData, isBehindSchedule, isLoading } = useSprintBurndown(sprintId, projectId);

  if (isLoading || !liveBurndown) {
    return (
      <div className="bg-card border rounded-lg p-6 text-center text-sm text-muted-foreground">
        {isLoading ? 'Loading burndown...' : 'No sprint data available'}
      </div>
    );
  }

  const filteredData = chartData.filter(d => d.actual !== undefined || d.ideal !== undefined);

  return (
    <div className="bg-card border rounded-lg">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingDown className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">Sprint Burndown</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className={cn(
            'text-[11px] font-medium flex items-center gap-1 px-2 py-0.5 rounded-full',
            isBehindSchedule
              ? 'bg-destructive/10 text-destructive'
              : 'bg-success/10 text-success'
          )}>
            {isBehindSchedule ? <AlertTriangle className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
            {isBehindSchedule ? 'Behind' : 'On Track'}
          </span>
          <span className="text-[11px] font-medium text-muted-foreground">{liveBurndown.completion_percent}% done</span>
        </div>
      </div>

      <div className="p-4">
        {/* Stats strip */}
        <div className="grid grid-cols-4 gap-4 mb-4">
          {[
            { label: 'Total', value: liveBurndown.total_points, suffix: ' pts' },
            { label: 'Done', value: liveBurndown.completed_points, suffix: ' pts', className: 'text-success' },
            { label: 'Remaining', value: liveBurndown.remaining_points, suffix: ' pts', className: 'text-warning' },
            { label: 'Days Left', value: liveBurndown.remaining_days, suffix: '' },
          ].map(s => (
            <div key={s.label} className="text-center">
              <p className={cn('text-lg font-bold tabular-nums', s.className)}>{s.value}{s.suffix}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Chart */}
        <ResponsiveContainer width="100%" height={compact ? 180 : 240}>
          <LineChart data={filteredData} margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
              tickFormatter={(val) => { try { return format(parseISO(val), 'M/d'); } catch { return val; } }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              labelFormatter={(val) => { try { return format(parseISO(val as string), 'MMM d, yyyy'); } catch { return val as string; } }}
              contentStyle={{
                fontSize: 12,
                borderRadius: 8,
                border: '1px solid hsl(var(--border))',
                background: 'hsl(var(--card))',
                boxShadow: 'var(--shadow-md)',
              }}
            />
            <Line type="monotone" dataKey="ideal" stroke="hsl(var(--muted-foreground))" strokeDasharray="4 4" dot={false} strokeWidth={1.5} name="Ideal" />
            <Line type="monotone" dataKey="actual" stroke="hsl(var(--primary))" dot={{ r: 2, fill: 'hsl(var(--primary))' }} strokeWidth={2} name="Actual" connectNulls={false} />
          </LineChart>
        </ResponsiveContainer>

        {/* Story breakdown */}
        <div className="flex items-center gap-4 mt-3 text-[11px] text-muted-foreground">
          <span>{liveBurndown.total_stories} stories</span>
          <span className="text-success">{liveBurndown.completed_stories} done</span>
          <span>{liveBurndown.in_progress_stories} in progress</span>
          <span>{liveBurndown.review_stories} review</span>
          {liveBurndown.blocked_stories > 0 && (
            <span className="text-destructive font-medium">{liveBurndown.blocked_stories} blocked</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default BurndownChart;
