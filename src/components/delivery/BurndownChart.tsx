import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useSprintBurndown } from '@/hooks/useSprintBurndown';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';
import { TrendingDown, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface BurndownChartProps {
  sprintId?: string;
  projectId?: string;
  compact?: boolean;
}

const BurndownChart: React.FC<BurndownChartProps> = ({ sprintId, projectId, compact = false }) => {
  const { liveBurndown, chartData, isBehindSchedule, isLoading } = useSprintBurndown(sprintId, projectId);

  if (isLoading || !liveBurndown) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground text-sm">
          {isLoading ? 'Loading burndown...' : 'No sprint data available'}
        </CardContent>
      </Card>
    );
  }

  const filteredData = chartData.filter(d => d.actual !== undefined || d.ideal !== undefined);

  return (
    <Card>
      <CardHeader className="pb-2 pt-3 px-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <TrendingDown className="h-4 w-4" />
            Sprint Burndown
          </CardTitle>
          <div className="flex items-center gap-2">
            {isBehindSchedule ? (
              <Badge variant="destructive" className="text-[10px] gap-1">
                <AlertTriangle className="h-3 w-3" />Behind Schedule
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[10px] gap-1 text-green-600 border-green-600">
                <CheckCircle2 className="h-3 w-3" />On Track
              </Badge>
            )}
            <Badge variant="secondary" className="text-[10px]">
              {liveBurndown.completion_percent}% done
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        {/* Sprint stats strip */}
        <div className="grid grid-cols-4 gap-2 mb-3">
          <div className="text-center">
            <p className="text-lg font-bold">{liveBurndown.total_points}</p>
            <p className="text-[10px] text-muted-foreground">Total Pts</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-green-600">{liveBurndown.completed_points}</p>
            <p className="text-[10px] text-muted-foreground">Done</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-orange-500">{liveBurndown.remaining_points}</p>
            <p className="text-[10px] text-muted-foreground">Remaining</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold">{liveBurndown.remaining_days}d</p>
            <p className="text-[10px] text-muted-foreground">Left</p>
          </div>
        </div>

        <ResponsiveContainer width="100%" height={compact ? 200 : 280}>
          <LineChart data={filteredData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10 }}
              tickFormatter={(val) => {
                try { return format(parseISO(val), 'M/d'); } catch { return val; }
              }}
            />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip
              labelFormatter={(val) => {
                try { return format(parseISO(val as string), 'MMM d, yyyy'); } catch { return val as string; }
              }}
              contentStyle={{ fontSize: 12 }}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Line
              type="monotone"
              dataKey="ideal"
              stroke="hsl(var(--muted-foreground))"
              strokeDasharray="5 5"
              dot={false}
              name="Ideal"
              strokeWidth={1.5}
            />
            <Line
              type="monotone"
              dataKey="actual"
              stroke="hsl(var(--primary))"
              dot={{ r: 3 }}
              name="Actual"
              strokeWidth={2}
              connectNulls={false}
            />
            {liveBurndown.blocked_stories > 0 && (
              <ReferenceLine y={0} stroke="hsl(var(--destructive))" strokeDasharray="3 3" />
            )}
          </LineChart>
        </ResponsiveContainer>

        {/* Story breakdown */}
        <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground flex-wrap">
          <span>{liveBurndown.total_stories} stories</span>
          <span className="text-green-600">{liveBurndown.completed_stories} done</span>
          <span className="text-primary">{liveBurndown.in_progress_stories} in progress</span>
          <span>{liveBurndown.review_stories} review</span>
          {liveBurndown.blocked_stories > 0 && (
            <span className="text-destructive font-medium">{liveBurndown.blocked_stories} blocked</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default BurndownChart;
