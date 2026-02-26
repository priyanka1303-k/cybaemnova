import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Clock } from 'lucide-react';
import { useTimeEntries } from '@/hooks/useTimeEntries';
import { useAuth } from '@/contexts/AuthContext';

const TimeLoggedWidget: React.FC = () => {
  const { user } = useAuth();
  const today = new Date().toISOString().split('T')[0];
  const { stats } = useTimeEntries({ userId: user?.id, dateFrom: today, dateTo: today });

  return (
    <Card className="h-full border-border/60">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Time Logged</p>
            <p className="text-xl font-bold mt-0.5">{stats.totalHours}h</p>
            <p className="text-[10px] text-muted-foreground">Today ({stats.billableHours}h billable)</p>
          </div>
          <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
            <Clock className="h-4 w-4 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default TimeLoggedWidget;
