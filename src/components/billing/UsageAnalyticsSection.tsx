import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useBillingUsage, BillingUsageMetric } from '@/hooks/useBillingUsage';
import { Users, Monitor, HardDrive, FolderOpen, Brain, AlertTriangle, Loader2 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const iconMap: Record<string, React.ReactNode> = {
  users: <Users className="h-4 w-4" />,
  monitor: <Monitor className="h-4 w-4" />,
  'hard-drive': <HardDrive className="h-4 w-4" />,
  folder: <FolderOpen className="h-4 w-4" />,
  brain: <Brain className="h-4 w-4" />,
};

const UsageCard: React.FC<{ metric: BillingUsageMetric }> = ({ metric }) => (
  <Card className={metric.status === 'critical' ? 'border-destructive/40' : ''}>
    <CardContent className="pt-4 pb-3">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <span className={metric.status === 'critical' ? 'text-destructive' : metric.status === 'warning' ? 'text-amber-500' : 'text-emerald-500'}>
            {iconMap[metric.icon]}
          </span>
          {metric.label}
        </div>
        {metric.status === 'critical' && (
          <Badge variant="destructive" className="text-xs gap-1">
            <AlertTriangle className="h-3 w-3" /> Limit
          </Badge>
        )}
      </div>
      <div className="flex items-end justify-between mb-1">
        <span className="text-2xl font-bold">{metric.current.toLocaleString()}</span>
        <span className="text-sm text-muted-foreground">/ {metric.limit?.toLocaleString() ?? '∞'}</span>
      </div>
      {metric.limit && (
        <Progress
          value={metric.percent}
          className={`h-2 ${metric.status === 'critical' ? '[&>div]:bg-destructive' : metric.status === 'warning' ? '[&>div]:bg-amber-500' : ''}`}
        />
      )}
    </CardContent>
  </Card>
);

const UsageAnalyticsSection: React.FC = () => {
  const { metrics, history, loading } = useBillingUsage();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {metrics.map(m => (
          <UsageCard key={m.key} metric={m} />
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Usage Trend (30 Days)</CardTitle>
          <CardDescription>Track resource consumption over time</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history}>
                <defs>
                  <linearGradient id="usersGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="devicesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--accent-foreground))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--accent-foreground))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11 }}
                  tickFormatter={(d: string) => new Date(d).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                  stroke="hsl(var(--muted-foreground))"
                />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="users" name="Users" stroke="hsl(var(--primary))" fill="url(#usersGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="devices" name="Devices" stroke="hsl(var(--accent-foreground))" fill="url(#devicesGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UsageAnalyticsSection;
