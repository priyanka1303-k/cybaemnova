import React, { useMemo } from 'react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#ef4444', '#14b8a6', '#a855f7', '#f97316', '#06b6d4'];

const CategoryReports: React.FC = () => {
  const { tenantId } = useTenantFilter();

  const { data: rows = [] } = useQuery({
    queryKey: ['category-report', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('support_tickets')
        .select('category_id, status, sla_breached, ticket_categories!support_tickets_category_id_fkey(name, color)')
        .eq('is_archived', false)
        .limit(5000);
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
  });

  const byCategory = useMemo(() => {
    const map = new Map<string, { name: string; total: number; breached: number; resolved: number }>();
    rows.forEach((r: any) => {
      const name = r.ticket_categories?.name || 'Uncategorized';
      const cur = map.get(name) || { name, total: 0, breached: 0, resolved: 0 };
      cur.total++;
      if (r.sla_breached) cur.breached++;
      if (['resolved','closed'].includes(r.status)) cur.resolved++;
      map.set(name, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [rows]);

  const top10 = byCategory.slice(0, 10);

  return (
    <ItsmPageShell
      title="Category Analytics"
      description="Ticket distribution, SLA breach rates and trends by category"
      icon={<BarChart3 className="h-7 w-7 text-purple-600" />}
    >
      <div className="grid grid-cols-12 gap-4">
        <Card className="col-span-12 lg:col-span-7 p-4">
          <h3 className="font-semibold text-sm mb-3">Tickets by Category</h3>
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={top10} margin={{ left: 0, right: 8, top: 8, bottom: 60 }}>
                <XAxis dataKey="name" angle={-30} textAnchor="end" interval={0} height={80} fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip />
                <Bar dataKey="total" fill="#6366f1" name="Total" radius={[4,4,0,0]} />
                <Bar dataKey="breached" fill="#ef4444" name="SLA Breached" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="col-span-12 lg:col-span-5 p-4">
          <h3 className="font-semibold text-sm mb-3">Distribution</h3>
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={top10} dataKey="total" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={(e: any) => e.name}>
                  {top10.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="col-span-12 p-4">
          <h3 className="font-semibold text-sm mb-3">Breakdown</h3>
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs uppercase">
                <tr>
                  <th className="text-left p-2">Category</th>
                  <th className="text-right p-2">Total</th>
                  <th className="text-right p-2">Resolved</th>
                  <th className="text-right p-2">SLA Breached</th>
                  <th className="text-right p-2">Breach %</th>
                </tr>
              </thead>
              <tbody>
                {byCategory.map(r => (
                  <tr key={r.name} className="border-t">
                    <td className="p-2 font-medium">{r.name}</td>
                    <td className="text-right p-2">{r.total}</td>
                    <td className="text-right p-2 text-green-600">{r.resolved}</td>
                    <td className="text-right p-2 text-red-600">{r.breached}</td>
                    <td className="text-right p-2">{r.total ? Math.round((r.breached / r.total) * 100) : 0}%</td>
                  </tr>
                ))}
                {byCategory.length === 0 && (
                  <tr><td colSpan={5} className="text-center p-6 text-muted-foreground">No tickets yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </ItsmPageShell>
  );
};

export default CategoryReports;
