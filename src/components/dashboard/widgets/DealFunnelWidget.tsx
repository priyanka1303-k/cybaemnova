import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Filter } from 'lucide-react';
import { useClosures } from '@/hooks/useClosures';
import { useLeads } from '@/hooks/useLeads';
import { cn } from '@/lib/utils';

const DealFunnelWidget: React.FC = () => {
  const { leads } = useLeads();
  const { closures } = useClosures();

  const activeLeads = leads.filter(l => l.call_status !== 'non_relevant' && !l.is_scoring_excluded);
  const totalLeads = activeLeads.length;
  const qualified = activeLeads.filter(l => ['qualified', 'proposal_sent', 'negotiation', 'won'].includes(l.call_status)).length;
  const proposals = activeLeads.filter(l => ['proposal_sent', 'negotiation', 'won'].includes(l.call_status)).length;
  const won = closures.length;

  const stages = [
    { label: 'Leads', count: totalLeads, color: 'bg-primary' },
    { label: 'Qualified', count: qualified, color: 'bg-warning' },
    { label: 'Proposals', count: proposals, color: 'bg-accent-foreground' },
    { label: 'Won', count: won, color: 'bg-success' },
  ];

  const maxCount = Math.max(...stages.map(s => s.count), 1);

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2 px-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <Filter className="h-3.5 w-3.5" />
          Deal Funnel
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        {totalLeads === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <Filter className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">No deals yet</p>
            <p className="text-[10px] text-muted-foreground/70">Start by adding a lead</p>
          </div>
        ) : (
          <div className="space-y-2.5 pt-1">
            {stages.map((stage) => {
              const widthPercent = Math.max((stage.count / maxCount) * 100, 8);
              return (
                <div key={stage.label}>
                  <div className="flex justify-between items-center mb-0.5">
                    <span className="text-[10px] font-medium text-muted-foreground">{stage.label}</span>
                    <span className="text-xs font-bold">{stage.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className={cn('h-full rounded-full transition-all', stage.color)}
                      style={{ width: `${widthPercent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default DealFunnelWidget;
