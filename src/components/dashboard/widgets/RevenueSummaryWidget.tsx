import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { IndianRupee } from 'lucide-react';
import { useClosures } from '@/hooks/useClosures';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { formatCurrency } from '@/lib/formatters';
import { isEligibleClosure, getEligibleRevenue } from '@/lib/dealEligibility';

const RevenueSummaryWidget: React.FC = () => {
  const { closures } = useClosures();

  // Re-fetch when payment_status changes anywhere (paid/partial/pending)
  useRealtimeSync({
    table: 'closures',
    queryKeys: [['closures'], ['my-performance'], ['performance']],
    events: ['UPDATE', 'INSERT'],
  });

  const today = new Date().toDateString();
  const todayEligible = closures.filter(
    c => new Date(c.created_at).toDateString() === today && isEligibleClosure(c)
  );
  // Note: partial-payment partial-revenue uses full amount as approximation here
  // (widget is high-level; precise milestones flow through usePerformance)
  const todayRevenue = todayEligible.reduce((s, c) => s + getEligibleRevenue(c), 0);

  return (
    <Card className="h-full border-border/60">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Eligible Revenue Today</p>
            <p className="text-xl font-bold mt-0.5">{formatCurrency(todayRevenue)}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">{todayEligible.length} paid deal{todayEligible.length === 1 ? '' : 's'}</p>
          </div>
          <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
            <IndianRupee className="h-4 w-4 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default RevenueSummaryWidget;
