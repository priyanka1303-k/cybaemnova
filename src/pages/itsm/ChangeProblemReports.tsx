import React from 'react';
import { BarChart3 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';

const COLORS = ['hsl(var(--primary))', '#10b981', '#f59e0b', '#ef4444', '#6366f1', '#8b5cf6'];

const ChangeProblemReports: React.FC = () => {
  const { tenantId } = useTenantFilter();

  const { data: changes = [] } = useQuery({
    queryKey: ['rep-changes', tenantId], enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('change_requests' as any).select('status,risk_level,change_type,created_at');
      if (error) throw error; return data || [];
    },
  });
  const { data: problems = [] } = useQuery({
    queryKey: ['rep-problems', tenantId], enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('problem_records' as any).select('status,priority');
      if (error) throw error; return data || [];
    },
  });
  const { data: releases = [] } = useQuery({
    queryKey: ['rep-releases', tenantId], enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('releases' as any).select('status,release_type');
      if (error) throw error; return data || [];
    },
  });

  const byKey = (rows: any[], k: string) => Object.entries(rows.reduce((m: Record<string, number>, r) => ((m[r[k] || 'unknown'] = (m[r[k] || 'unknown'] || 0) + 1), m), {})).map(([name, value]) => ({ name, value }));

  const crStatus = byKey(changes as any[], 'status');
  const crRisk = byKey(changes as any[], 'risk_level');
  const probStatus = byKey(problems as any[], 'status');
  const relStatus = byKey(releases as any[], 'status');

  return (
    <ItsmPageShell title="Change · Problem · Release Reports" description="Operational analytics across ITIL processes" icon={<BarChart3 className="h-6 w-6 text-primary" />}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <div className="font-semibold mb-2">Change Requests by Status</div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={crStatus}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="hsl(var(--primary))" /></BarChart>
          </ResponsiveContainer>
        </Card>
        <Card className="p-4">
          <div className="font-semibold mb-2">Change Requests by Risk</div>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart><Pie data={crRisk} dataKey="value" nameKey="name" outerRadius={80} label>{crRisk.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart>
          </ResponsiveContainer>
        </Card>
        <Card className="p-4">
          <div className="font-semibold mb-2">Problems by Status</div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={probStatus}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#8b5cf6" /></BarChart>
          </ResponsiveContainer>
        </Card>
        <Card className="p-4">
          <div className="font-semibold mb-2">Releases by Status</div>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart><Pie data={relStatus} dataKey="value" nameKey="name" outerRadius={80} label>{relStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </ItsmPageShell>
  );
};

export default ChangeProblemReports;
