import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { IndianRupee } from 'lucide-react';
import { useClosures } from '@/hooks/useClosures';
import { formatCurrency } from '@/lib/formatters';

const RevenueSummaryWidget: React.FC = () => {
  const { closures } = useClosures();
  const today = new Date().toDateString();
  const todayClosures = closures.filter(c => new Date(c.created_at).toDateString() === today);
  const todayRevenue = todayClosures.reduce((sum, c) => sum + (c.amount || 0), 0);

  return (
    <Card className="h-full bg-gradient-to-br from-primary to-primary/80 text-primary-foreground">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium opacity-90 flex items-center gap-2">
          <IndianRupee className="h-4 w-4" />
          Today's Revenue
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">{formatCurrency(todayRevenue)}</div>
        <p className="text-xs opacity-75 mt-1">{todayClosures.length} deals closed</p>
      </CardContent>
    </Card>
  );
};

export default RevenueSummaryWidget;
