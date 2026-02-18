import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Target, CheckCircle2 } from 'lucide-react';
import { useMyPerformance } from '@/hooks/usePerformance';
import { DAILY_TARGET } from '@/types/crm';

const ActiveDealsWidget: React.FC = () => {
  const { myPerformance } = useMyPerformance();

  return (
    <Card className="h-full border-border/60">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Today's Deals</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xl font-bold">{myPerformance?.dealsToday || 0}</span>
              <span className="text-xs text-muted-foreground">/ {DAILY_TARGET}</span>
              {myPerformance?.targetMet && <CheckCircle2 className="h-3.5 w-3.5 text-success" />}
            </div>
          </div>
          <div className="w-8 h-8 rounded-md bg-warning/10 flex items-center justify-center shrink-0">
            <Target className="h-4 w-4 text-warning" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ActiveDealsWidget;
