import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useFieldService, type FieldServiceVisit } from '@/hooks/useFieldService';
import {
  CalendarCheck, Clock, Users, CheckCircle2, AlertTriangle, MapPin,
  TrendingUp, Activity, Briefcase, Target, Sparkles, ArrowUpRight,
} from 'lucide-react';
import { format, isToday, isBefore, startOfWeek, endOfWeek, isWithinInterval, formatDistanceToNow } from 'date-fns';
import type { ModuleType } from './ModuleFilterBar';
import type { VisitScope } from './VisitScopeBar';

interface Props {
  moduleFilter: ModuleType;
  scope: VisitScope;
  currentUserId?: string;
  onOpenVisit?: (v: FieldServiceVisit) => void;
}

const MODULE_COLORS: Record<string, string> = {
  crm: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-200/60',
  itsm: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-200/60',
  amc: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200/60',
  project: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-200/60',
  hr: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-200/60',
  vendor: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200/60',
  audit: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-200/60',
  general: 'bg-muted text-muted-foreground border-border',
};

const STATUS_ACCENTS: Record<string, string> = {
  completed: 'text-emerald-600',
  on_site: 'text-blue-600',
  in_transit: 'text-sky-600',
  scheduled: 'text-slate-600',
  assigned: 'text-indigo-600',
  cancelled: 'text-rose-600',
  rescheduled: 'text-amber-600',
};

export const EnterpriseVisitDashboard: React.FC<Props> = ({ moduleFilter, scope, currentUserId, onOpenVisit }) => {
  const { visits } = useFieldService();

  const filtered = useMemo(() => {
    let list = visits;
    if (moduleFilter !== 'all') list = list.filter(v => v.module_type === moduleFilter);
    if (scope === 'mine' && currentUserId) {
      list = list.filter(v =>
        v.assigned_user_id === currentUserId ||
        v.created_by === currentUserId ||
        (v.assigned_engineers || []).some(e => e.id === currentUserId)
      );
    }
    return list;
  }, [visits, moduleFilter, scope, currentUserId]);

  const stats = useMemo(() => {
    const today = filtered.filter(v => isToday(new Date(v.visit_date)));
    const weekStart = startOfWeek(new Date());
    const weekEnd = endOfWeek(new Date());
    const weekVisits = filtered.filter(v =>
      isWithinInterval(new Date(v.visit_date), { start: weekStart, end: weekEnd })
    );
    const completedWeek = weekVisits.filter(v => v.status === 'completed');
    const pendingApprovals = filtered.filter(v => v.approval_status === 'pending');
    const inProgress = filtered.filter(v => ['in_transit', 'on_site'].includes(v.status));
    const overdue = filtered.filter(v =>
      ['scheduled', 'assigned'].includes(v.status) &&
      v.approval_status === 'approved' &&
      isBefore(new Date(v.visit_date), new Date()) && !isToday(new Date(v.visit_date))
    );
    const activeStaff = new Set(inProgress.map(v => v.assigned_user_id).filter(Boolean));
    const totalDistance = filtered.reduce((s, v) => s + (v.distance_km || 0), 0);
    const completionRate = weekVisits.length
      ? Math.round((completedWeek.length / weekVisits.length) * 100)
      : 0;

    return {
      todayCount: today.length,
      todayList: today.sort((a, b) =>
        new Date(a.scheduled_time || a.visit_date).getTime() -
        new Date(b.scheduled_time || b.visit_date).getTime()
      ),
      weekCount: weekVisits.length,
      completedWeek: completedWeek.length,
      pendingApprovals: pendingApprovals.length,
      inProgress: inProgress.length,
      overdue: overdue.length,
      activeStaff: activeStaff.size,
      totalDistance: Math.round(totalDistance),
      completionRate,
    };
  }, [filtered]);

  const byModule = useMemo(() => {
    const m = new Map<string, number>();
    filtered.forEach(v => {
      const key = v.module_type || 'general';
      m.set(key, (m.get(key) || 0) + 1);
    });
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [filtered]);

  const pipelineByStatus = useMemo(() => {
    const order = ['scheduled', 'assigned', 'in_transit', 'on_site', 'completed'];
    const m = new Map<string, number>();
    order.forEach(s => m.set(s, 0));
    filtered.forEach(v => m.set(v.status, (m.get(v.status) || 0) + 1));
    const total = Array.from(m.values()).reduce((a, b) => a + b, 0) || 1;
    return order.map(s => ({ status: s, count: m.get(s) || 0, pct: Math.round(((m.get(s) || 0) / total) * 100) }));
  }, [filtered]);

  const topPerformers = useMemo(() => {
    const m = new Map<string, { name: string; total: number; completed: number }>();
    filtered.forEach(v => {
      const name = v.engineer_name || 'Unassigned';
      const e = m.get(name) || { name, total: 0, completed: 0 };
      e.total++;
      if (v.status === 'completed') e.completed++;
      m.set(name, e);
    });
    return Array.from(m.values())
      .filter(e => e.name !== 'Unassigned')
      .sort((a, b) => b.completed - a.completed)
      .slice(0, 5);
  }, [filtered]);

  const recentActivity = useMemo(() => {
    return [...filtered]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 6);
  }, [filtered]);

  return (
    <div className="space-y-4 page-enter">
      {/* Hero KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard label="Today" value={stats.todayCount} Icon={CalendarCheck}
          accent="from-indigo-500 to-violet-500" trend={`${stats.weekCount} this week`} />
        <KpiCard label="In Progress" value={stats.inProgress} Icon={Activity}
          accent="from-sky-500 to-blue-600" trend={`${stats.activeStaff} active staff`} />
        <KpiCard label="Pending Approval" value={stats.pendingApprovals} Icon={Clock}
          accent="from-amber-500 to-orange-500" trend={stats.pendingApprovals ? 'Action needed' : 'All clear'} />
        <KpiCard label="Overdue" value={stats.overdue} Icon={AlertTriangle}
          accent="from-rose-500 to-red-600" trend={stats.overdue ? 'Past due' : 'On track'} />
        <KpiCard label="Completion" value={`${stats.completionRate}%`} Icon={CheckCircle2}
          accent="from-emerald-500 to-teal-600" trend={`${stats.completedWeek}/${stats.weekCount} week`} />
        <KpiCard label="Travel (km)" value={stats.totalDistance} Icon={MapPin}
          accent="from-slate-500 to-slate-700" trend="Total logged" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Today's agenda */}
        <Card className="lg:col-span-2 border-border/60 shadow-sm">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm flex items-center gap-2">
                <CalendarCheck className="h-4 w-4 text-primary" /> Today's Agenda
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {stats.todayCount} scheduled · {stats.inProgress} in progress
              </p>
            </div>
            <Badge variant="outline" className="text-[10px]">{format(new Date(), 'EEE, MMM dd')}</Badge>
          </CardHeader>
          <CardContent>
            {stats.todayList.length === 0 ? (
              <div className="text-center py-8 text-xs text-muted-foreground">
                <Sparkles className="h-6 w-6 mx-auto mb-2 opacity-40" />
                Nothing scheduled today.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[320px] overflow-y-auto pr-1">
                {stats.todayList.map(v => <AgendaRow key={v.id} v={v} onClick={() => onOpenVisit?.(v)} />)}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pipeline by status */}
        <Card className="border-border/60 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" /> Visit Pipeline
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Status distribution</p>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {pipelineByStatus.map(s => (
              <div key={s.status}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className={`capitalize font-medium ${STATUS_ACCENTS[s.status] || ''}`}>
                    {s.status.replace('_', ' ')}
                  </span>
                  <span className="text-muted-foreground tabular-nums">{s.count}</span>
                </div>
                <Progress value={s.pct} className="h-1.5" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* By module */}
        <Card className="border-border/60 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-primary" /> Department Mix
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {byModule.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">No visits yet</p>
            ) : byModule.map(([mod, count]) => (
              <div key={mod} className="flex items-center justify-between p-2 rounded-md hover:bg-muted/40 transition">
                <Badge variant="outline" className={`capitalize text-[10px] ${MODULE_COLORS[mod] || MODULE_COLORS.general}`}>
                  {mod}
                </Badge>
                <span className="text-sm font-semibold tabular-nums">{count}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Top performers */}
        <Card className="border-border/60 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> Top Performers
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">By completed visits</p>
          </CardHeader>
          <CardContent className="space-y-2">
            {topPerformers.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">No data</p>
            ) : topPerformers.map((p, i) => {
              const rate = p.total ? Math.round((p.completed / p.total) * 100) : 0;
              return (
                <div key={p.name} className="flex items-center gap-2.5">
                  <div className={`h-6 w-6 rounded-md flex items-center justify-center text-[10px] font-bold ${
                    i === 0 ? 'bg-amber-100 text-amber-700' :
                    i === 1 ? 'bg-slate-200 text-slate-700' :
                    i === 2 ? 'bg-orange-100 text-orange-700' : 'bg-muted text-muted-foreground'
                  }`}>#{i + 1}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium truncate">{p.name}</div>
                    <Progress value={rate} className="h-1 mt-1" />
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-semibold tabular-nums">{p.completed}/{p.total}</div>
                    <div className="text-[10px] text-muted-foreground">{rate}%</div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card className="border-border/60 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" /> Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
            {recentActivity.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">Nothing yet</p>
            ) : recentActivity.map(v => (
              <button key={v.id} type="button" onClick={() => onOpenVisit?.(v)} className="w-full text-left flex items-start gap-2 p-1.5 rounded-md hover:bg-muted/40 transition">
                <div className={`mt-1 h-1.5 w-1.5 rounded-full ${
                  v.status === 'completed' ? 'bg-emerald-500' :
                  ['in_transit', 'on_site'].includes(v.status) ? 'bg-blue-500' :
                  v.approval_status === 'pending' ? 'bg-amber-500' : 'bg-slate-400'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{v.visit_title || 'Untitled visit'}</p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {v.client_name || v.reference_label || '—'} ·{' '}
                    {formatDistanceToNow(new Date(v.created_at), { addSuffix: true })}
                  </p>
                </div>
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const KpiCard: React.FC<{ label: string; value: React.ReactNode; Icon: any; accent: string; trend?: string }> =
  ({ label, value, Icon, accent, trend }) => (
  <Card className="border-border/60 shadow-sm hover-lift overflow-hidden relative group">
    <div className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${accent} opacity-80`} />
    <CardContent className="p-3.5">
      <div className="flex items-center justify-between mb-1.5">
        <div className={`p-1.5 rounded-md bg-gradient-to-br ${accent} text-white shadow-sm`}>
          <Icon className="h-3.5 w-3.5" />
        </div>
        <ArrowUpRight className="h-3 w-3 text-muted-foreground/40 group-hover:text-muted-foreground transition" />
      </div>
      <div className="text-xl font-bold tabular-nums leading-tight">{value}</div>
      <div className="text-[10px] text-muted-foreground mt-0.5 font-medium">{label}</div>
      {trend && <div className="text-[10px] text-muted-foreground/70 mt-0.5 truncate">{trend}</div>}
    </CardContent>
  </Card>
);

const AgendaRow: React.FC<{ v: FieldServiceVisit; onClick?: () => void }> = ({ v, onClick }) => {
  const timeStr = v.scheduled_time ? format(new Date(v.scheduled_time), 'HH:mm') : '—';
  return (
    <button type="button" onClick={onClick} className="w-full text-left flex items-center gap-3 p-2 rounded-md border border-border/40 bg-card/50 hover:bg-muted/30 hover:border-border transition group">

      <div className="text-center w-12 shrink-0">
        <div className="text-[10px] uppercase text-muted-foreground font-medium">Time</div>
        <div className="text-xs font-bold tabular-nums">{timeStr}</div>
      </div>
      <div className="h-8 w-px bg-border/60" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-semibold truncate">{v.visit_title || 'Untitled visit'}</span>
          {v.module_type && (
            <Badge variant="outline" className={`text-[9px] capitalize px-1 py-0 ${MODULE_COLORS[v.module_type] || MODULE_COLORS.general}`}>
              {v.module_type}
            </Badge>
          )}
        </div>
        <p className="text-[10px] text-muted-foreground truncate">
          {v.client_name || v.reference_label || 'No client'} · {v.engineer_name || 'Unassigned'}
        </p>
      </div>
      <Badge variant="outline" className={`text-[10px] capitalize shrink-0 ${STATUS_ACCENTS[v.status] || ''}`}>
        {v.status.replace('_', ' ')}
      </Badge>
    </button>

  );
};

export default EnterpriseVisitDashboard;
