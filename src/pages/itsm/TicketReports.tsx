import React, { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { useSupportTickets } from '@/hooks/useSupportTickets';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const COLORS = ['hsl(var(--primary))', '#a855f7', '#f59e0b', '#10b981', '#ef4444', '#3b82f6'];

const TicketReports: React.FC = () => {
  const { tickets, isLoading } = useSupportTickets();

  const byStatus = useMemo(() => {
    const m: Record<string, number> = {};
    tickets.forEach(t => { m[t.status] = (m[t.status] ?? 0) + 1; });
    return Object.entries(m).map(([name, value]) => ({ name, value }));
  }, [tickets]);

  const byPriority = useMemo(() => {
    const m: Record<string, number> = {};
    tickets.forEach(t => { m[t.priority] = (m[t.priority] ?? 0) + 1; });
    return ['critical', 'high', 'medium', 'low'].map(p => ({ name: p, value: m[p] ?? 0 }));
  }, [tickets]);

  const aging = useMemo(() => {
    const buckets = { '<1d': 0, '1-3d': 0, '3-7d': 0, '>7d': 0 };
    const now = Date.now();
    tickets.filter(t => !['resolved', 'closed'].includes(t.status)).forEach(t => {
      const days = (now - new Date(t.created_at).getTime()) / 86400000;
      if (days < 1) buckets['<1d']++;
      else if (days < 3) buckets['1-3d']++;
      else if (days < 7) buckets['3-7d']++;
      else buckets['>7d']++;
    });
    return Object.entries(buckets).map(([name, value]) => ({ name, value }));
  }, [tickets]);

  return (
    <ItsmPageShell title="Ticket Reports" description="Volume, status distribution and aging" icon={<BarChart3 className="h-6 w-6 text-primary" />}>
      {isLoading ? <Card className="p-6 text-muted-foreground">Loading…</Card> : (
        <div className="grid md:grid-cols-2 gap-4">
          <Card className="p-4"><h3 className="font-semibold mb-2">Status Distribution</h3>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart><Pie data={byStatus} dataKey="value" nameKey="name" outerRadius={80} label>
                {byStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie><Legend /></PieChart>
            </ResponsiveContainer>
          </Card>
          <Card className="p-4"><h3 className="font-semibold mb-2">By Priority</h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={byPriority}><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="value" fill="hsl(var(--primary))" /></BarChart>
            </ResponsiveContainer>
          </Card>
          <Card className="p-4 md:col-span-2"><h3 className="font-semibold mb-2">Open Ticket Aging</h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={aging}><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="value" fill="#a855f7" /></BarChart>
            </ResponsiveContainer>
          </Card>
        </div>
      )}
    </ItsmPageShell>
  );
};

export default TicketReports;
