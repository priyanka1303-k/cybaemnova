import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { IndianRupee } from 'lucide-react';
import { useClosures } from '@/hooks/useClosures';
import { formatCurrency } from '@/lib/formatters';
import { startOfMonth } from 'date-fns';

const MyRevenueWidget: React.FC = () => {
  const { closures } = useClosures();
  const monthStart = startOfMonth(new Date());
  const mtdClosures = closures.filter(c => new Date(c.created_at) >= monthStart);
  const mtdRevenue = mtdClosures.reduce((sum, c) => sum + (c.amount || 0), 0);
  const totalRevenue = closures.reduce((sum, c) => sum + (c.amount || 0), 0);

  return (
    <Card className="h-full border-border/60">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">My Revenue (MTD)</p>
            <p className="text-xl font-bold mt-0.5">{formatCurrency(mtdRevenue)}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">YTD: {formatCurrency(totalRevenue)}</p>
          </div>
          <div className="w-8 h-8 rounded-md bg-success/10 flex items-center justify-center shrink-0">
            <IndianRupee className="h-4 w-4 text-success" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default MyRevenueWidget;
