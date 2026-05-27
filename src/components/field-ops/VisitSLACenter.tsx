import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  AlertTriangle, Clock, Flame, ShieldAlert, TrendingDown, TrendingUp,
  Timer, ArrowUpRight, CheckCircle2, XCircle, Bell, Zap,
} from 'lucide-react';
import { useFieldService, type FieldServiceVisit } from '@/hooks/useFieldService';
import {
  differenceInMinutes, differenceInHours, formatDistanceToNow, isAfter, isBefore, subDays,
} from 'date-fns';
import { cn } from '@/lib/utils';

interface Props {
  onOpenVisit?: (v: FieldServiceVisit) => void;
}

// Priority SLA hours: critical=4h, high=8h, medium=24h, low=72h
const SLA_HOURS: Record<string, number> = {
  critical: 4,
  high: 8,
  medium: 24,
  low: 72,
};

type SLABucket = 'breached' | 'at_risk' | 'on_track' | 'completed_late' | 'completed_ontime';

interface SLAEntry {
  visit: FieldServiceVisit;
  slaHours: number;
  elapsedHours: number;
  remainingHours: number;
  percent: number;
  bucket: SLABucket;
  breachHours: number;
}

const VisitSLACenter: React.FC<Props> = ({ onOpenVisit }) => {
  const { visits } = useFieldService();
  const [filter, setFilter] = useState<SLABucket | 'all'>('breached');

  const entries: SLAEntry[] = useMemo(() => {
    const now = new Date();
    return visits.map((v) => {
      const sla = SLA_HOURS[v.priority] ?? 24;
      const start = new Date(v.created_at);
      const end = v.check_out_time ? new Date(v.check_out_time) : now;
      const elapsed = differenceInMinutes(end, start) / 60;
      const remaining = sla - elapsed;
      const percent = Math.min(100, (elapsed / sla) * 100);
      const isClosed = v.status === 'completed' || v.status === 'cancelled';

      let bucket: SLABucket;
      let breachHours = 0;
      if (isClosed) {
        breachHours = Math.max(0, elapsed - sla);
        bucket = breachHours > 0 ? 'completed_late' : 'completed_ontime';
      } else if (remaining < 0) {
        breachHours = Math.abs(remaining);
        bucket = 'breached';
      } else if (percent >= 75) {
        bucket = 'at_risk';
      } else {
        bucket = 'on_track';
      }

      return {
        visit: v,
        slaHours: sla,
        elapsedHours: elapsed,
        remainingHours: remaining,
        percent,
        bucket,
        breachHours,
      };
    });
  }, [visits]);

  const counts = useMemo(() => {
    const c: Record<SLABucket, number> = {
      breached: 0, at_risk: 0, on_track: 0, completed_late: 0, completed_ontime: 0,
    };
    entries.forEach(e => { c[e.bucket]++; });
    return c;
  }, [entries]);

  // Compliance: % of completed visits that hit SLA in last 30d
  const compliance30d = useMemo(() => {
    const cutoff = subDays(new Date(), 30);
    const closed = entries.filter(e =>
      (e.bucket === 'completed_late' || e.bucket === 'completed_ontime') &&
      isAfter(new Date(e.visit.check_out_time || e.visit.created_at), cutoff)
    );
    if (!closed.length) return { rate: 0, total: 0, onTime: 0 };
    const onTime = closed.filter(e => e.bucket === 'completed_ontime').length;
    return { rate: (onTime / closed.length) * 100, total: closed.length, onTime };
  }, [entries]);

  // Trend: previous 30d
  const compliancePrev = useMemo(() => {
    const cutoffEnd = subDays(new Date(), 30);
    const cutoffStart = subDays(new Date(), 60);
    const closed = entries.filter(e => {
      if (e.bucket !== 'completed_late' && e.bucket !== 'completed_ontime') return false;
      const d = new Date(e.visit.check_out_time || e.visit.created_at);
      return isAfter(d, cutoffStart) && isBefore(d, cutoffEnd);
    });
    if (!closed.length) return 0;
    return (closed.filter(e => e.bucket === 'completed_ontime').length / closed.length) * 100;
  }, [entries]);

  const trend = compliance30d.rate - compliancePrev;

  // Worst offenders by engineer
  const byEngineer = useMemo(() => {
    const map = new Map<string, { name: string; breached: number; total: number }>();
    entries.forEach(e => {
      const id = e.visit.assigned_user_id || 'unassigned';
      const name = e.visit.engineer_name || 'Unassigned';
      const cur = map.get(id) || { name, breached: 0, total: 0 };
      cur.total++;
      if (e.bucket === 'breached' || e.bucket === 'completed_late') cur.breached++;
      map.set(id, cur);
    });
    return Array.from(map.values())
      .filter(e => e.total >= 2)
      .map(e => ({ ...e, rate: (e.breached / e.total) * 100 }))
      .sort((a, b) => b.rate - a.rate)
      .slice(0, 5);
  }, [entries]);

  // Escalation chain logic (display only)
  const escalations = useMemo(() => {
    return entries
      .filter(e => e.bucket === 'breached')
      .map(e => {
        const overdue = e.breachHours;
        let level: 1 | 2 | 3;
        let target: string;
        if (overdue < e.slaHours * 0.5) { level = 1; target = 'Engineer'; }
        else if (overdue < e.slaHours) { level = 2; target = 'Team Lead'; }
        else { level = 3; target = 'Operations Head'; }
        return { ...e, level, target };
      })
      .sort((a, b) => b.breachHours - a.breachHours);
  }, [entries]);

  const filtered = useMemo(() => {
    if (filter === 'all') return entries;
    return entries.filter(e => e.bucket === filter);
  }, [entries, filter]);

  const bucketMeta: Record<SLABucket, { label: string; color: string; icon: React.ElementType }> = {
    breached: { label: 'Breached', color: 'text-destructive', icon: Flame },
    at_risk: { label: 'At Risk', color: 'text-amber-600', icon: AlertTriangle },
    on_track: { label: 'On Track', color: 'text-emerald-600', icon: CheckCircle2 },
    completed_late: { label: 'Closed Late', color: 'text-orange-600', icon: XCircle },
    completed_ontime: { label: 'Closed On-Time', color: 'text-green-600', icon: CheckCircle2 },
  };

  return (
    <div className="space-y-4">
      {/* Header KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <Flame className="h-4 w-4 text-destructive" />
              <Badge variant="destructive" className="text-[10px]">LIVE</Badge>
            </div>
            <div className="mt-2 text-2xl font-bold text-destructive">{counts.breached}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Breached SLAs</div>
          </CardContent>
        </Card>

        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardContent className="p-4">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <div className="mt-2 text-2xl font-bold text-amber-700">{counts.at_risk}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">At Risk (≥75%)</div>
          </CardContent>
        </Card>

        <Card className="border-emerald-500/30 bg-emerald-500/5">
          <CardContent className="p-4">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <div className="mt-2 text-2xl font-bold text-emerald-700">{counts.on_track}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">On Track</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <ShieldAlert className="h-4 w-4 text-muted-foreground" />
              <Badge variant="outline" className="text-[10px]">30d</Badge>
            </div>
            <div className="mt-2 text-2xl font-bold">{compliance30d.rate.toFixed(0)}%</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              Compliance ({compliance30d.onTime}/{compliance30d.total})
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              {trend >= 0
                ? <TrendingUp className="h-4 w-4 text-emerald-600" />
                : <TrendingDown className="h-4 w-4 text-destructive" />}
              <Badge variant="outline" className="text-[10px]">vs prev</Badge>
            </div>
            <div className={cn(
              "mt-2 text-2xl font-bold",
              trend >= 0 ? "text-emerald-700" : "text-destructive"
            )}>
              {trend >= 0 ? '+' : ''}{trend.toFixed(1)}%
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Trend (30d)</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: SLA matrix + list */}
        <div className="lg:col-span-2 space-y-4">
          {/* Priority SLA matrix */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Timer className="h-4 w-4 text-primary" /> SLA Definitions by Priority
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {Object.entries(SLA_HOURS).map(([p, hrs]) => {
                  const active = entries.filter(e =>
                    e.visit.priority === p &&
                    e.visit.status !== 'completed' &&
                    e.visit.status !== 'cancelled'
                  ).length;
                  const breached = entries.filter(e =>
                    e.visit.priority === p && e.bucket === 'breached'
                  ).length;
                  return (
                    <div key={p} className="rounded-lg border border-border/60 p-3 bg-muted/20">
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="text-[10px] capitalize">{p}</Badge>
                        <span className="text-[10px] text-muted-foreground">{hrs}h</span>
                      </div>
                      <div className="mt-2 text-lg font-bold">{active}</div>
                      <div className="text-[10px] text-muted-foreground">
                        active · <span className="text-destructive">{breached} breached</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Filter chips */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={filter === 'all' ? 'default' : 'outline'}
              onClick={() => setFilter('all')}
              className="h-7 text-xs"
            >
              All ({entries.length})
            </Button>
            {(Object.keys(bucketMeta) as SLABucket[]).map(b => {
              const meta = bucketMeta[b];
              const Icon = meta.icon;
              return (
                <Button
                  key={b}
                  size="sm"
                  variant={filter === b ? 'default' : 'outline'}
                  onClick={() => setFilter(b)}
                  className="h-7 text-xs gap-1"
                >
                  <Icon className={cn("h-3 w-3", filter !== b && meta.color)} />
                  {meta.label} ({counts[b]})
                </Button>
              );
            })}
          </div>

          {/* List */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                {filter === 'all' ? 'All Visits' : bucketMeta[filter].label} · {filtered.length}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[440px]">
                <div className="divide-y divide-border/60">
                  {filtered.length === 0 && (
                    <div className="p-8 text-center text-sm text-muted-foreground">
                      No visits in this bucket.
                    </div>
                  )}
                  {filtered.slice(0, 80).map(e => {
                    const meta = bucketMeta[e.bucket];
                    const Icon = meta.icon;
                    return (
                      <button
                        key={e.visit.id}
                        onClick={() => onOpenVisit?.(e.visit)}
                        className="w-full text-left p-3 hover:bg-muted/40 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <Icon className={cn("h-3.5 w-3.5 shrink-0", meta.color)} />
                              <span className="text-sm font-medium truncate">
                                {e.visit.visit_title || e.visit.client_name || 'Untitled visit'}
                              </span>
                              <Badge variant="outline" className="text-[9px] capitalize shrink-0">
                                {e.visit.priority}
                              </Badge>
                            </div>
                            <div className="mt-1 text-[11px] text-muted-foreground flex items-center gap-2 flex-wrap">
                              <span>{e.visit.engineer_name || 'Unassigned'}</span>
                              <span>·</span>
                              <span className="capitalize">{e.visit.module_type || 'general'}</span>
                              <span>·</span>
                              <span>
                                {e.bucket === 'breached'
                                  ? `Overdue by ${e.breachHours.toFixed(1)}h`
                                  : e.bucket === 'completed_late'
                                  ? `Closed ${e.breachHours.toFixed(1)}h late`
                                  : e.bucket === 'completed_ontime'
                                  ? `Closed in ${e.elapsedHours.toFixed(1)}h`
                                  : `${e.remainingHours.toFixed(1)}h remaining`}
                              </span>
                            </div>
                            {(e.bucket === 'breached' || e.bucket === 'at_risk' || e.bucket === 'on_track') && (
                              <Progress
                                value={e.percent}
                                className={cn(
                                  "h-1 mt-2",
                                  e.bucket === 'breached' && "[&>div]:bg-destructive",
                                  e.bucket === 'at_risk' && "[&>div]:bg-amber-500",
                                  e.bucket === 'on_track' && "[&>div]:bg-emerald-500",
                                )}
                              />
                            )}
                          </div>
                          <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Right: Escalations + offenders */}
        <div className="space-y-4">
          <Card className="border-destructive/30">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Bell className="h-4 w-4 text-destructive" /> Active Escalations
                <Badge variant="destructive" className="ml-auto text-[10px]">
                  {escalations.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[280px]">
                <div className="divide-y divide-border/60">
                  {escalations.length === 0 && (
                    <div className="p-6 text-center text-xs text-muted-foreground">
                      No escalations. Great job!
                    </div>
                  )}
                  {escalations.slice(0, 30).map(e => (
                    <button
                      key={e.visit.id}
                      onClick={() => onOpenVisit?.(e.visit)}
                      className="w-full text-left p-3 hover:bg-muted/40"
                    >
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          "h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold",
                          e.level === 1 && "bg-amber-500/15 text-amber-700",
                          e.level === 2 && "bg-orange-500/15 text-orange-700",
                          e.level === 3 && "bg-destructive/15 text-destructive",
                        )}>
                          L{e.level}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-medium truncate">
                            {e.visit.visit_title || e.visit.client_name || 'Untitled'}
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            → {e.target} · {e.breachHours.toFixed(1)}h over
                          </div>
                        </div>
                        <Zap className="h-3 w-3 text-destructive" />
                      </div>
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-orange-600" /> SLA Risk by Engineer
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {byEngineer.length === 0 && (
                <div className="text-xs text-muted-foreground text-center py-4">
                  Not enough data yet.
                </div>
              )}
              {byEngineer.map((e, idx) => (
                <div key={idx}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium truncate">{e.name}</span>
                    <span className={cn(
                      "font-semibold",
                      e.rate >= 50 ? "text-destructive" : e.rate >= 25 ? "text-amber-600" : "text-emerald-600"
                    )}>
                      {e.rate.toFixed(0)}%
                    </span>
                  </div>
                  <Progress
                    value={e.rate}
                    className={cn(
                      "h-1.5",
                      e.rate >= 50 && "[&>div]:bg-destructive",
                      e.rate >= 25 && e.rate < 50 && "[&>div]:bg-amber-500",
                      e.rate < 25 && "[&>div]:bg-emerald-500",
                    )}
                  />
                  <div className="text-[10px] text-muted-foreground mt-0.5">
                    {e.breached}/{e.total} visits breached
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-primary/5 to-violet-500/5 border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Zap className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <div className="font-semibold">Escalation Policy</div>
                  <div className="text-muted-foreground leading-relaxed">
                    L1 → Engineer (≤50% overdue) ·
                    L2 → Team Lead (≤100%) ·
                    L3 → Ops Head ({'>'}100%)
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default VisitSLACenter;
