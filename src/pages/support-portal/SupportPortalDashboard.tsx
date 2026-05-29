import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { usePortal } from '@/contexts/SupportPortalContext';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Ticket, CheckCircle2, Calendar, Package, FileText, AlertTriangle, Plus, Loader2,
  Flame, ShieldAlert, Users, BookOpen, Phone, ArrowUpRight,
} from 'lucide-react';
import { format, formatDistanceToNow, differenceInDays, differenceInHours } from 'date-fns';

const StatusColor: Record<string, string> = {
  open: 'bg-blue-100 text-blue-700',
  assigned: 'bg-indigo-100 text-indigo-700',
  in_progress: 'bg-amber-100 text-amber-700',
  resolved: 'bg-green-100 text-green-700',
  closed: 'bg-gray-100 text-gray-600',
  on_hold: 'bg-purple-100 text-purple-700',
};

const SupportPortalDashboard: React.FC = () => {
  const { invoke, slug, user } = usePortal();
  const { data, isLoading } = useQuery({
    queryKey: ['portal-dashboard', slug],
    queryFn: () => invoke('dashboard'),
    refetchInterval: 30000,
  });

  if (isLoading) return <div className="flex justify-center p-12"><Loader2 className="h-6 w-6 animate-spin" /></div>;

  const tickets = data?.tickets || [];
  const assets = data?.assets || [];
  const amc = data?.amc || [];
  const visits = data?.visits || [];

  const open = tickets.filter((t: any) => !['resolved', 'closed'].includes(t.status)).length;
  const pending = tickets.filter((t: any) => ['open', 'assigned'].includes(t.status)).length;
  const resolved = tickets.filter((t: any) => ['resolved', 'closed'].includes(t.status)).length;
  const critical = tickets.filter((t: any) => ['critical', 'urgent', 'high'].includes((t.priority || '').toLowerCase()) && !['resolved', 'closed'].includes(t.status)).length;
  const escalated = tickets.filter((t: any) => (t.escalation_level || 0) > 0).length;
  const breached = tickets.filter((t: any) => t.sla_breached).length;
  const activeEngineers = new Set(visits.filter((v: any) => ['scheduled', 'in_progress', 'confirmed'].includes(v.status)).map((v: any) => v.assigned_user_id).filter(Boolean)).size;
  const expiringAmc = amc.filter((a: any) => differenceInDays(new Date(a.end_date), new Date()) <= 30).length;

  const stats = [
    { label: 'Open Tickets', value: open, icon: Ticket, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Pending', value: pending, icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Resolved', value: resolved, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Critical', value: critical, icon: Flame, color: 'text-rose-600', bg: 'bg-rose-50' },
    { label: 'SLA Breached', value: breached, icon: ShieldAlert, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'Escalated', value: escalated, icon: ArrowUpRight, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Scheduled Visits', value: visits.length, icon: Calendar, color: 'text-cyan-600', bg: 'bg-cyan-50' },
    { label: 'Active Engineers', value: activeEngineers, icon: Users, color: 'text-indigo-600', bg: 'bg-indigo-50' },
  ];

  const quickActions = [
    { to: `/support/${slug}/tickets/new`, label: 'Raise Ticket', icon: Plus, primary: true },
    { to: `/support/${slug}/visits`, label: 'View Visits', icon: Calendar },
    { to: `/support/${slug}/tickets/new?type=callback`, label: 'Request Callback', icon: Phone },
    { to: `/support/${slug}/assets`, label: 'View Assets', icon: Package },
    { to: `/support/${slug}/amc`, label: 'Contracts', icon: FileText },
    { to: `/support/${slug}/knowledge`, label: 'Knowledge Base', icon: BookOpen },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back, {user?.full_name?.split(' ')[0] || ''}</h1>
          <p className="text-sm text-muted-foreground">Your complete support command center — live status of tickets, engineers, visits & SLAs.</p>
        </div>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-3">
        {stats.map(s => (
          <Card key={s.label} className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{s.label}</span>
              <div className={`h-7 w-7 rounded-full grid place-items-center ${s.bg}`}><s.icon className={`h-3.5 w-3.5 ${s.color}`} /></div>
            </div>
            <div className="text-2xl font-bold mt-1">{s.value}</div>
          </Card>
        ))}
      </div>

      {/* Quick actions */}
      <Card className="p-4">
        <div className="font-semibold text-sm mb-3">Quick Actions</div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
          {quickActions.map(a => (
            <Button key={a.label} asChild variant={a.primary ? 'default' : 'outline'} size="sm" className="justify-start">
              <Link to={a.to}><a.icon className="h-4 w-4 mr-2" />{a.label}</Link>
            </Button>
          ))}
        </div>
      </Card>

      {/* Recent tickets */}
      <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <div className="font-semibold">Recent Tickets</div>
          <Button variant="ghost" size="sm" asChild><Link to={`/support/${slug}/tickets`}>View all</Link></Button>
        </div>
        {tickets.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">No tickets yet. Click "Raise Ticket" to start.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr className="text-left text-xs uppercase text-muted-foreground">
                  <th className="px-4 py-2">Ticket</th>
                  <th className="px-4 py-2">Subject</th>
                  <th className="px-4 py-2">Priority</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2">SLA</th>
                  <th className="px-4 py-2">Updated</th>
                </tr>
              </thead>
              <tbody>
                {tickets.slice(0, 10).map((t: any) => {
                  const slaLeft = t.sla_deadline ? differenceInHours(new Date(t.sla_deadline), new Date()) : null;
                  const slaTone = t.sla_breached ? 'destructive' : slaLeft !== null && slaLeft < 2 ? 'amber' : 'ok';
                  return (
                    <tr key={t.id} className="border-t hover:bg-slate-50">
                      <td className="px-4 py-2 font-mono text-xs">
                        <Link to={`/support/${slug}/tickets/${t.id}`} className="text-primary underline">{t.ticket_number}</Link>
                      </td>
                      <td className="px-4 py-2">{t.subject}</td>
                      <td className="px-4 py-2 capitalize">{t.priority}</td>
                      <td className="px-4 py-2"><Badge className={StatusColor[t.status]}>{t.status.replace('_', ' ')}</Badge></td>
                      <td className="px-4 py-2">
                        {slaTone === 'destructive' ? <Badge variant="destructive">Breached</Badge>
                          : slaTone === 'amber' ? <span className="text-amber-600 text-xs">⚠ {slaLeft}h left</span>
                          : <span className="text-green-600 text-xs">● On Track</span>}
                      </td>
                      <td className="px-4 py-2 text-xs text-muted-foreground">{formatDistanceToNow(new Date(t.updated_at), { addSuffix: true })}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Upcoming visits */}
      {visits.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b flex items-center justify-between">
            <div className="font-semibold flex items-center gap-2"><Calendar className="h-4 w-4" />Upcoming Visits</div>
            <Button variant="ghost" size="sm" asChild><Link to={`/support/${slug}/visits`}>View all</Link></Button>
          </div>
          <div className="divide-y">
            {visits.slice(0, 5).map((v: any) => (
              <div key={v.id} className="flex items-center justify-between text-sm px-4 py-2">
                <div className="min-w-0">
                  <div className="font-medium truncate">{v.visit_title || 'Service Visit'}</div>
                  <div className="text-xs text-muted-foreground truncate">{v.location || '—'}</div>
                </div>
                <div className="text-right flex flex-col items-end gap-1">
                  <Badge variant="outline">{format(new Date(v.visit_date), 'dd MMM')} {v.scheduled_time?.slice(0,5) || ''}</Badge>
                  <Badge className={StatusColor[v.status] || 'bg-slate-100 text-slate-700'} variant="secondary">{v.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};

export default SupportPortalDashboard;
