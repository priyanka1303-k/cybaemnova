import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GitBranch } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const ConversionFunnelWidget: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['conversion-funnel-widget'],
    queryFn: async () => {
      const [prospectsRes, leadsRes, dealsRes] = await Promise.all([
        supabase.from('prospects').select('id', { count: 'exact', head: false }),
        supabase.from('leads').select('id', { count: 'exact', head: false }),
        supabase.from('closures').select('id', { count: 'exact', head: false }),
      ]);
      return {
        prospects: prospectsRes.count || 0,
        leads: leadsRes.count || 0,
        deals: dealsRes.count || 0,
      };
    },
  });

  if (isLoading) {
    return (
      <Card className="h-full border-border/60">
        <CardHeader className="py-2 px-3 pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <GitBranch className="h-3.5 w-3.5" />Conversion Funnel
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3 space-y-2">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-8 w-full" />)}
        </CardContent>
      </Card>
    );
  }

  const stages = [
    { label: 'Prospects', value: data?.prospects || 0, color: 'bg-primary' },
    { label: 'Leads', value: data?.leads || 0, color: 'bg-warning' },
    { label: 'Deals', value: data?.deals || 0, color: 'bg-success' },
  ];

  const maxVal = Math.max(...stages.map(s => s.value), 1);
  const p2l = data?.prospects ? Math.round(((data?.leads || 0) / data.prospects) * 100) : 0;
  const l2d = data?.leads ? Math.round(((data?.deals || 0) / data.leads) * 100) : 0;

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2 px-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <GitBranch className="h-3.5 w-3.5" />
          Prospect → Lead → Deal Funnel
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        <div className="space-y-2">
          {stages.map((stage) => {
            const widthPct = Math.max((stage.value / maxVal) * 100, 6);
            return (
              <div key={stage.label} className="flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground w-16 text-right shrink-0">{stage.label}</span>
                <div className="flex-1 h-7 rounded bg-muted/20 relative overflow-hidden">
                  <div className={cn('h-full rounded transition-all', stage.color)} style={{ width: `${widthPct}%` }} />
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-foreground">{stage.value}</span>
                </div>
              </div>
            );
          })}
          <div className="flex items-center justify-around pt-2 border-t border-border/50 text-xs text-muted-foreground">
            <span>P→L: <span className="font-bold text-foreground">{p2l}%</span></span>
            <span>L→D: <span className="font-bold text-foreground">{l2d}%</span></span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ConversionFunnelWidget;
