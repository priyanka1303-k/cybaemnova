import React, { useMemo, forwardRef } from 'react';
import { TimeEntry } from '@/hooks/useTimeEntries';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { TrendingUp, Clock, Target, Activity, Zap, BarChart3 } from 'lucide-react';
import { differenceInCalendarDays, parseISO } from 'date-fns';

interface ProductivityDashboardProps {
  entries: TimeEntry[];
  isAdmin: boolean;
}

const formatDuration = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const getInitials = (name?: string) => name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?';

const getProductivityScore = (totalMins: number, activeDays: number, billableRatio: number) => {
  if (activeDays === 0) return 0;
  const avgDaily = totalMins / activeDays;
  const hoursScore = Math.min(avgDaily / 480, 1) * 40; // 40% weight: 8h/day = max
  const consistencyScore = Math.min(activeDays / 5, 1) * 30; // 30% weight: 5 days active = max
  const billableScore = billableRatio * 30; // 30% weight
  return Math.round(hoursScore + consistencyScore + billableScore);
};

const ProductivityDashboard: React.FC<ProductivityDashboardProps> = ({ entries, isAdmin }) => {
  const userData = useMemo(() => {
    const map: Record<string, { name: string; totalMins: number; billableMins: number; entries: number; dates: Set<string>; modules: Record<string, number>; tasks: Set<string> }> = {};
    entries.forEach(e => {
      const uid = e.user_id;
      if (!map[uid]) map[uid] = { name: e.user?.full_name || 'Unknown', totalMins: 0, billableMins: 0, entries: 0, dates: new Set(), modules: {}, tasks: new Set() };
      map[uid].totalMins += e.duration_minutes || 0;
      if (e.is_billable) map[uid].billableMins += e.duration_minutes || 0;
      map[uid].entries += 1;
      map[uid].dates.add(e.entry_date);
      const mod = (e.module_type as string) || 'delivery';
      map[uid].modules[mod] = (map[uid].modules[mod] || 0) + (e.duration_minutes || 0);
      if (e.task?.title) map[uid].tasks.add(e.task.title);
      if ((e as any).related_record_name) map[uid].tasks.add((e as any).related_record_name);
    });

    return Object.entries(map).map(([id, d]) => {
      const activeDays = d.dates.size;
      const billableRatio = d.totalMins > 0 ? d.billableMins / d.totalMins : 0;
      const avgDailyMins = activeDays > 0 ? Math.round(d.totalMins / activeDays) : 0;
      const score = getProductivityScore(d.totalMins, activeDays, billableRatio);
      const topModule = Object.entries(d.modules).sort(([, a], [, b]) => b - a)[0];
      return { id, ...d, activeDays, billableRatio, avgDailyMins, score, topModule };
    }).sort((a, b) => b.score - a.score);
  }, [entries]);

  const teamAvgScore = userData.length > 0 ? Math.round(userData.reduce((s, u) => s + u.score, 0) / userData.length) : 0;
  const totalTeamHours = Math.round(userData.reduce((s, u) => s + u.totalMins, 0) / 60 * 10) / 10;

  return (
    <div className="space-y-4">
      {/* Team overview */}
      {isAdmin && userData.length > 1 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          {[
            { label: 'Team Avg Score', value: `${teamAvgScore}/100`, icon: Target, color: teamAvgScore >= 70 ? 'text-green-600 dark:text-green-400' : teamAvgScore >= 40 ? 'text-amber-600 dark:text-amber-400' : 'text-destructive' },
            { label: 'Total Team Hours', value: `${totalTeamHours}h`, icon: Clock, color: 'text-foreground' },
            { label: 'Active Members', value: userData.length, icon: Activity, color: 'text-primary' },
            { label: 'Avg Daily/User', value: formatDuration(userData.length > 0 ? Math.round(userData.reduce((s, u) => s + u.avgDailyMins, 0) / userData.length) : 0), icon: BarChart3, color: 'text-foreground' },
          ].map(s => (
            <div key={s.label} className="flex items-center gap-2.5 p-3 rounded-lg border border-border/50 bg-card">
              <div className="p-2 rounded-md bg-muted/50"><s.icon className={cn('h-4 w-4', s.color)} /></div>
              <div>
                <p className={cn('text-lg font-bold tabular-nums leading-none', s.color)}>{s.value}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* User cards */}
      <div className="space-y-2">
        {userData.map(u => {
          const scoreColor = u.score >= 70 ? 'text-green-600 dark:text-green-400' : u.score >= 40 ? 'text-amber-600 dark:text-amber-400' : 'text-destructive';
          const scoreBg = u.score >= 70 ? 'bg-green-500' : u.score >= 40 ? 'bg-amber-500' : 'bg-destructive';
          return (
            <Card key={u.id} className="border border-border/50">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Avatar className="h-9 w-9 mt-0.5">
                    <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">{getInitials(u.name)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{u.name}</span>
                        {u.topModule && (
                          <Badge variant="secondary" className="text-[9px] capitalize">{u.topModule[0]}</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Zap className={cn('h-3.5 w-3.5', scoreColor)} />
                        <span className={cn('text-lg font-bold tabular-nums', scoreColor)}>{u.score}</span>
                        <span className="text-[10px] text-muted-foreground">/100</span>
                      </div>
                    </div>
                    <Progress value={u.score} className="h-1.5 mb-2" />
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-x-4 gap-y-1 text-[11px]">
                      <div><span className="text-muted-foreground">Total: </span><span className="font-medium">{formatDuration(u.totalMins)}</span></div>
                      <div><span className="text-muted-foreground">Billable: </span><span className="font-medium text-primary">{Math.round(u.billableRatio * 100)}%</span></div>
                      <div><span className="text-muted-foreground">Avg/Day: </span><span className="font-medium">{formatDuration(u.avgDailyMins)}</span></div>
                      <div><span className="text-muted-foreground">Active Days: </span><span className="font-medium">{u.activeDays}</span></div>
                      <div><span className="text-muted-foreground">Tasks: </span><span className="font-medium">{u.tasks.size}</span></div>
                    </div>
                    {/* Module breakdown mini-bar */}
                    {u.totalMins > 0 && (
                      <div className="flex h-1.5 rounded-full overflow-hidden bg-muted mt-2">
                        {Object.entries(u.modules).sort(([, a], [, b]) => b - a).map(([mod, mins]) => {
                          const pct = (mins / u.totalMins) * 100;
                          const colors: Record<string, string> = { delivery: 'bg-blue-500', sales: 'bg-green-500', hr: 'bg-purple-500', general: 'bg-muted-foreground' };
                          return <div key={mod} className={cn('h-full', colors[mod] || colors.general)} style={{ width: `${pct}%` }} />;
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default ProductivityDashboard;
