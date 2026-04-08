import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GitBranch } from 'lucide-react';
import { useProspectDashboard } from '@/hooks/useProspectDashboard';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const ProspectFunnelWidget: React.FC = () => {
  const { data, isLoading } = useProspectDashboard();

  if (isLoading) {
    return (
      <Card className="h-full border-border/60">
        <CardHeader className="py-2 px-3 pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <GitBranch className="h-3.5 w-3.5" />
            Conversion Funnel
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3 space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-6 w-full" />)}
        </CardContent>
      </Card>
    );
  }

  const total = data?.totalCreated || 0;

  const stages = [
    { label: 'Created', value: data?.totalCreated || 0, color: 'bg-muted-foreground' },
    { label: 'Contacted', value: data?.contacted || 0, color: 'bg-primary' },
    { label: 'Interested', value: data?.interested || 0, color: 'bg-warning' },
    { label: 'Meeting Set', value: data?.meetingScheduled || 0, color: 'bg-success' },
    { label: 'Proposal Sent', value: data?.proposalSent || 0, color: 'bg-success' },
    { label: 'Converted', value: data?.converted || 0, color: 'bg-success' },
  ];

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2 px-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <GitBranch className="h-3.5 w-3.5" />
          Prospect → Lead Funnel
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        {total === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <GitBranch className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">No prospects yet</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {stages.map((stage, idx) => {
              const widthPct = total > 0 ? Math.max((stage.value / total) * 100, 4) : 0;
              return (
                <div key={stage.label} className="flex items-center gap-2">
                  <span className="text-[10px] text-muted-foreground w-20 text-right shrink-0">{stage.label}</span>
                  <div className="flex-1 h-5 rounded bg-muted/20 relative overflow-hidden">
                    <div
                      className={cn('h-full rounded transition-all', stage.color)}
                      style={{ width: `${widthPct}%`, opacity: 1 - idx * 0.1 }}
                    />
                    <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-foreground">
                      {stage.value}
                    </span>
                  </div>
                </div>
              );
            })}
            <div className="flex items-center justify-center pt-1 border-t border-border/50">
              <span className="text-xs font-medium text-muted-foreground">
                Conversion Rate: <span className="text-foreground font-bold">{data?.conversionRate || 0}%</span>
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ProspectFunnelWidget;
