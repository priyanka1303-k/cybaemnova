import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PieChart } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const COLORS = [
  'bg-primary', 'bg-warning', 'bg-success', 'bg-destructive',
  'bg-blue-500', 'bg-purple-500', 'bg-pink-500', 'bg-orange-500',
];

const ServiceDistributionWidget: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['service-distribution-widget'],
    queryFn: async () => {
      const { data: prospects } = await supabase
        .from('ai_prospects')
        .select('ai_recommended_services, tech_keywords, business_keywords');
      
      const serviceCounts: Record<string, number> = {};
      (prospects || []).forEach((p: any) => {
        const services = p.ai_recommended_services || p.tech_keywords || p.business_keywords;
        if (Array.isArray(services)) {
          services.forEach((s: string) => {
            if (typeof s === 'string' && s.trim()) {
              serviceCounts[s.trim()] = (serviceCounts[s.trim()] || 0) + 1;
            }
          });
        }
      });

      return Object.entries(serviceCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([service, count]) => ({ service, count }));
    },
  });

  if (isLoading) {
    return (
      <Card className="h-full border-border/60">
        <CardHeader className="py-2 px-3 pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <PieChart className="h-3.5 w-3.5" />Service Distribution
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3 space-y-2">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-5 w-full" />)}
        </CardContent>
      </Card>
    );
  }

  const total = (data || []).reduce((sum, d) => sum + d.count, 0);

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2 px-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <PieChart className="h-3.5 w-3.5" />
          Service-wise Opportunities
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        {!data || data.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <PieChart className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">No service data yet</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {data.map((item, idx) => {
              const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
              return (
                <div key={item.service} className="flex items-center gap-2">
                  <span className="text-[10px] text-muted-foreground w-28 text-right truncate shrink-0">{item.service}</span>
                  <div className="flex-1 h-4 rounded bg-muted/20 relative overflow-hidden">
                    <div className={cn('h-full rounded', COLORS[idx % COLORS.length])} style={{ width: `${Math.max(pct, 5)}%`, opacity: 0.8 }} />
                  </div>
                  <span className="text-[10px] font-medium text-foreground w-10 text-right">{item.count}</span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ServiceDistributionWidget;
