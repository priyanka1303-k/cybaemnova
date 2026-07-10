import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { LayoutDashboard, AlertTriangle, Clock, CheckCircle2, MapPin, Server, FileWarning, TrendingUp } from 'lucide-react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import InventoryTrendsWidget from '@/components/itsm/InventoryTrendsWidget';
import CustomerPortalLinkCard from '@/components/itsm/CustomerPortalLinkCard';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { format, formatDistanceToNow } from 'date-fns';

interface Kpi {
  label: string; value: number | string; tone: string; icon: React.ReactNode; href?: string;
}

const KpiCard: React.FC<{ k: Kpi }> = ({ k }) => {
  const inner = (
    <Card className="p-4 rounded-md hover:border-foreground/20 transition cursor-pointer">
      <div className="flex items-center justify-between">
        <div className="text-xs text-muted-foreground uppercase tracking-wide">{k.label}</div>
        <span className="text-muted-foreground">{k.icon}</span>
      </div>
      <div className="text-xl font-semibold mt-1 tabular-nums">{k.value}</div>
    </Card>
  );
  return k.href ? <Link to={k.href}>{inner}</Link> : inner;
};

const SupportDeskDashboard: React.FC = () => {
  const { tenantId } = useTenantFilter();

  const { data, isLoading } = useQuery({
    queryKey: ['itsm-dashboard', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const [tickets, visits, assets, amc] = await Promise.all([
        supabase.from('support_tickets').select('id,status,priority,sla_breached,sla_deadline,subject,ticket_number,created_at,assigned_to,escalation_level').eq('is_archived', false).limit(1000),
        supabase.from('field_service_visits').select('id,status,visit_date,visit_title,priority').limit(1000),
        supabase.from('assets').select('id,health_status,status').is('deleted_at', null).limit(1000),
        supabase.from('amc_contracts').select('id,status,end_date').is('deleted_at', null).limit(1000),
      ]);
      const t = tickets.data ?? [];
      const v = visits.data ?? [];
      const a = assets.data ?? [];
      const c = amc.data ?? [];
      const now = Date.now();
      const in7 = now + 7 * 86400000;

      return {
        tickets: t,
        visits: v,
        openTickets: t.filter(x => !['resolved', 'closed'].includes(x.status as string)).length,
        critical: t.filter(x => x.priority === 'critical' && !['resolved', 'closed'].includes(x.status as string)).length,
        breached: t.filter(x => x.sla_breached).length,
        nearBreach: t.filter(x => !x.sla_breached && x.sla_deadline && new Date(x.sla_deadline as string).getTime() < now + 2 * 3600000 && !['resolved', 'closed'].includes(x.status as string)).length,
        resolvedToday: t.filter(x => x.status === 'resolved' || x.status === 'closed').filter(x => new Date(x.created_at as string).toDateString() === new Date().toDateString()).length,
        unassigned: t.filter(x => !x.assigned_to && !['resolved', 'closed'].includes(x.status as string)).length,
        pendingVisits: v.filter(x => ['scheduled', 'in_progress'].includes(x.status as string)).length,
        assetsTotal: a.length,
        assetsUnhealthy: a.filter(x => x.health_status && x.health_status !== 'healthy').length,
        amcExpiringSoon: c.filter(x => x.end_date && new Date(x.end_date as string).getTime() < in7).length,
        byStatus: t.reduce((acc: Record<string, number>, x) => { acc[x.status as string] = (acc[x.status as string] || 0) + 1; return acc; }, {}),
        byPriority: t.reduce((acc: Record<string, number>, x) => { acc[x.priority as string] = (acc[x.priority as string] || 0) + 1; return acc; }, {}),
        recentBreaches: t.filter(x => x.sla_breached).slice(0, 5),
        upcomingVisits: v.filter(x => x.status === 'scheduled').slice(0, 5),
      };
    },
  });

  const kpis: Kpi[] = [
    { label: 'Open Tickets', value: data?.openTickets ?? '—', tone: 'bg-blue-500/10 text-blue-600', icon: <FileWarning className="h-5 w-5" />, href: '/itsm/support/tickets' },
    { label: 'SLA Breached', value: data?.breached ?? '—', tone: 'bg-red-500/10 text-red-600', icon: <AlertTriangle className="h-5 w-5" />, href: '/itsm/support/tickets' },
    { label: 'Near SLA (2h)', value: data?.nearBreach ?? '—', tone: 'bg-orange-500/10 text-orange-600', icon: <Clock className="h-5 w-5" /> },
    { label: 'Critical', value: data?.critical ?? '—', tone: 'bg-red-500/10 text-red-600', icon: <AlertTriangle className="h-5 w-5" /> },
    { label: 'Unassigned', value: data?.unassigned ?? '—', tone: 'bg-purple-500/10 text-purple-600', icon: <FileWarning className="h-5 w-5" /> },
    { label: 'Resolved Today', value: data?.resolvedToday ?? '—', tone: 'bg-green-500/10 text-green-600', icon: <CheckCircle2 className="h-5 w-5" /> },
    { label: 'Pending Visits', value: data?.pendingVisits ?? '—', tone: 'bg-indigo-500/10 text-indigo-600', icon: <MapPin className="h-5 w-5" />, href: '/visit-management' },
    { label: 'Assets Unhealthy', value: `${data?.assetsUnhealthy ?? 0}/${data?.assetsTotal ?? 0}`, tone: 'bg-amber-500/10 text-amber-600', icon: <Server className="h-5 w-5" />, href: '/itsm/assets/inventory' },
  ];

  const statusColors: Record<string, string> = {
    open: 'bg-blue-500', assigned: 'bg-indigo-500', in_progress: 'bg-purple-500',
    waiting_customer: 'bg-amber-500', on_hold: 'bg-gray-500',
    resolved: 'bg-green-500', closed: 'bg-emerald-600',
  };
  const priorityColors: Record<string, string> = {
    low: 'bg-muted-foreground', medium: 'bg-blue-500', high: 'bg-orange-500', critical: 'bg-red-500',
  };
  const totalForStatus = Object.values(data?.byStatus ?? {}).reduce((a, b) => a + b, 0) || 1;
  const totalForPrio = Object.values(data?.byPriority ?? {}).reduce((a, b) => a + b, 0) || 1;

  return (
    <ItsmPageShell
      title="Support Desk Dashboard"
      description="Live view of tickets, SLAs, visits and asset health"
      icon={<LayoutDashboard className="h-6 w-6 text-primary" />}
    >
      <CustomerPortalLinkCard />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {kpis.map(k => <KpiCard key={k.label} k={k} />)}
      </div>

      <InventoryTrendsWidget />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Tickets by Status</h3>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="space-y-2">
            {Object.entries(data?.byStatus ?? {}).map(([s, n]) => (
              <div key={s}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="capitalize">{s.replace('_', ' ')}</span>
                  <span className="text-muted-foreground">{n}</span>
                </div>
                <div className="h-2 bg-muted rounded overflow-hidden">
                  <div className={`h-full ${statusColors[s] ?? 'bg-primary'}`} style={{ width: `${(n / totalForStatus) * 100}%` }} />
                </div>
              </div>
            ))}
            {!isLoading && Object.keys(data?.byStatus ?? {}).length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No tickets yet.</p>
            )}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Tickets by Priority</h3>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="space-y-2">
            {['critical', 'high', 'medium', 'low'].map(p => {
              const n = data?.byPriority?.[p] ?? 0;
              return (
                <div key={p}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="capitalize">{p}</span>
                    <span className="text-muted-foreground">{n}</span>
                  </div>
                  <div className="h-2 bg-muted rounded overflow-hidden">
                    <div className={`h-full ${priorityColors[p]}`} style={{ width: `${(n / totalForPrio) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Recent SLA Breaches</h3>
            <Button asChild size="sm" variant="ghost"><Link to="/itsm/support/tickets">View all</Link></Button>
          </div>
          <div className="space-y-2">
            {(data?.recentBreaches ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No SLA breaches. 🎉</p>
            ) : data?.recentBreaches.map((t: any) => (
              <Link key={t.id} to={`/itsm/support/tickets/${t.id}`}>
                <div className="flex items-center justify-between p-2 rounded hover:bg-muted/50">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{t.subject}</div>
                    <div className="text-xs text-muted-foreground">{t.ticket_number} · L{t.escalation_level ?? 0}</div>
                  </div>
                  <Badge variant="outline" className="bg-red-500/10 text-red-600 border-red-500/20">Breached</Badge>
                </div>
              </Link>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Upcoming Visits</h3>
            <Button asChild size="sm" variant="ghost"><Link to="/visit-management">View all</Link></Button>
          </div>
          <div className="space-y-2">
            {(data?.upcomingVisits ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No scheduled visits.</p>
            ) : data?.upcomingVisits.map((v: any) => (
              <div key={v.id} className="flex items-center justify-between p-2 rounded hover:bg-muted/50">
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{v.visit_title || 'Field visit'}</div>
                  <div className="text-xs text-muted-foreground">
                    {v.visit_date ? format(new Date(v.visit_date), 'PP') : '—'}
                  </div>
                </div>
                <Badge variant="outline" className="capitalize">{v.priority || 'medium'}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <h3 className="font-semibold mb-2">Quick Insights</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <div className="p-3 rounded bg-muted/40">
            <div className="text-muted-foreground">AMC expiring in 7 days</div>
            <div className="text-lg font-semibold">{data?.amcExpiringSoon ?? 0}</div>
          </div>
          <div className="p-3 rounded bg-muted/40">
            <div className="text-muted-foreground">Total assets tracked</div>
            <div className="text-lg font-semibold">{data?.assetsTotal ?? 0}</div>
          </div>
          <div className="p-3 rounded bg-muted/40">
            <div className="text-muted-foreground">Total tickets (all-time)</div>
            <div className="text-lg font-semibold">{data?.tickets?.length ?? 0}</div>
          </div>
        </div>
      </Card>
    </ItsmPageShell>
  );
};

export default SupportDeskDashboard;
