import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import MainLayout from '@/components/layout/MainLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Ticket as TicketIcon,
  AlertTriangle,
  Clock,
  CheckCircle2,
  CalendarDays,
  MapPin,
  Star,
  TrendingUp,
  PlayCircle,
  ArrowRight,
  Wrench,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { formatDistanceToNow, isToday, parseISO } from 'date-fns';

const priorityColor: Record<string, string> = {
  critical: 'bg-red-100 text-red-700 border-red-200',
  high: 'bg-orange-100 text-orange-700 border-orange-200',
  medium: 'bg-amber-100 text-amber-700 border-amber-200',
  low: 'bg-slate-100 text-slate-700 border-slate-200',
};

const statusColor: Record<string, string> = {
  open: 'bg-blue-100 text-blue-700',
  assigned: 'bg-indigo-100 text-indigo-700',
  in_progress: 'bg-violet-100 text-violet-700',
  pending: 'bg-amber-100 text-amber-700',
  on_hold: 'bg-amber-100 text-amber-700',
  resolved: 'bg-emerald-100 text-emerald-700',
  closed: 'bg-slate-100 text-slate-700',
  escalated: 'bg-red-100 text-red-700',
};

const slaRemaining = (deadline?: string | null): { label: string; tone: string } => {
  if (!deadline) return { label: 'No SLA', tone: 'text-muted-foreground' };
  const d = new Date(deadline).getTime();
  const diff = d - Date.now();
  if (diff <= 0) return { label: 'SLA breached', tone: 'text-red-600 font-semibold' };
  const h = Math.floor(diff / 36e5);
  if (h < 4) return { label: `${h}h left`, tone: 'text-red-600 font-semibold' };
  if (h < 24) return { label: `${h}h left`, tone: 'text-amber-600' };
  const days = Math.floor(h / 24);
  return { label: `${days}d ${h % 24}h left`, tone: 'text-emerald-600' };
};

const EngineerDashboard: React.FC = () => {
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const navigate = useNavigate();

  // Tickets assigned to me (primary or via junction)
  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ['engineer-tickets', tenantId, user?.id],
    queryFn: async () => {
      if (!user?.id || !tenantId) return [];
      const { data: assignRows } = await supabase
        .from('support_ticket_assignees')
        .select('ticket_id')
        .eq('user_id', user.id);
      const junctionIds = (assignRows || []).map((r: any) => r.ticket_id);

      const orParts = [`assigned_to.eq.${user.id}`];
      if (junctionIds.length) orParts.push(`id.in.(${junctionIds.join(',')})`);

      const { data, error } = await supabase
        .from('support_tickets')
        .select('id, ticket_number, subject, status, priority, sla_deadline, resolution_deadline, due_date, created_at, resolved_at, escalation_level, client:clients(business_name)')
        .eq('tenant_id', tenantId)
        .eq('is_archived', false)
        .or(orParts.join(','))
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id && !!tenantId,
  });

  // Visits assigned to me
  const { data: visits = [] } = useQuery({
    queryKey: ['engineer-visits', tenantId, user?.id],
    queryFn: async () => {
      if (!user?.id || !tenantId) return [];
      const { data, error } = await supabase
        .from('field_service_visits')
        .select('id, visit_title, visit_date, scheduled_time, status, location, check_in_time')
        .eq('tenant_id', tenantId)
        .eq('assigned_user_id', user.id)
        .gte('visit_date', new Date(Date.now() - 1 * 86400000).toISOString().slice(0, 10))
        .order('visit_date', { ascending: true })
        .limit(20);
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id && !!tenantId,
  });

  const stats = useMemo(() => {
    const open = tickets.filter((t: any) => ['open', 'assigned', 'in_progress'].includes(t.status));
    const pending = tickets.filter((t: any) => ['pending', 'on_hold'].includes(t.status));
    const escalated = tickets.filter((t: any) => (t.escalation_level || 0) > 0);
    const slaRisk = tickets.filter((t: any) => {
      const d = t.sla_deadline || t.resolution_deadline || t.due_date;
      if (!d) return false;
      const diff = new Date(d).getTime() - Date.now();
      return diff > 0 && diff < 4 * 36e5;
    });
    const today = tickets.filter((t: any) => t.created_at && isToday(parseISO(t.created_at)));
    return { open, pending, escalated, slaRisk, today };
  }, [tickets]);

  const visitStats = useMemo(() => {
    const todays = visits.filter((v: any) => v.visit_date && isToday(parseISO(v.visit_date)));
    const upcoming = visits.filter((v: any) => v.visit_date && new Date(v.visit_date) > new Date() && !isToday(parseISO(v.visit_date)));
    const checkInNeeded = todays.filter((v: any) => !v.check_in_time && v.status !== 'completed');
    return { todays, upcoming, checkInNeeded };
  }, [visits]);

  const performance = useMemo(() => {
    const closed = tickets.filter((t: any) => ['resolved', 'closed'].includes(t.status));
    const resolutionHours = closed
      .map((t: any) => {
        if (!t.resolved_at || !t.created_at) return null;
        return (new Date(t.resolved_at).getTime() - new Date(t.created_at).getTime()) / 36e5;
      })
      .filter((n): n is number => n !== null);
    const avgResolution = resolutionHours.length
      ? Math.round(resolutionHours.reduce((a, b) => a + b, 0) / resolutionHours.length)
      : 0;
    const slaMet = closed.filter((t: any) => {
      const d = t.sla_deadline || t.resolution_deadline;
      if (!d || !t.resolved_at) return true;
      return new Date(t.resolved_at) <= new Date(d);
    }).length;
    const slaCompliance = closed.length ? Math.round((slaMet / closed.length) * 100) : 100;
    return { closed: closed.length, avgResolution, slaCompliance };
  }, [tickets]);

  const myAssigned = tickets.filter((t: any) => !['resolved', 'closed'].includes(t.status)).slice(0, 12);

  return (
    <MainLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Engineer Workspace</h1>
            <p className="text-xs text-muted-foreground">
              Your tickets, visits and performance at a glance.
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => navigate('/itsm/support/tickets')}>
              <TicketIcon className="h-3.5 w-3.5 mr-1.5" /> All My Tickets
            </Button>
            <Button size="sm" onClick={() => navigate('/itsm/field/my-visits')}>
              <PlayCircle className="h-3.5 w-3.5 mr-1.5" /> Start Visit
            </Button>
          </div>
        </div>

        {/* Ticket KPI strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: 'Open / Active', value: stats.open.length, icon: TicketIcon, tone: 'text-blue-600' },
            { label: 'Pending', value: stats.pending.length, icon: Clock, tone: 'text-amber-600' },
            { label: 'Escalated', value: stats.escalated.length, icon: AlertTriangle, tone: 'text-red-600' },
            { label: 'SLA Risk', value: stats.slaRisk.length, icon: AlertTriangle, tone: 'text-orange-600' },
            { label: "Today's", value: stats.today.length, icon: CalendarDays, tone: 'text-violet-600' },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <Card key={s.label} className="p-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{s.label}</p>
                    <p className="text-2xl font-bold mt-1">{s.value}</p>
                  </div>
                  <Icon className={`h-4 w-4 ${s.tone}`} />
                </div>
              </Card>
            );
          })}
        </div>

        {/* My Assigned Tickets — primary widget */}
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b">
            <div>
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Wrench className="h-4 w-4 text-primary" />
                My Assigned Tickets
              </h2>
              <p className="text-[11px] text-muted-foreground">Tickets assigned to you (primary or co-engineer)</p>
            </div>
            <Link to="/itsm/support/tickets" className="text-xs text-primary hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="text-left p-2.5">Ticket</th>
                  <th className="text-left p-2.5">Client</th>
                  <th className="text-left p-2.5">Priority</th>
                  <th className="text-left p-2.5">Status</th>
                  <th className="text-left p-2.5">SLA</th>
                  <th className="text-left p-2.5">Created</th>
                  <th className="text-right p-2.5">Action</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={7} className="p-6 text-center text-muted-foreground text-xs">Loading…</td></tr>
                ) : myAssigned.length === 0 ? (
                  <tr><td colSpan={7} className="p-8 text-center text-muted-foreground text-xs">No active tickets assigned to you.</td></tr>
                ) : (
                  myAssigned.map((t: any) => {
                    const sla = slaRemaining(t.sla_deadline || t.resolution_deadline || t.due_date);
                    return (
                      <tr key={t.id} className="border-t hover:bg-muted/30">
                        <td className="p-2.5">
                          <Link to={`/itsm/support/tickets/${t.id}`} className="font-medium text-primary hover:underline">
                            {t.ticket_number}
                          </Link>
                          <p className="text-[11px] text-muted-foreground truncate max-w-[260px]">{t.subject}</p>
                        </td>
                        <td className="p-2.5 text-xs">{t.client?.business_name || '—'}</td>
                        <td className="p-2.5">
                          <Badge variant="outline" className={`text-[10px] capitalize ${priorityColor[t.priority] || ''}`}>{t.priority}</Badge>
                        </td>
                        <td className="p-2.5">
                          <Badge className={`text-[10px] capitalize ${statusColor[t.status] || ''}`}>{t.status?.replace('_', ' ')}</Badge>
                        </td>
                        <td className={`p-2.5 text-xs ${sla.tone}`}>{sla.label}</td>
                        <td className="p-2.5 text-[11px] text-muted-foreground">
                          {t.created_at ? formatDistanceToNow(parseISO(t.created_at), { addSuffix: true }) : '—'}
                        </td>
                        <td className="p-2.5 text-right">
                          <Button size="sm" variant="ghost" onClick={() => navigate(`/itsm/support/tickets/${t.id}`)}>
                            Open
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Visits + Performance */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {/* Visits */}
          <Card className="p-4 lg:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" /> Visit Management
              </h2>
              <Link to="/itsm/field/my-visits" className="text-xs text-primary hover:underline">My Visits</Link>
            </div>
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="rounded-md border p-3">
                <p className="text-[11px] uppercase text-muted-foreground">Today</p>
                <p className="text-xl font-bold mt-1">{visitStats.todays.length}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-[11px] uppercase text-muted-foreground">Upcoming</p>
                <p className="text-xl font-bold mt-1">{visitStats.upcoming.length}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-[11px] uppercase text-muted-foreground">Check-in needed</p>
                <p className="text-xl font-bold mt-1 text-amber-600">{visitStats.checkInNeeded.length}</p>
              </div>
            </div>
            <div className="space-y-1.5">
              {visits.slice(0, 5).map((v: any) => (
                <Link
                  key={v.id}
                  to="/itsm/field/my-visits"
                  className="flex items-center justify-between rounded-md border p-2.5 text-xs hover:bg-muted/40"
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate">{v.visit_title || v.location || 'Visit'}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {v.visit_date} {v.scheduled_time ? `· ${v.scheduled_time}` : ''} {v.location ? `· ${v.location}` : ''}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px] capitalize">{v.status?.replace('_', ' ')}</Badge>
                </Link>
              ))}
              {visits.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-4">No visits scheduled.</p>
              )}
            </div>
          </Card>

          {/* Performance */}
          <Card className="p-4">
            <h2 className="text-sm font-semibold flex items-center gap-2 mb-3">
              <TrendingUp className="h-4 w-4 text-primary" /> My Performance
            </h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span className="text-xs">Tickets closed</span>
                </div>
                <span className="text-sm font-semibold">{performance.closed}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-violet-600" />
                  <span className="text-xs">Avg resolution</span>
                </div>
                <span className="text-sm font-semibold">{performance.avgResolution}h</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <span className="text-xs">SLA compliance</span>
                </div>
                <span className="text-sm font-semibold">{performance.slaCompliance}%</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 text-yellow-500" />
                  <span className="text-xs">Customer rating</span>
                </div>
                <span className="text-sm font-semibold text-muted-foreground">—</span>
              </div>
            </div>

            <div className="border-t mt-4 pt-3">
              <p className="text-[11px] uppercase text-muted-foreground mb-2">Quick Actions</p>
              <div className="grid grid-cols-2 gap-2">
                <Button size="sm" variant="outline" className="text-xs" onClick={() => navigate('/itsm/support/tickets')}>Update Ticket</Button>
                <Button size="sm" variant="outline" className="text-xs" onClick={() => navigate('/itsm/field/my-visits')}>Start Visit</Button>
                <Button size="sm" variant="outline" className="text-xs" onClick={() => navigate('/itsm/field/my-visits')}>Check-In</Button>
                <Button size="sm" variant="outline" className="text-xs" onClick={() => navigate('/itsm/field/my-visits')}>Submit MOM</Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
};

export default EngineerDashboard;
