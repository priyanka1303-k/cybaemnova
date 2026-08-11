import React, { useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { Warehouse, TrendingDown, DollarSign, Loader2, AlertTriangle, ArrowRight, Boxes, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format, subDays, startOfDay } from 'date-fns';
import InventoryLowStockDrilldownDialog from './InventoryLowStockDrilldownDialog';

export const LOW_STOCK_THRESHOLD = 5;
const DAYS = 30;

type ActivityRow = {
  action: string;
  quantity_before: number | null;
  quantity_after: number | null;
  delta: number | null;
  created_at: string;
  metadata: any;
};

const money = (n: number) => new Intl.NumberFormat(undefined, { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0);

const InventoryTrendsWidget: React.FC = () => {
  const { tenant } = useTenant();
  const [drilldownOpen, setDrilldownOpen] = useState(false);

  const snapshot = useQuery({
    queryKey: ['inv-widget-snapshot', tenant?.id],
    enabled: !!tenant?.id,
    queryFn: async () => {
      const [totalRes, inStockRes, lowRes, valueRes] = await Promise.all([
        supabase.from('procurement_inventory').select('id', { count: 'exact', head: false }),
        supabase.from('procurement_inventory').select('id', { count: 'exact', head: false }).eq('status', 'in_stock'),
        supabase.from('procurement_inventory').select('id', { count: 'exact', head: false }).lte('quantity', LOW_STOCK_THRESHOLD).eq('status', 'in_stock'),
        supabase.from('procurement_inventory').select('total_value'),
      ]);
      const totalValue = (valueRes.data || []).reduce((s: number, r: any) => s + Number(r.total_value || 0), 0);
      return {
        total: totalRes.count || 0,
        inStock: inStockRes.count || 0,
        low: lowRes.count || 0,
        totalValue,
      };
    },
  });

  const activity = useQuery({
    queryKey: ['inv-widget-activity', tenant?.id],
    enabled: !!tenant?.id,
    queryFn: async () => {
      const since = subDays(new Date(), DAYS).toISOString();
      const { data, error } = await supabase
        .from('procurement_inventory_activity')
        .select('action, quantity_before, quantity_after, delta, created_at, metadata')
        .gte('created_at', since)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data || []) as ActivityRow[];
    },
  });

  // Build daily buckets: net value movement and low-stock breach count (transitions into low state)
  const series = useMemo(() => {
    const rows = activity.data || [];
    const buckets = new Map<string, { day: string; valueDelta: number; lowBreaches: number; stockIn: number; stockOut: number }>();
    for (let i = DAYS - 1; i >= 0; i--) {
      const d = format(startOfDay(subDays(new Date(), i)), 'yyyy-MM-dd');
      buckets.set(d, { day: d, valueDelta: 0, lowBreaches: 0, stockIn: 0, stockOut: 0 });
    }
    for (const r of rows) {
      const d = format(startOfDay(new Date(r.created_at)), 'yyyy-MM-dd');
      const b = buckets.get(d);
      if (!b) continue;
      const delta = Number(r.delta || 0);
      if (delta > 0) b.stockIn += delta;
      if (delta < 0) b.stockOut += Math.abs(delta);
      const before = Number(r.quantity_before ?? 0);
      const after = Number(r.quantity_after ?? 0);
      if (before > LOW_STOCK_THRESHOLD && after <= LOW_STOCK_THRESHOLD) b.lowBreaches += 1;
    }
    return Array.from(buckets.values());
  }, [activity.data]);

  const maxBar = Math.max(1, ...series.map(s => s.stockIn + s.stockOut));
  const totalLowBreaches = series.reduce((s, x) => s + x.lowBreaches, 0);
  const totalIn = series.reduce((s, x) => s + x.stockIn, 0);
  const totalOut = series.reduce((s, x) => s + x.stockOut, 0);

  const isLoading = snapshot.isLoading || activity.isLoading;
  const isError = snapshot.isError || activity.isError;
  const stats = snapshot.data || { total: 0, inStock: 0, low: 0, totalValue: 0 };

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between mb-3 gap-3">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <Warehouse className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">Inventory Trends</h3>
            <p className="text-[11px] text-muted-foreground">Value & low-stock over last {DAYS} days</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => setDrilldownOpen(true)} className="gap-1 text-xs" title="Drill down into low-stock items">
            <Search className="h-3 w-3" /> Drilldown
          </Button>
          <Button asChild size="sm" variant="ghost" className="gap-1 text-xs">
            <Link to="/itsm/assets/inventory">View <ArrowRight className="h-3 w-3" /></Link>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-8 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin mr-2" />
          <span className="text-xs">Loading…</span>
        </div>
      ) : isError ? (
        <div className="flex items-center justify-center py-8 text-muted-foreground gap-2">
          <AlertTriangle className="h-4 w-4 text-destructive" /> <span className="text-xs">Failed to load inventory data.</span>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 mb-4">
            <MiniStat icon={<DollarSign className="h-3.5 w-3.5 text-primary" />} label="Total Value" value={money(stats.totalValue)} />
            <MiniStat icon={<Boxes className="h-3.5 w-3.5 text-blue-500" />} label="Items" value={stats.total} />
            <button type="button" onClick={() => setDrilldownOpen(true)} className="text-left rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" aria-label="Open low-stock drilldown">
              <MiniStat
                icon={<TrendingDown className="h-3.5 w-3.5 text-amber-500" />}
                label={`Low Stock`}
                value={stats.low}
                tone={stats.low > 0 ? 'warn' : undefined}
              />
            </button>
          </div>

          {/* Stacked bar sparkline: stock in (emerald) / stock out (amber) per day */}
          <div className="mb-3">
            <div className="flex items-end gap-[2px] h-16">
              {series.map(s => {
                const inH = (s.stockIn / maxBar) * 100;
                const outH = (s.stockOut / maxBar) * 100;
                return (
                  <div key={s.day} className="flex-1 flex flex-col justify-end" title={`${s.day} · +${s.stockIn} / -${s.stockOut}${s.lowBreaches ? ` · ${s.lowBreaches} low-stock alert` : ''}`}>
                    {s.lowBreaches > 0 && <div className="h-1 w-full bg-red-500 rounded-sm mb-[1px]" />}
                    <div className="w-full bg-emerald-500/70 rounded-sm" style={{ height: `${inH}%` }} />
                    <div className="w-full bg-amber-500/70 rounded-sm mt-[1px]" style={{ height: `${outH}%` }} />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
              <span>{series[0]?.day}</span>
              <span>Today</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-[11px]">
            <Badge variant="outline" className="gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Stock In {totalIn}</Badge>
            <Badge variant="outline" className="gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" /> Stock Out {totalOut}</Badge>
            <Badge variant="outline" className="gap-1"><span className="h-2 w-2 rounded-full bg-red-500" /> Low-stock alerts {totalLowBreaches}</Badge>
          </div>
        </>
      )}
      <InventoryLowStockDrilldownDialog open={drilldownOpen} onClose={() => setDrilldownOpen(false)} />
    </Card>
  );
};

const MiniStat: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode; tone?: 'warn' }> = ({ icon, label, value, tone }) => (
  <div className={`rounded-lg border p-2 ${tone === 'warn' ? 'border-amber-300 bg-amber-50/50 dark:bg-amber-900/10' : 'bg-muted/30'}`}>
    <div className="flex items-center gap-1 text-[10px] text-muted-foreground uppercase tracking-wide">{icon}{label}</div>
    <div className="text-sm font-semibold mt-0.5 truncate">{value}</div>
  </div>
);

export default InventoryTrendsWidget;
