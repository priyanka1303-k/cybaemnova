import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useClosures } from '@/hooks/useClosures';
import { useIncentiveEngine } from '@/hooks/useIncentiveEngine';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';
import { TrendingUp, Target, DollarSign, BarChart3, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Line, ComposedChart } from 'recharts';
import { startOfMonth, endOfMonth, subMonths, format, differenceInDays } from 'date-fns';

const RevenueForecastWidget: React.FC = () => {
  const { role } = useAuth();
  const { closures = [], isLoading: closuresLoading } = useClosures();
  const { targets, isLoading: targetsLoading } = useIncentiveEngine();

  const isManager = role === 'admin' || role === 'branch_manager' || role === 'sales_manager';

  const forecast = useMemo(() => {
    const now = new Date();
    const currentMonthStart = startOfMonth(now);
    const currentMonthEnd = endOfMonth(now);
    const daysInMonth = differenceInDays(currentMonthEnd, currentMonthStart) + 1;
    const daysPassed = differenceInDays(now, currentMonthStart) + 1;
    const daysRemaining = daysInMonth - daysPassed;

    // Current month revenue
    const currentMonthRevenue = closures
      .filter(c => new Date(c.created_at) >= currentMonthStart && new Date(c.created_at) <= now)
      .reduce((sum, c) => sum + (c.amount || 0), 0);

    const dailyRunRate = daysPassed > 0 ? currentMonthRevenue / daysPassed : 0;
    const projectedRevenue = currentMonthRevenue + (dailyRunRate * daysRemaining);

    // Current month targets total
    const currentMonthTargets = targets.filter(t => {
      const start = new Date(t.target_start_date);
      return start >= currentMonthStart && start <= currentMonthEnd && t.target_type === 'revenue';
    });
    const totalTarget = currentMonthTargets.reduce((sum, t) => sum + t.target_amount, 0);

    // Last 6 months trend
    const monthlyData = Array.from({ length: 6 }, (_, i) => {
      const monthDate = subMonths(now, 5 - i);
      const mStart = startOfMonth(monthDate);
      const mEnd = endOfMonth(monthDate);
      const revenue = closures
        .filter(c => new Date(c.created_at) >= mStart && new Date(c.created_at) <= mEnd)
        .reduce((sum, c) => sum + (c.amount || 0), 0);
      const deals = closures.filter(c => new Date(c.created_at) >= mStart && new Date(c.created_at) <= mEnd).length;
      const monthTargets = targets.filter(t => {
        const s = new Date(t.target_start_date);
        return s >= mStart && s <= mEnd && t.target_type === 'revenue';
      });
      const target = monthTargets.reduce((sum, t) => sum + t.target_amount, 0);
      return {
        month: format(monthDate, 'MMM'),
        revenue,
        target,
        deals,
      };
    });

    // Add projected current month
    const currentMonthData = monthlyData[monthlyData.length - 1];
    const projectedData = [...monthlyData];
    projectedData[projectedData.length - 1] = {
      ...currentMonthData,
      revenue: currentMonthRevenue,
    };
    projectedData.push({
      month: `${format(now, 'MMM')} (proj.)`,
      revenue: projectedRevenue,
      target: totalTarget,
      deals: 0,
    });

    // Estimated incentive based on plan slabs if available, otherwise use reasonable estimate
    let projectedIncentive = 0;
    const activeTarget = targets.find(t => 
      new Date(t.target_start_date) >= currentMonthStart && 
      new Date(t.target_start_date) <= currentMonthEnd && 
      t.target_type === 'revenue' && t.is_active
    );
    
    if (activeTarget && totalTarget > 0) {
      const projectedPctOfTarget = (projectedRevenue / totalTarget) * 100;
      // Tiered estimate: 0% below 80%, 3% at 80-100%, 5% at 100-120%, 8% above 120%
      if (projectedPctOfTarget >= 120) {
        projectedIncentive = projectedRevenue * 0.08;
      } else if (projectedPctOfTarget >= 100) {
        projectedIncentive = projectedRevenue * 0.05;
      } else if (projectedPctOfTarget >= 80) {
        projectedIncentive = projectedRevenue * 0.03;
      }
    } else if (projectedRevenue > totalTarget && totalTarget > 0) {
      projectedIncentive = (projectedRevenue - totalTarget) * 0.05;
    }

    return {
      currentMonthRevenue,
      projectedRevenue,
      totalTarget,
      dailyRunRate,
      daysRemaining,
      daysPassed,
      projectedIncentive,
      monthlyData: projectedData,
      achievementPct: totalTarget > 0 ? (currentMonthRevenue / totalTarget) * 100 : 0,
      projectedPct: totalTarget > 0 ? (projectedRevenue / totalTarget) * 100 : 0,
    };
  }, [closures, targets]);

  if (closuresLoading || targetsLoading) {
    return <div className="flex justify-center py-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-primary" />
          Revenue Forecast
        </h2>
        <p className="text-sm text-muted-foreground">Projected revenue and incentive estimates based on current performance</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="h-4 w-4 text-primary" />
              <p className="text-xs text-muted-foreground">Current Revenue</p>
            </div>
            <p className="text-xl font-bold">{formatCurrency(forecast.currentMonthRevenue)}</p>
            <p className="text-[10px] text-muted-foreground">{forecast.daysPassed} days in</p>
          </CardContent>
        </Card>
        <Card className="border-primary/30">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="h-4 w-4 text-primary" />
              <p className="text-xs text-muted-foreground">Projected Revenue</p>
            </div>
            <p className="text-xl font-bold text-primary">{formatCurrency(forecast.projectedRevenue)}</p>
            <p className="text-[10px] text-muted-foreground">{forecast.daysRemaining} days left</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 mb-1">
              <Target className="h-4 w-4 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">Monthly Target</p>
            </div>
            <p className="text-xl font-bold">{formatCurrency(forecast.totalTarget)}</p>
            <Badge variant={forecast.projectedPct >= 100 ? 'default' : 'secondary'} className="text-[10px] mt-1">
              {forecast.projectedPct.toFixed(0)}% projected
            </Badge>
          </CardContent>
        </Card>
        <Card className="border-success/30">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="h-4 w-4 text-success" />
              <p className="text-xs text-muted-foreground">Est. Incentive</p>
            </div>
            <p className="text-xl font-bold text-success">{formatCurrency(forecast.projectedIncentive)}</p>
            <p className="text-[10px] text-muted-foreground">Based on projection</p>
          </CardContent>
        </Card>
      </div>

      {/* Progress */}
      <Card>
        <CardContent className="pt-4 pb-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Target Achievement Progress</span>
            <span className="text-sm font-bold">{forecast.achievementPct.toFixed(0)}%</span>
          </div>
          <Progress value={Math.min(forecast.achievementPct, 100)} className="h-3" />
          <div className="flex justify-between text-xs text-muted-foreground mt-1">
            <span>{formatCurrency(forecast.currentMonthRevenue)}</span>
            <span>{formatCurrency(forecast.totalTarget)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Revenue Trend Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Revenue Trend & Forecast</CardTitle>
          <CardDescription>Last 6 months with current month projection</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <ComposedChart data={forecast.monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} strokeOpacity={0.5} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={v => formatCurrency(v)} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v: any) => formatCurrency(Number(v))} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="revenue" name="Revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              <Line dataKey="target" name="Target" stroke="hsl(var(--destructive))" strokeDasharray="5 5" dot={false} strokeWidth={2} />
            </ComposedChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Daily Run Rate */}
      <Card>
        <CardContent className="pt-4 pb-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Daily Run Rate</p>
              <p className="text-xs text-muted-foreground">Average revenue per day this month</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-primary">{formatCurrency(forecast.dailyRunRate)}</p>
              <p className="text-xs text-muted-foreground">/ day</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default RevenueForecastWidget;
