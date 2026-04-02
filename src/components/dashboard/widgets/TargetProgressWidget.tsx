import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Target, Calendar, TrendingUp, TrendingDown } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DAILY_TARGET } from '@/types/crm';
import {
  startOfDay, endOfDay, startOfMonth, endOfMonth,
  subMonths, addMonths, format, eachDayOfInterval, isToday,
} from 'date-fns';
import { cn } from '@/lib/utils';

type Period = 'today' | 'this_month' | 'prev_month' | 'next_month' | 'daily';

const PERIOD_LABELS: Record<Period, string> = {
  today: 'Today',
  this_month: 'This Month',
  prev_month: 'Last Month',
  next_month: 'Next Month',
  daily: 'Day-wise',
};

const TargetProgressWidget: React.FC = () => {
  const [period, setPeriod] = useState<Period>('this_month');
  const now = useMemo(() => new Date(), []);

  const dateRange = useMemo(() => {
    switch (period) {
      case 'today':
        return { from: startOfDay(now), to: endOfDay(now) };
      case 'this_month':
        return { from: startOfMonth(now), to: endOfMonth(now) };
      case 'prev_month': {
        const prev = subMonths(now, 1);
        return { from: startOfMonth(prev), to: endOfMonth(prev) };
      }
      case 'next_month': {
        const next = addMonths(now, 1);
        return { from: startOfMonth(next), to: endOfMonth(next) };
      }
      case 'daily':
        return { from: startOfMonth(now), to: endOfMonth(now) };
      default:
        return { from: startOfDay(now), to: endOfDay(now) };
    }
  }, [period, now]);

  const { data, isLoading } = useQuery({
    queryKey: ['target-progress', period, dateRange.from.toISOString()],
    queryFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data: closures, error } = await supabase
        .from('closures')
        .select('amount, created_at')
        .eq('sales_executive_id', userData.user.id)
        .eq('is_archived', false)
        .gte('created_at', dateRange.from.toISOString())
        .lte('created_at', dateRange.to.toISOString());

      if (error) throw error;
      return closures || [];
    },
  });

  const closures = useMemo(() => data || [], [data]);

  // Calculate metrics based on period
  const metrics = useMemo(() => {
    const totalDeals = closures.length;
    const totalRevenue = closures.reduce((s, c) => s + (c.amount || 0), 0);

    if (period === 'today') {
      const target = DAILY_TARGET;
      const percent = target > 0 ? Math.min((totalDeals / target) * 100, 100) : 0;
      return { totalDeals, totalRevenue, target, percent, label: 'deals today' };
    }

    // For monthly views, target = DAILY_TARGET × business days (approx 22)
    const monthlyTarget = DAILY_TARGET * 22;
    if (period === 'next_month') {
      // Next month: target only, no achievement yet
      return { totalDeals: 0, totalRevenue: 0, target: monthlyTarget, percent: 0, label: 'deals (upcoming)' };
    }
    const percent = monthlyTarget > 0 ? Math.min((totalDeals / monthlyTarget) * 100, 100) : 0;
    return { totalDeals, totalRevenue, target: monthlyTarget, percent, label: `deals ${period === 'this_month' ? 'this month' : 'last month'}` };
  }, [closures, period]);

  // Day-wise breakdown
  const dailyData = useMemo(() => {
    if (period !== 'daily') return [];
    const days = eachDayOfInterval({ start: dateRange.from, end: dateRange.to });
    return days.map(day => {
      const dayStr = format(day, 'yyyy-MM-dd');
      const dayClosures = closures.filter(c => c.created_at?.startsWith(dayStr));
      return {
        date: day,
        label: format(day, 'dd'),
        deals: dayClosures.length,
        revenue: dayClosures.reduce((s, c) => s + (c.amount || 0), 0),
        isToday: isToday(day),
        met: dayClosures.length >= DAILY_TARGET,
      };
    });
  }, [closures, period, dateRange]);

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (metrics.percent / 100) * circumference;

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2 px-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5" />
            Target Progress
          </span>
          <Calendar className="h-3.5 w-3.5" />
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3 space-y-3">
        {/* Period Tabs */}
        <div className="flex gap-1 flex-wrap">
          {(Object.keys(PERIOD_LABELS) as Period[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn(
                'px-2 py-0.5 rounded-full text-[10px] font-medium transition-colors',
                period === p
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              )}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-6">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : period === 'daily' ? (
          /* Day-wise Grid */
          <div className="space-y-2">
            <div className="grid grid-cols-7 gap-1">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <div key={i} className="text-[9px] text-muted-foreground text-center font-medium">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {/* Offset for first day */}
              {Array.from({ length: dateRange.from.getDay() }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {dailyData.map((day, i) => (
                <div
                  key={i}
                  className={cn(
                    'aspect-square rounded flex flex-col items-center justify-center text-[9px] font-medium',
                    day.isToday && 'ring-1 ring-primary',
                    day.deals === 0 && 'bg-muted/40 text-muted-foreground',
                    day.deals > 0 && !day.met && 'bg-orange-500/15 text-orange-700',
                    day.met && 'bg-green-500/15 text-green-700',
                  )}
                  title={`${format(day.date, 'MMM dd')}: ${day.deals} deals`}
                >
                  <span>{day.label}</span>
                  {day.deals > 0 && <span className="text-[8px] font-bold">{day.deals}</span>}
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between pt-1 text-[10px] text-muted-foreground">
              <span>{closures.length} deals this month</span>
              <span>{dailyData.filter(d => d.met).length} days target met</span>
            </div>
          </div>
        ) : (
          /* Donut Chart */
          <div className="flex flex-col items-center">
            {metrics.target === 0 ? (
              <div className="flex flex-col items-center justify-center py-4 text-center">
                <Target className="h-8 w-8 text-muted-foreground/30 mb-2" />
                <p className="text-xs text-muted-foreground">No target set</p>
              </div>
            ) : (
              <>
                <svg width="96" height="96" className="transform -rotate-90">
                  <circle cx="48" cy="48" r={radius} stroke="hsl(var(--muted))" strokeWidth="7" fill="none" />
                  <circle
                    cx="48" cy="48" r={radius}
                    stroke={metrics.percent >= 100 ? 'hsl(142 71% 45%)' : 'hsl(var(--primary))'}
                    strokeWidth="7" fill="none" strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-700"
                  />
                </svg>
                <p className="text-lg font-bold -mt-1">{Math.round(metrics.percent)}%</p>
                <p className="text-[10px] text-muted-foreground">
                  {metrics.totalDeals} / {metrics.target} {metrics.label}
                </p>
                {metrics.totalRevenue > 0 && (
                  <div className="flex items-center gap-1 mt-1">
                    {metrics.percent >= 50 ? (
                      <TrendingUp className="h-3 w-3 text-green-500" />
                    ) : (
                      <TrendingDown className="h-3 w-3 text-orange-500" />
                    )}
                    <span className="text-[10px] font-medium">
                      ₹{(metrics.totalRevenue / 1000).toFixed(1)}K revenue
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TargetProgressWidget;
