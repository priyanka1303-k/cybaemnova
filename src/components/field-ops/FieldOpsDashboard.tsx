import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useFieldService } from '@/hooks/useFieldService';
import { CalendarCheck, Clock, Users, CheckCircle2, AlertTriangle, MapPin, TrendingUp } from 'lucide-react';
import { format, isToday, isBefore, startOfWeek, endOfWeek, isWithinInterval } from 'date-fns';
import type { ModuleType } from './ModuleFilterBar';

interface Props {
  moduleFilter: ModuleType;
}

export const FieldOpsDashboard: React.FC<Props> = ({ moduleFilter }) => {
  const { visits } = useFieldService();

  const filtered = useMemo(() => {
    if (moduleFilter === 'all') return visits;
    return visits.filter(v => v.module_type === moduleFilter);
  }, [visits, moduleFilter]);

  const stats = useMemo(() => {
    const today = filtered.filter(v => isToday(new Date(v.visit_date)));
    const pendingApprovals = filtered.filter(v => v.approval_status === 'pending');
    const inProgress = filtered.filter(v => ['in_transit', 'on_site'].includes(v.status));
    const weekStart = startOfWeek(new Date());
    const weekEnd = endOfWeek(new Date());
    const completedWeek = filtered.filter(v =>
      v.status === 'completed' &&
      isWithinInterval(new Date(v.visit_date), { start: weekStart, end: weekEnd })
    );
    const overdue = filtered.filter(v =>
      ['scheduled', 'assigned'].includes(v.status) &&
      v.approval_status === 'approved' &&
      isBefore(new Date(v.visit_date), new Date()) && !isToday(new Date(v.visit_date))
    );
    const activeStaff = new Set([
      ...inProgress.map(v => v.assigned_user_id).filter(Boolean),
    ]);
    const totalDistance = filtered.reduce((s, v) => s + (v.distance_km || 0), 0);

    return {
      today: today.length,
      pendingApprovals: pendingApprovals.length,
      inProgress: inProgress.length,
      completedWeek: completedWeek.length,
      overdue: overdue.length,
      activeStaff: activeStaff.size,
      totalDistance: Math.round(totalDistance),
    };
  }, [filtered]);

  const cards = [
    { label: "Today's Visits", value: stats.today, Icon: CalendarCheck, color: 'text-indigo-600 bg-indigo-100 dark:bg-indigo-950/40' },
    { label: 'Pending Approvals', value: stats.pendingApprovals, Icon: Clock, color: 'text-amber-600 bg-amber-100 dark:bg-amber-950/40' },
    { label: 'Active Field Staff', value: stats.activeStaff, Icon: Users, color: 'text-purple-600 bg-purple-100 dark:bg-purple-950/40' },
    { label: 'Completed (Week)', value: stats.completedWeek, Icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-100 dark:bg-emerald-950/40' },
    { label: 'Overdue', value: stats.overdue, Icon: AlertTriangle, color: 'text-red-600 bg-red-100 dark:bg-red-950/40' },
    { label: 'Travel (km)', value: stats.totalDistance, Icon: MapPin, color: 'text-blue-600 bg-blue-100 dark:bg-blue-950/40' },
  ];

  const upcoming = useMemo(() =>
    filtered
      .filter(v => v.approval_status === 'approved' && new Date(v.visit_date) >= new Date(new Date().setHours(0,0,0,0)))
      .sort((a, b) => new Date(a.visit_date).getTime() - new Date(b.visit_date).getTime())
      .slice(0, 6),
    [filtered]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {cards.map(c => (
          <Card key={c.label} className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className={`p-2 rounded-lg ${c.color}`}>
                  <c.Icon className="h-4 w-4" />
                </div>
                <TrendingUp className="h-3 w-3 text-muted-foreground/50" />
              </div>
              <div className="text-2xl font-bold">{c.value}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">{c.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-sm">Upcoming Approved Visits</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {upcoming.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-6">No upcoming approved visits</p>
          ) : upcoming.map(v => (
            <div key={v.id} className="flex items-center justify-between gap-3 p-2.5 rounded-md border bg-card hover:bg-muted/30 transition">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium truncate">{v.visit_title || 'Untitled Visit'}</span>
                  {v.module_type && <Badge variant="outline" className="text-[10px] capitalize">{v.module_type}</Badge>}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  {v.client_name || v.reference_label || 'No client'} · {v.engineer_name || 'Unassigned'}
                </p>
              </div>
              <div className="text-right">
                <div className="text-xs font-medium">{format(new Date(v.visit_date), 'MMM dd')}</div>
                <div className="text-[10px] text-muted-foreground">{v.scheduled_time ? format(new Date(v.scheduled_time), 'p') : '—'}</div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

export default FieldOpsDashboard;
