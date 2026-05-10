import React, { useMemo } from 'react';
import { Gauge } from 'lucide-react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { useSupportTickets } from '@/hooks/useSupportTickets';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const SlaPerformance: React.FC = () => {
  const { tickets, isLoading } = useSupportTickets();

  const stats = useMemo(() => {
    const total = tickets.length;
    const breached = tickets.filter(t => t.sla_breached).length;
    const compliance = total ? Math.round(((total - breached) / total) * 100) : 100;

    const resolved = tickets.filter(t => t.resolved_at);
    const mttrHours = resolved.length
      ? resolved.reduce((s, t) => s + ((new Date(t.resolved_at!).getTime() - new Date(t.created_at).getTime()) / 3600000), 0) / resolved.length
      : 0;

    const byPriority = ['critical', 'high', 'medium', 'low'].map(p => {
      const list = tickets.filter(t => t.priority === p);
      const br = list.filter(t => t.sla_breached).length;
      return { name: p, breached: br, met: list.length - br };
    });

    return { total, breached, compliance, mttrHours, byPriority };
  }, [tickets]);

  return (
    <ItsmPageShell title="SLA Performance" description="Response/resolution compliance and MTTR" icon={<Gauge className="h-6 w-6 text-primary" />}>
      {isLoading ? <Card className="p-6 text-muted-foreground">Loading…</Card> : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Card className="p-4"><div className="text-sm text-muted-foreground">Compliance</div><div className="text-2xl font-bold mt-1 text-emerald-600">{stats.compliance}%</div></Card>
            <Card className="p-4"><div className="text-sm text-muted-foreground">Breached</div><div className="text-2xl font-bold mt-1 text-destructive">{stats.breached}</div></Card>
            <Card className="p-4"><div className="text-sm text-muted-foreground">MTTR</div><div className="text-2xl font-bold mt-1">{stats.mttrHours.toFixed(1)}h</div></Card>
            <Card className="p-4"><div className="text-sm text-muted-foreground">Total Tickets</div><div className="text-2xl font-bold mt-1">{stats.total}</div></Card>
          </div>
          <Card className="p-4 mt-4"><h3 className="font-semibold mb-2">SLA by Priority</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={stats.byPriority}><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip />
                <Bar dataKey="met" stackId="a" fill="hsl(var(--primary))" name="Met" />
                <Bar dataKey="breached" stackId="a" fill="#ef4444" name="Breached" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </>
      )}
    </ItsmPageShell>
  );
};

export default SlaPerformance;
