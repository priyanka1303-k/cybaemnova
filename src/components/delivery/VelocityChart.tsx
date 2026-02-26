import React from 'react';
import { useSprintVelocity } from '@/hooks/useSprintVelocity';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Line, ComposedChart } from 'recharts';
import { TrendingUp } from 'lucide-react';

interface VelocityChartProps {
  projectId?: string;
  compact?: boolean;
}

const VelocityChart: React.FC<VelocityChartProps> = ({ projectId, compact = false }) => {
  const { recentVelocity, avgVelocity, isLoading } = useSprintVelocity(projectId);

  if (isLoading || recentVelocity.length === 0) {
    return (
      <div className="bg-card border rounded-lg p-6 text-center text-sm text-muted-foreground">
        {isLoading ? 'Loading velocity...' : 'No completed sprints yet'}
      </div>
    );
  }

  const chartData = recentVelocity.map(v => ({
    name: v.sprint_name.length > 10 ? v.sprint_name.substring(0, 10) + '…' : v.sprint_name,
    committed: v.committed_points,
    completed: v.velocity,
    spillover: v.spillover_points,
  }));

  return (
    <div className="bg-card border rounded-lg">
      <div className="px-4 py-3 border-b border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">Velocity Trend</h3>
        </div>
        <span className="text-[11px] text-muted-foreground font-medium">Avg: {avgVelocity} pts/sprint</span>
      </div>
      <div className="p-4">
        <ResponsiveContainer width="100%" height={compact ? 160 : 200}>
          <ComposedChart data={chartData} margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{
                fontSize: 12,
                borderRadius: 8,
                border: '1px solid hsl(var(--border))',
                background: 'hsl(var(--card))',
                boxShadow: 'var(--shadow-md)',
              }}
            />
            <Bar dataKey="committed" fill="hsl(var(--muted-foreground))" name="Committed" opacity={0.2} radius={[3, 3, 0, 0]} />
            <Bar dataKey="completed" fill="hsl(var(--primary))" name="Completed" radius={[3, 3, 0, 0]} />
            {chartData.some(d => d.spillover > 0) && (
              <Bar dataKey="spillover" fill="hsl(var(--destructive))" name="Spillover" opacity={0.5} radius={[3, 3, 0, 0]} />
            )}
            <Line type="monotone" dataKey="completed" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} legendType="none" />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default VelocityChart;
