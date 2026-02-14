import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Target, CheckCircle2 } from 'lucide-react';
import { useMyPerformance } from '@/hooks/usePerformance';
import { DAILY_TARGET } from '@/types/crm';

const ActiveDealsWidget: React.FC = () => {
  const { myPerformance } = useMyPerformance();

  return (
    <Card className={`h-full ${myPerformance?.targetMet ? 'border-success' : 'border-warning'}`}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <Target className="h-4 w-4" />
          Today's Deals
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-2">
          <span className="text-3xl font-bold">{myPerformance?.dealsToday || 0}</span>
          {myPerformance?.targetMet && <CheckCircle2 className="h-6 w-6 text-success" />}
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          {myPerformance?.dealsToday || 0}/{DAILY_TARGET} target
        </p>
      </CardContent>
    </Card>
  );
};

export default ActiveDealsWidget;
