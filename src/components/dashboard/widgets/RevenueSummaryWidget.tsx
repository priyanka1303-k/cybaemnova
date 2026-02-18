import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { IndianRupee } from 'lucide-react';
import { useClosures } from '@/hooks/useClosures';
import { formatCurrency } from '@/lib/formatters';

const RevenueSummaryWidget: React.FC = () => {
  const { closures } = useClosures();
  const today = new Date().toDateString();
  const todayClosures = closures.filter(c => new Date(c.created_at).toDateString() === today);
  const todayRevenue = todayClosures.reduce((sum, c) => sum + (c.amount || 0), 0);

  return (
    <Card className="h-full border-border/60">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Revenue Today</p>
            <p className="text-xl font-bold mt-0.5">{formatCurrency(todayRevenue)}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">{todayClosures.length} deals closed</p>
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
