import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { usePortal } from '@/contexts/SupportPortalContext';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Ticket, CheckCircle2, Clock, Calendar, Package, FileText, AlertTriangle, Plus, Loader2 } from 'lucide-react';
import { format, formatDistanceToNow, differenceInDays } from 'date-fns';

const StatusColor: Record<string, string> = {
  open: 'bg-blue-100 text-blue-700',
  assigned: 'bg-indigo-100 text-indigo-700',
  in_progress: 'bg-amber-100 text-amber-700',
  resolved: 'bg-green-100 text-green-700',
  closed: 'bg-gray-100 text-gray-600',
  on_hold: 'bg-purple-100 text-purple-700',
};

const SupportPortalDashboard: React.FC = () => {
  const { invoke, slug } = usePortal();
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
  const resolved = tickets.filter((t: any) => ['resolved', 'closed'].includes(t.status)).length;
  const breached = tickets.filter((t: any) => t.sla_breached).length;
  const expiringAmc = amc.filter((a: any) => differenceInDays(new Date(a.end_date), new Date()) <= 30).length;

  const stats = [
    { label: 'Open Tickets', value: open, icon: Ticket, color: 'text-blue-600' },
    { label: 'Resolved', value: resolved, icon: CheckCircle2, color: 'text-green-600' },
    { label: 'Pending Visits', value: visits.length, icon: Calendar, color: 'text-amber-600' },
    { label: 'Active Assets', value: assets.length, icon: Package, color: 'text-indigo-600' },
    { label: 'AMC Expiring', value: expiringAmc, icon: AlertTriangle, color: 'text-rose-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
          <p className="text-sm text-muted-foreground">Here's an overview of your support activity.</p>
        </div>
        <Button asChild><Link to={`/support/${slug}/tickets/new`}><Plus className="h-4 w-4 mr-1" />New Ticket</Link></Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {stats.map(s => (
          <Card key={s.label} className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{s.label}</span>
              <s.icon className={`h-4 w-4 ${s.color}`} />
            </div>
            <div className="text-2xl font-bold mt-1">{s.value}</div>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <div className="font-semibold">Recent Tickets</div>
          <Button variant="ghost" size="sm" asChild><Link to={`/support/${slug}/tickets`}>View all</Link></Button>
        </div>
        {tickets.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">No tickets yet. Click "New Ticket" to raise one.</div>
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
                {tickets.slice(0, 10).map((t: any) => (
                  <tr key={t.id} className="border-t hover:bg-slate-50">
                    <td className="px-4 py-2 font-mono text-xs">
                      <Link to={`/support/${slug}/tickets/${t.id}`} className="text-primary underline">{t.ticket_number}</Link>
                    </td>
                    <td className="px-4 py-2">{t.subject}</td>
                    <td className="px-4 py-2 capitalize">{t.priority}</td>
                    <td className="px-4 py-2"><Badge className={StatusColor[t.status]}>{t.status.replace('_', ' ')}</Badge></td>
                    <td className="px-4 py-2">{t.sla_breached ? <Badge variant="destructive">Breached</Badge> : <span className="text-green-600 text-xs">On Track</span>}</td>
                    <td className="px-4 py-2 text-xs text-muted-foreground">{formatDistanceToNow(new Date(t.updated_at), { addSuffix: true })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {visits.length > 0 && (
        <Card className="p-4">
          <div className="font-semibold mb-2 flex items-center gap-2"><Calendar className="h-4 w-4" />Upcoming Visits</div>
          <div className="space-y-2">
            {visits.slice(0, 5).map((v: any) => (
              <div key={v.id} className="flex items-center justify-between text-sm">
                <span>{v.visit_title || 'Service Visit'}</span>
                <Badge variant="outline">{format(new Date(v.visit_date), 'dd MMM yyyy')}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};

export default SupportPortalDashboard;
