import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { TrendingUp, RefreshCw, Zap, IndianRupee } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/lib/formatters';
import { useDashboardFilter } from '@/contexts/DashboardFilterContext';

interface RevenueSplit {
  oneTimeRevenue: number;
  recurringRevenue: number;
  totalMrr: number;
  totalArr: number;
  recurringDealCount: number;
  oneTimeDealCount: number;
}

const RevenueBreakdownWidget: React.FC = () => {
  const { fromISO, toISO } = useDashboardFilter();

  const { data, isLoading } = useQuery({
    queryKey: ['revenue-breakdown', fromISO, toISO],
    queryFn: async (): Promise<RevenueSplit> => {
      const { data: deals } = await (supabase as any)
        .from('closures')
        .select('amount, payment_type, total_value, mrr, arr')
        .eq('is_archived', false)
        .gte('created_at', fromISO)
        .lte('created_at', toISO);

      const all = deals || [];
      const oneTime = all.filter((d: any) => !d.payment_type || d.payment_type === 'one_time');
      const recurring = all.filter((d: any) => d.payment_type && d.payment_type !== 'one_time');

      return {
        oneTimeRevenue: oneTime.reduce((s: number, d: any) => s + (Number(d.amount) || 0), 0),
        recurringRevenue: recurring.reduce((s: number, d: any) => s + (Number(d.total_value) || 0), 0),
        totalMrr: recurring.reduce((s: number, d: any) => s + (Number(d.mrr) || 0), 0),
        totalArr: recurring.reduce((s: number, d: any) => s + (Number(d.arr) || 0), 0),
        recurringDealCount: recurring.length,
        oneTimeDealCount: oneTime.length,
      };
    },
    staleTime: 30_000,
  });

  if (isLoading) {
    return (
      <Card className="h-full border-border/60">
        <CardContent className="p-4 space-y-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </CardContent>
      </Card>
    );
  }

  const totalRevenue = (data?.oneTimeRevenue || 0) + (data?.recurringRevenue || 0);
  const recurringPct = totalRevenue > 0 ? Math.round(((data?.recurringRevenue || 0) / totalRevenue) * 100) : 0;

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="pb-2 px-4 pt-3">
        <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
          <IndianRupee className="w-3.5 h-3.5 text-primary" />
          Revenue Breakdown
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-3 space-y-3">
        {/* One-time vs Recurring bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>One-Time</span>
            <span>Recurring ({recurringPct}%)</span>
          </div>
          <div className="h-2 rounded-full bg-muted overflow-hidden flex">
            <div
              className="h-full bg-primary/70 transition-all"
              style={{ width: `${100 - recurringPct}%` }}
            />
            <div
              className="h-full bg-success transition-all"
              style={{ width: `${recurringPct}%` }}
            />
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-border/50 p-2">
            <div className="flex items-center gap-1 mb-0.5">
              <Zap className="w-3 h-3 text-primary" />
              <span className="text-[10px] text-muted-foreground">One-Time</span>
            </div>
            <p className="text-sm font-bold">{formatCurrency(data?.oneTimeRevenue || 0)}</p>
            <p className="text-[10px] text-muted-foreground">{data?.oneTimeDealCount || 0} deals</p>
          </div>
          <div className="rounded-lg border border-success/20 bg-success/[0.03] p-2">
            <div className="flex items-center gap-1 mb-0.5">
              <RefreshCw className="w-3 h-3 text-success" />
              <span className="text-[10px] text-muted-foreground">Recurring</span>
            </div>
            <p className="text-sm font-bold">{formatCurrency(data?.recurringRevenue || 0)}</p>
            <p className="text-[10px] text-muted-foreground">{data?.recurringDealCount || 0} deals</p>
          </div>
        </div>

        {/* MRR / ARR */}
        {(data?.totalMrr || 0) > 0 && (
          <div className="flex gap-3 pt-1 border-t border-border/40">
            <div>
              <p className="text-[10px] text-muted-foreground">MRR</p>
              <p className="text-xs font-bold text-success">{formatCurrency(data?.totalMrr || 0)}</p>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground">ARR</p>
              <p className="text-xs font-bold text-primary">{formatCurrency(data?.totalArr || 0)}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RevenueBreakdownWidget;
