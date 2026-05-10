import React, { useMemo } from 'react';
import { Package } from 'lucide-react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { PieChart, Pie, Cell, Legend, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';

const COLORS = ['hsl(var(--primary))', '#10b981', '#f59e0b', '#ef4444', '#a855f7'];

const AssetReports: React.FC = () => {
  const { tenantId } = useTenantFilter();
  const { data: assets = [], isLoading } = useQuery({
    queryKey: ['assets-report', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('assets').select('id,status,health_status,asset_type').is('deleted_at', null).limit(1000);
      if (error) throw error;
      return data ?? [];
    },
  });

  const byStatus = useMemo(() => {
    const m: Record<string, number> = {};
    assets.forEach((a: any) => { m[a.status ?? 'unknown'] = (m[a.status ?? 'unknown'] ?? 0) + 1; });
    return Object.entries(m).map(([name, value]) => ({ name, value }));
  }, [assets]);

  const byHealth = useMemo(() => {
    const m: Record<string, number> = {};
    assets.forEach((a: any) => { m[a.health_status ?? 'unknown'] = (m[a.health_status ?? 'unknown'] ?? 0) + 1; });
    return Object.entries(m).map(([name, value]) => ({ name, value }));
  }, [assets]);

  return (
    <ItsmPageShell title="Asset Reports" description="Utilization, health and status" icon={<Package className="h-6 w-6 text-primary" />}>
      {isLoading ? <Card className="p-6 text-muted-foreground">Loading…</Card> : (
        <div className="grid md:grid-cols-2 gap-4">
          <Card className="p-4"><h3 className="font-semibold mb-2">By Status</h3>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart><Pie data={byStatus} dataKey="value" nameKey="name" outerRadius={80} label>
                {byStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie><Legend /></PieChart>
            </ResponsiveContainer>
          </Card>
          <Card className="p-4"><h3 className="font-semibold mb-2">By Health</h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={byHealth}><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="value" fill="hsl(var(--primary))" /></BarChart>
            </ResponsiveContainer>
          </Card>
        </div>
      )}
    </ItsmPageShell>
  );
};

export default AssetReports;
