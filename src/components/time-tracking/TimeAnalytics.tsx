import React, { useMemo, forwardRef } from 'react';
import { TimeEntry } from '@/hooks/useTimeEntries';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { BarChart3, PieChart, TrendingUp, Clock, AlertTriangle, Users, FolderKanban, Building2 } from 'lucide-react';
import { format, parseISO, differenceInCalendarDays } from 'date-fns';

interface TimeAnalyticsProps {
  entries: TimeEntry[];
  isAdmin: boolean;
}

const formatDuration = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const MODULE_BAR_COLORS: Record<string, string> = {
  delivery: 'bg-blue-500', sales: 'bg-green-500', hr: 'bg-purple-500', general: 'bg-muted-foreground',
};

const TimeAnalytics: React.FC<TimeAnalyticsProps> = ({ entries, isAdmin }) => {
  const totalMins = entries.reduce((s, e) => s + (e.duration_minutes || 0), 0);
  const billableMins = entries.filter(e => e.is_billable).reduce((s, e) => s + (e.duration_minutes || 0), 0);

  // Module breakdown
  const moduleBreakdown = useMemo(() => {
    const map: Record<string, { total: number; billable: number; entries: number; users: Set<string> }> = {};
    entries.forEach(e => {
      const mod = (e.module_type as string) || 'delivery';
      if (!map[mod]) map[mod] = { total: 0, billable: 0, entries: 0, users: new Set() };
      map[mod].total += e.duration_minutes || 0;
      if (e.is_billable) map[mod].billable += e.duration_minutes || 0;
      map[mod].entries += 1;
      map[mod].users.add(e.user_id);
    });
    return Object.entries(map).sort(([, a], [, b]) => b.total - a.total);
  }, [entries]);

  // Department breakdown
  const deptBreakdown = useMemo(() => {
    const map: Record<string, { total: number; users: Set<string> }> = {};
    entries.forEach(e => {
      const dept = (e.department as string) || (e.module_type as string) || 'General';
      if (!map[dept]) map[dept] = { total: 0, users: new Set() };
      map[dept].total += e.duration_minutes || 0;
      map[dept].users.add(e.user_id);
    });
    return Object.entries(map).sort(([, a], [, b]) => b.total - a.total);
  }, [entries]);

  // Task breakdown (top 10)
  const taskBreakdown = useMemo(() => {
    const map: Record<string, { name: string; total: number; module: string }> = {};
    entries.forEach(e => {
      const name = e.task?.title || (e as any).related_record_name || 'Unassigned';
      const key = name.toLowerCase();
      if (!map[key]) map[key] = { name, total: 0, module: (e.module_type as string) || 'delivery' };
      map[key].total += e.duration_minutes || 0;
    });
    return Object.values(map).sort((a, b) => b.total - a.total).slice(0, 10);
  }, [entries]);

  // Daily trend (last 14 unique dates)
  const dailyTrend = useMemo(() => {
    const map: Record<string, number> = {};
    entries.forEach(e => { map[e.entry_date] = (map[e.entry_date] || 0) + (e.duration_minutes || 0); });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b)).slice(-14);
  }, [entries]);

  // Alerts
  const alerts = useMemo(() => {
    const a: { type: 'warning' | 'danger'; message: string }[] = [];
    // Days with > 10h
    const dayMap: Record<string, number> = {};
    entries.forEach(e => { dayMap[e.entry_date] = (dayMap[e.entry_date] || 0) + (e.duration_minutes || 0); });
    Object.entries(dayMap).forEach(([date, mins]) => {
      if (mins > 600) a.push({ type: 'danger', message: `${format(parseISO(date), 'MMM d')}: ${formatDuration(mins)} logged (exceeds 10h)` });
    });
    // Users with no entries in last 3 days
    const uniqueDates = Object.keys(dayMap).sort().reverse();
    if (uniqueDates.length === 0) a.push({ type: 'warning', message: 'No time entries found for the selected period' });
    // Low billable ratio
    if (totalMins > 0 && (billableMins / totalMins) < 0.3) {
      a.push({ type: 'warning', message: `Low billable ratio: ${Math.round(billableMins / totalMins * 100)}% (below 30% threshold)` });
    }
    return a;
  }, [entries, totalMins, billableMins]);

  const maxDaily = dailyTrend.length > 0 ? Math.max(...dailyTrend.map(([, m]) => m), 1) : 1;
  const maxModule = moduleBreakdown.length > 0 ? Math.max(...moduleBreakdown.map(([, s]) => s.total), 1) : 1;
  const maxTask = taskBreakdown.length > 0 ? Math.max(...taskBreakdown.map(t => t.total), 1) : 1;

  return (
    <div className="space-y-4">
      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-1.5">
          {alerts.map((a, i) => (
            <div key={i} className={cn('flex items-center gap-2 px-3 py-2 rounded-lg border text-xs',
              a.type === 'danger' ? 'bg-destructive/5 border-destructive/20 text-destructive' : 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-900/10 dark:border-amber-800 dark:text-amber-300')}>
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              {a.message}
            </div>
          ))}
        </div>
      )}

      {/* Key metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        {[
          { label: 'Total Hours', value: `${Math.round(totalMins / 60 * 10) / 10}h`, icon: Clock },
          { label: 'Billable Hours', value: `${Math.round(billableMins / 60 * 10) / 10}h`, icon: TrendingUp },
          { label: 'Utilization', value: `${totalMins > 0 ? Math.round(billableMins / totalMins * 100) : 0}%`, icon: BarChart3 },
          { label: 'Total Entries', value: entries.length, icon: PieChart },
        ].map(s => (
          <div key={s.label} className="flex items-center gap-2.5 p-3 rounded-lg border border-border/50 bg-card">
            <div className="p-2 rounded-md bg-muted/50"><s.icon className="h-4 w-4 text-primary" /></div>
            <div>
              <p className="text-lg font-bold tabular-nums leading-none">{s.value}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Daily trend chart */}
        <Card className="border border-border/50">
          <CardHeader className="pb-2 pt-3 px-4"><CardTitle className="text-xs font-semibold flex items-center gap-1.5"><BarChart3 className="h-3.5 w-3.5" />Daily Trend</CardTitle></CardHeader>
          <CardContent className="px-4 pb-3">
            <div className="flex items-end gap-1 h-24">
              {dailyTrend.map(([date, mins]) => (
                <div key={date} className="flex-1 flex flex-col items-center gap-0.5 group relative">
                  <div className="absolute -top-5 text-[8px] text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    {formatDuration(mins)}
                  </div>
                  <div className="w-full bg-primary/80 rounded-t-sm transition-all hover:bg-primary" style={{ height: `${(mins / maxDaily) * 100}%`, minHeight: '2px' }} />
                  <span className="text-[7px] text-muted-foreground leading-none">{format(parseISO(date), 'd')}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Module breakdown */}
        <Card className="border border-border/50">
          <CardHeader className="pb-2 pt-3 px-4"><CardTitle className="text-xs font-semibold flex items-center gap-1.5"><PieChart className="h-3.5 w-3.5" />Module Breakdown</CardTitle></CardHeader>
          <CardContent className="px-4 pb-3 space-y-2.5">
            {moduleBreakdown.map(([mod, stat]) => (
              <div key={mod}>
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-[11px] font-medium capitalize">{mod}</span>
                  <span className="text-[10px] text-muted-foreground">{formatDuration(stat.total)} · {stat.users.size} users · {totalMins > 0 ? Math.round(stat.total / totalMins * 100) : 0}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div className={cn('h-full rounded-full', MODULE_BAR_COLORS[mod] || 'bg-muted-foreground')} style={{ width: `${(stat.total / maxModule) * 100}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Department breakdown */}
        {isAdmin && (
          <Card className="border border-border/50">
            <CardHeader className="pb-2 pt-3 px-4"><CardTitle className="text-xs font-semibold flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" />Department Workload</CardTitle></CardHeader>
            <CardContent className="px-4 pb-3 space-y-2.5">
              {deptBreakdown.map(([dept, stat]) => {
                const maxDept = Math.max(...deptBreakdown.map(([, s]) => s.total), 1);
                return (
                  <div key={dept}>
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-[11px] font-medium capitalize">{dept}</span>
                      <span className="text-[10px] text-muted-foreground">{formatDuration(stat.total)} · {stat.users.size} members</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div className="h-full rounded-full bg-accent-foreground/50" style={{ width: `${(stat.total / maxDept) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}

        {/* Top tasks */}
        <Card className="border border-border/50">
          <CardHeader className="pb-2 pt-3 px-4"><CardTitle className="text-xs font-semibold flex items-center gap-1.5"><FolderKanban className="h-3.5 w-3.5" />Top Tasks / Records</CardTitle></CardHeader>
          <CardContent className="px-4 pb-3 space-y-2">
            {taskBreakdown.map((t, i) => (
              <div key={i}>
                <div className="flex items-center justify-between mb-0.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[10px] text-muted-foreground shrink-0">#{i + 1}</span>
                    <span className="text-[11px] font-medium truncate">{t.name}</span>
                    <Badge variant="secondary" className="text-[8px] capitalize shrink-0">{t.module}</Badge>
                  </div>
                  <span className="text-[10px] text-muted-foreground shrink-0 ml-2">{formatDuration(t.total)}</span>
                </div>
                <div className="h-1 rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full bg-primary/60" style={{ width: `${(t.total / maxTask) * 100}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TimeAnalytics;
