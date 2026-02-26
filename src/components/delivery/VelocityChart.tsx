import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSprintVelocity } from '@/hooks/useSprintVelocity';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Line, ComposedChart } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface VelocityChartProps {
  projectId?: string;
  compact?: boolean;
}

const VelocityChart: React.FC<VelocityChartProps> = ({ projectId, compact = false }) => {
  const { recentVelocity, avgVelocity, isLoading } = useSprintVelocity(projectId);

  if (isLoading || recentVelocity.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground text-sm">
          {isLoading ? 'Loading velocity...' : 'No completed sprints yet'}
        </CardContent>
      </Card>
    );
  }

  const chartData = recentVelocity.map(v => ({
    name: v.sprint_name.length > 12 ? v.sprint_name.substring(0, 12) + '...' : v.sprint_name,
    committed: v.committed_points,
    completed: v.velocity,
    spillover: v.spillover_points,
  }));

  return (
    <Card>
      <CardHeader className="pb-2 pt-3 px-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Velocity Trend
          </CardTitle>
          <Badge variant="secondary" className="text-[10px]">
            Avg: {avgVelocity} pts/sprint
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        <ResponsiveContainer width="100%" height={compact ? 180 : 240}>
          <ComposedChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="name" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip contentStyle={{ fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="committed" fill="hsl(var(--muted-foreground))" name="Committed" opacity={0.3} />
            <Bar dataKey="completed" fill="hsl(var(--primary))" name="Completed" />
            {chartData.some(d => d.spillover > 0) && (
              <Bar dataKey="spillover" fill="hsl(var(--destructive))" name="Spillover" opacity={0.6} />
            )}
            <Line
              type="monotone"
              dataKey="completed"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              dot={false}
              legendType="none"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

export default VelocityChart;
