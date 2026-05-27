import React, { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import {
  Trophy, Users, TrendingUp, TrendingDown, Clock, MapPin,
  Target, Award, Building2, Activity, Star, Crown, Medal,
  CheckCircle2, AlertTriangle, Flame, BarChart3,
} from 'lucide-react';
import { useFieldService, type FieldServiceVisit } from '@/hooks/useFieldService';
import { cn } from '@/lib/utils';
import { parseISO, isAfter, subDays, differenceInMinutes } from 'date-fns';

interface Props {
  onOpenVisit?: (v: FieldServiceVisit) => void;
}

interface PerfRow {
  id: string;
  name: string;
  initials: string;
  total: number;
  completed: number;
  onTime: number;
  cancelled: number;
  withMom: number;
  avgDuration: number; // minutes
  score: number; // 0-100
  trend: number; // pct vs prev period
  topModule: string;
}

const MEDAL = [
  { icon: Crown, tint: 'text-amber-500 bg-amber-50 border-amber-200' },
  { icon: Trophy, tint: 'text-slate-500 bg-slate-50 border-slate-200' },
  { icon: Medal, tint: 'text-orange-500 bg-orange-50 border-orange-200' },
];

const VisitTeamPerformance: React.FC<Props> = ({ onOpenVisit }) => {
  const { visits } = useFieldService();
  const [period, setPeriod] = useState<7 | 30 | 90>(30);

  const rows = useMemo<PerfRow[]>(() => {
    const now = new Date();
    const cutoff = subDays(now, period);
    const prevCutoff = subDays(now, period * 2);

    const inWindow = visits.filter((v) => isAfter(parseISO(v.visit_date), cutoff));
    const prevWindow = visits.filter(
      (v) =>
        isAfter(parseISO(v.visit_date), prevCutoff) &&
        !isAfter(parseISO(v.visit_date), cutoff)
    );

    const byEng = new Map<string, FieldServiceVisit[]>();
    inWindow.forEach((v) => {
      const id = v.assigned_user_id || 'unassigned';
      const arr = byEng.get(id) || [];
      arr.push(v);
      byEng.set(id, arr);
    });

    const prevByEng = new Map<string, number>();
    prevWindow.forEach((v) => {
      const id = v.assigned_user_id || 'unassigned';
      prevByEng.set(id, (prevByEng.get(id) || 0) + 1);
    });

    const result: PerfRow[] = [];
    byEng.forEach((vs, id) => {
      if (id === 'unassigned') return;
      const name = vs[0].engineer_name || 'Unknown';
      const completed = vs.filter((v) => v.status === 'completed').length;
      const cancelled = vs.filter((v) => v.status === 'cancelled').length;
      const withMom = vs.filter(
        (v) => v.status === 'completed' && (v.work_done_summary || v.report_notes)
      ).length;
      const onTime = vs.filter((v) => {
        if (!v.check_in_time || !v.scheduled_time) return false;
        const sched = new Date(`${v.visit_date}T${v.scheduled_time}`);
        const actual = parseISO(v.check_in_time);
        return differenceInMinutes(actual, sched) <= 15;
      }).length;
      const durations = vs
        .filter((v) => v.check_in_time && v.check_out_time)
        .map((v) => differenceInMinutes(parseISO(v.check_out_time!), parseISO(v.check_in_time!)));
      const avgDuration =
        durations.length > 0 ? durations.reduce((s, d) => s + d, 0) / durations.length : 0;

      // module distribution
      const modCount = new Map<string, number>();
      vs.forEach((v) => {
        const m = v.module_type || v.visit_type || 'other';
        modCount.set(m, (modCount.get(m) || 0) + 1);
      });
      const topModule =
        [...modCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '—';

      const completionRate = vs.length ? (completed / vs.length) * 100 : 0;
      const momRate = completed ? (withMom / completed) * 100 : 0;
      const onTimeRate = vs.length ? (onTime / vs.length) * 100 : 0;
      const cancelPenalty = vs.length ? (cancelled / vs.length) * 100 : 0;
      const score = Math.max(
        0,
        Math.min(
          100,
          Math.round(
            completionRate * 0.4 + momRate * 0.25 + onTimeRate * 0.25 - cancelPenalty * 0.5 +
              Math.min(vs.length, 20)
          )
        )
      );

      const prev = prevByEng.get(id) || 0;
      const trend = prev === 0 ? (vs.length > 0 ? 100 : 0) : ((vs.length - prev) / prev) * 100;

      result.push({
        id,
        name,
        initials: name.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase(),
        total: vs.length,
        completed,
        onTime,
        cancelled,
        withMom,
        avgDuration,
        score,
        trend,
        topModule,
      });
    });

    return result.sort((a, b) => b.score - a.score);
  }, [visits, period]);

  // Department breakdown
  const deptStats = useMemo(() => {
    const now = new Date();
    const cutoff = subDays(now, period);
    const inWindow = visits.filter((v) => isAfter(parseISO(v.visit_date), cutoff));
    const byMod = new Map<string, { total: number; done: number }>();
    inWindow.forEach((v) => {
      const m = v.module_type || v.visit_type || 'other';
      const cur = byMod.get(m) || { total: 0, done: 0 };
      cur.total += 1;
      if (v.status === 'completed') cur.done += 1;
      byMod.set(m, cur);
    });
    return [...byMod.entries()]
      .map(([mod, s]) => ({ mod, ...s, rate: s.total ? (s.done / s.total) * 100 : 0 }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [visits, period]);

  const team = useMemo(() => {
    const total = rows.reduce((s, r) => s + r.total, 0);
    const completed = rows.reduce((s, r) => s + r.completed, 0);
    const avgScore = rows.length ? rows.reduce((s, r) => s + r.score, 0) / rows.length : 0;
    return {
      members: rows.length,
      total,
      completed,
      rate: total ? (completed / total) * 100 : 0,
      avgScore,
    };
  }, [rows]);

  return (
    <div className="space-y-4">
      {/* Header & period switch */}
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h3 className="text-base font-semibold flex items-center gap-1.5">
            <Trophy className="h-4 w-4 text-amber-500" /> Team Visit Performance
          </h3>
          <p className="text-xs text-muted-foreground">
            Department leaderboard, execution quality and trend intelligence
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border/60 bg-muted/30 p-0.5">
          {([7, 30, 90] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn(
                'px-2.5 py-1 text-[11px] rounded-md transition font-medium',
                period === p ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {p}d
            </button>
          ))}
        </div>
      </div>

      {/* Team KPI band */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Members', value: team.members, icon: Users, tint: 'from-slate-500/15 to-slate-500/5 text-slate-700' },
          { label: 'Visits', value: team.total, icon: Activity, tint: 'from-primary/15 to-primary/5 text-primary' },
          { label: 'Completed', value: team.completed, icon: CheckCircle2, tint: 'from-emerald-500/15 to-emerald-500/5 text-emerald-700' },
          { label: 'Success rate', value: `${team.rate.toFixed(0)}%`, icon: Target, tint: 'from-blue-500/15 to-blue-500/5 text-blue-700' },
          { label: 'Avg score', value: team.avgScore.toFixed(0), icon: Star, tint: 'from-violet-500/15 to-violet-500/5 text-violet-700' },
        ].map((s) => (
          <Card key={s.label} className={cn('border-border/60 bg-gradient-to-br', s.tint)}>
            <CardContent className="p-3 flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-background/60 flex items-center justify-center shrink-0">
                <s.icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wide opacity-80">{s.label}</p>
                <p className="text-lg font-bold tabular-nums leading-tight">{s.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1.7fr_1fr] gap-4">
        {/* Leaderboard */}
        <Card className="border-border/60">
          <CardContent className="p-0">
            <div className="px-3 py-2 border-b border-border/50 flex items-center justify-between">
              <p className="text-xs font-semibold flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5" /> Leaderboard
              </p>
              <span className="text-[10px] text-muted-foreground">
                Score = completion × 0.4 + MOM × 0.25 + on-time × 0.25 − cancellations
              </span>
            </div>
            {rows.length === 0 ? (
              <div className="p-10 text-center text-muted-foreground">
                <Users className="h-10 w-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No assigned visits in this window</p>
              </div>
            ) : (
              <div className="divide-y divide-border/40">
                {rows.map((r, idx) => {
                  const medal = MEDAL[idx];
                  const Trend = r.trend >= 0 ? TrendingUp : TrendingDown;
                  return (
                    <div key={r.id} className="px-3 py-2.5 flex items-center gap-3 hover:bg-muted/30">
                      <div className="flex items-center gap-2 w-8 shrink-0">
                        {medal ? (
                          <div
                            className={cn(
                              'h-7 w-7 rounded-lg border flex items-center justify-center',
                              medal.tint
                            )}
                          >
                            <medal.icon className="h-3.5 w-3.5" />
                          </div>
                        ) : (
                          <span className="text-[11px] font-semibold text-muted-foreground w-7 text-center">
                            #{idx + 1}
                          </span>
                        )}
                      </div>
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarFallback className="text-[10px] bg-gradient-to-br from-primary/20 to-violet-500/20 text-primary">
                          {r.initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">{r.name}</p>
                          <Badge variant="outline" className="text-[9px] capitalize">
                            {r.topModule}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-[10px] text-muted-foreground">
                          <span className="flex items-center gap-0.5">
                            <Activity className="h-2.5 w-2.5" />
                            {r.total} visits
                          </span>
                          <span className="flex items-center gap-0.5">
                            <CheckCircle2 className="h-2.5 w-2.5 text-emerald-600" />
                            {r.completed}
                          </span>
                          <span className="flex items-center gap-0.5">
                            <Clock className="h-2.5 w-2.5" />
                            {Math.round(r.avgDuration)}m
                          </span>
                          {r.cancelled > 0 && (
                            <span className="flex items-center gap-0.5 text-rose-600">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              {r.cancelled}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="w-28 shrink-0">
                        <div className="flex items-center justify-between text-[10px] mb-0.5">
                          <span className="text-muted-foreground">Score</span>
                          <span className="font-semibold tabular-nums">{r.score}</span>
                        </div>
                        <Progress value={r.score} className="h-1.5" />
                      </div>
                      <div className="w-12 shrink-0 text-right">
                        <div
                          className={cn(
                            'inline-flex items-center gap-0.5 text-[10px] font-medium',
                            r.trend >= 0 ? 'text-emerald-600' : 'text-rose-600'
                          )}
                        >
                          <Trend className="h-2.5 w-2.5" />
                          {Math.abs(r.trend).toFixed(0)}%
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Department visibility */}
        <div className="space-y-3">
          <Card className="border-border/60">
            <CardContent className="p-3 space-y-3">
              <p className="text-xs font-semibold flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5" /> Department Distribution
              </p>
              {deptStats.length === 0 ? (
                <p className="text-[11px] text-muted-foreground text-center py-4">
                  No data in this window
                </p>
              ) : (
                <div className="space-y-2.5">
                  {deptStats.map((d) => (
                    <div key={d.mod}>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="capitalize font-medium">{d.mod}</span>
                        <span className="text-muted-foreground tabular-nums">
                          {d.done}/{d.total} · {d.rate.toFixed(0)}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-primary to-violet-500 rounded-full transition-all"
                          style={{ width: `${Math.min(100, (d.total / (deptStats[0]?.total || 1)) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-amber-200/60 bg-gradient-to-br from-amber-50/40 to-background">
            <CardContent className="p-3 space-y-2">
              <p className="text-xs font-semibold flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-amber-600" /> Hot streaks
              </p>
              {rows.slice(0, 3).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center gap-2 p-1.5 rounded-md bg-background/60 border border-border/40"
                >
                  <Avatar className="h-6 w-6">
                    <AvatarFallback className="text-[9px]">{r.initials}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-medium truncate">{r.name}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {r.completed} completed · {Math.round((r.completed / Math.max(1, r.total)) * 100)}% success
                    </p>
                  </div>
                  <Badge className="text-[9px] bg-amber-100 text-amber-800 hover:bg-amber-100">
                    +{r.trend.toFixed(0)}%
                  </Badge>
                </div>
              ))}
              {rows.length === 0 && (
                <p className="text-[11px] text-muted-foreground text-center py-2">
                  No active engineers yet
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/60">
            <CardContent className="p-3 space-y-2">
              <p className="text-xs font-semibold flex items-center gap-1.5">
                <BarChart3 className="h-3.5 w-3.5" /> Coverage signals
              </p>
              {[
                { label: 'Avg visits / engineer', value: rows.length ? (team.total / rows.length).toFixed(1) : '0' },
                { label: 'MOM compliance', value: `${rows.length ? (rows.reduce((s, r) => s + (r.completed ? (r.withMom / r.completed) * 100 : 0), 0) / rows.length).toFixed(0) : 0}%` },
                { label: 'On-time check-in', value: `${rows.length ? (rows.reduce((s, r) => s + (r.total ? (r.onTime / r.total) * 100 : 0), 0) / rows.length).toFixed(0) : 0}%` },
                { label: 'Avg on-site', value: `${rows.length ? Math.round(rows.reduce((s, r) => s + r.avgDuration, 0) / rows.length) : 0} min` },
              ].map((s) => (
                <div key={s.label} className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">{s.label}</span>
                  <span className="font-semibold tabular-nums">{s.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default VisitTeamPerformance;
