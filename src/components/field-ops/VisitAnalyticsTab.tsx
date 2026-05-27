import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useFieldService } from '@/hooks/useFieldService';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, CartesianGrid } from 'recharts';
import type { ModuleType } from './ModuleFilterBar';

interface Props { moduleFilter: ModuleType }

const COLORS = ['#6366f1', '#a855f7', '#22c55e', '#f59e0b', '#ef4444', '#0ea5e9', '#ec4899', '#14b8a6'];

export const VisitAnalyticsTab: React.FC<Props> = ({ moduleFilter }) => {
  const { visits } = useFieldService();

  const filtered = useMemo(() => {
    if (moduleFilter === 'all') return visits;
    return visits.filter(v => v.module_type === moduleFilter);
  }, [visits, moduleFilter]);

  const byModule = useMemo(() => {
    const m = new Map<string, number>();
    filtered.forEach(v => m.set(v.module_type || 'general', (m.get(v.module_type || 'general') || 0) + 1));
    return Array.from(m.entries()).map(([name, value]) => ({ name, value }));
  }, [filtered]);

  const byStatus = useMemo(() => {
    const m = new Map<string, number>();
    filtered.forEach(v => m.set(v.status, (m.get(v.status) || 0) + 1));
    return Array.from(m.entries()).map(([name, count]) => ({ name, count }));
  }, [filtered]);

  const byEngineer = useMemo(() => {
    const m = new Map<string, { name: string; total: number; completed: number }>();
    filtered.forEach(v => {
      const name = v.engineer_name || 'Unassigned';
      const e = m.get(name) || { name, total: 0, completed: 0 };
      e.total++;
      if (v.status === 'completed') e.completed++;
      m.set(name, e);
    });
    return Array.from(m.values()).sort((a, b) => b.total - a.total).slice(0, 8);
  }, [filtered]);

  const completionRate = filtered.length
    ? Math.round((filtered.filter(v => v.status === 'completed').length / filtered.length) * 100)
    : 0;
  const approvalRate = filtered.length
    ? Math.round((filtered.filter(v => v.approval_status === 'approved').length / filtered.length) * 100)
    : 0;
  const avgTravel = filtered.length
    ? Math.round(filtered.reduce((s, v) => s + (v.distance_km || 0), 0) / filtered.length)
    : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Completion Rate</div><div className="text-3xl font-bold mt-1 text-emerald-600">{completionRate}%</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Approval Rate</div><div className="text-3xl font-bold mt-1 text-indigo-600">{approvalRate}%</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Avg Travel (km)</div><div className="text-3xl font-bold mt-1 text-purple-600">{avgTravel}</div></CardContent></Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Visits by Module</CardTitle></CardHeader>
          <CardContent className="h-64">
            {byModule.length === 0 ? <p className="text-center text-sm text-muted-foreground py-12">No data</p> :
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byModule} dataKey="value" nameKey="name" outerRadius={80} label>
                  {byModule.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip /><Legend />
              </PieChart>
            </ResponsiveContainer>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Visits by Status</CardTitle></CardHeader>
          <CardContent className="h-64">
            {byStatus.length === 0 ? <p className="text-center text-sm text-muted-foreground py-12">No data</p> :
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byStatus}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip />
                <Bar dataKey="count" fill="#6366f1" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Top Engineers</CardTitle></CardHeader>
        <CardContent className="h-72">
          {byEngineer.length === 0 ? <p className="text-center text-sm text-muted-foreground py-12">No data</p> :
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byEngineer} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis type="number" fontSize={11} />
              <YAxis type="category" dataKey="name" fontSize={11} width={120} />
              <Tooltip />
              <Legend />
              <Bar dataKey="total" name="Total Visits" fill="#a855f7" radius={[0,4,4,0]} />
              <Bar dataKey="completed" name="Completed" fill="#22c55e" radius={[0,4,4,0]} />
            </BarChart>
          </ResponsiveContainer>}
        </CardContent>
      </Card>
    </div>
  );
};

export default VisitAnalyticsTab;
