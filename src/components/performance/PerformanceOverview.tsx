import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Target as TargetIcon, IndianRupee, Activity } from 'lucide-react';
import { useTeamPerformance } from '@/hooks/useTeamPerformance';
import { formatCurrency } from '@/lib/formatters';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { getDate, getDaysInMonth } from 'date-fns';

const PerformanceOverview: React.FC = () => {
  const { data = [], isLoading } = useTeamPerformance();

  const summary = useMemo(() => {
    const today = new Date();
    const dayOfMonth = getDate(today);
    const totalDays = getDaysInMonth(today);

    const totalRevenue = data.reduce((s, r) => s + Number(r.monthly_revenue || 0), 0);
    const totalTarget = data.reduce((s, r) => s + Number(r.target_value || 0), 0);
    const achievement = totalTarget > 0 ? (totalRevenue / totalTarget) * 100 : 0;
    // SHARED forecast formula (also used in Forecast tab): (current / days_passed) * total_days
    const forecast = dayOfMonth > 0 ? (totalRevenue / dayOfMonth) * totalDays : 0;
    const gap = Math.max(totalTarget - forecast, 0);

    return { totalRevenue, totalTarget, achievement, forecast, gap, dayOfMonth, totalDays };
  }, [data]);

  const chartData = useMemo(
    () => data.slice(0, 10).map(r => ({
      name: r.name?.split(' ')[0] || '—',
      Revenue: Number(r.monthly_revenue || 0),
      Target: Number(r.target_value || 0),
    })),
    [data]
  );

  const cards = [
    { title: 'Total Revenue (MTD)', value: formatCurrency(summary.totalRevenue), icon: IndianRupee, cls: 'text-success' },
    { title: 'Total Target', value: formatCurrency(summary.totalTarget), icon: TargetIcon, cls: 'text-primary' },
    { title: 'Achievement %', value: `${summary.achievement.toFixed(1)}%`, icon: TrendingUp, cls: summary.achievement >= 100 ? 'text-success' : summary.achievement >= 50 ? 'text-warning' : 'text-destructive' },
    { title: 'Forecast (EOM)', value: formatCurrency(summary.forecast), icon: Activity, cls: 'text-primary', sub: summary.gap > 0 ? `Gap ${formatCurrency(summary.gap)}` : 'On pace ✓' },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {cards.map(c => (
          <Card key={c.title} className="border-border/60">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">{c.title}</span>
                <c.icon className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <p className={`text-xl font-bold tabular-nums ${c.cls}`}>{isLoading ? '…' : c.value}</p>
              {c.sub && <p className="text-[10px] text-muted-foreground mt-0.5">{c.sub}</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="text-base">Revenue vs Target — Top 10</CardTitle>
          <CardDescription>Driven by the same engine as Targets, Leaderboard & Forecast.</CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="text-center py-12 text-sm text-muted-foreground">No performance data yet.</div>
          ) : (
            <div className="h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Target" fill="hsl(var(--muted-foreground))" radius={[4,4,0,0]} />
                  <Bar dataKey="Revenue" fill="hsl(var(--primary))" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PerformanceOverview;
