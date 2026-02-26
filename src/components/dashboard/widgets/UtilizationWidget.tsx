import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Activity } from 'lucide-react';
import { useTimeEntries } from '@/hooks/useTimeEntries';
import { useAuth } from '@/contexts/AuthContext';

const UtilizationWidget: React.FC = () => {
  const { user } = useAuth();
  const { stats } = useTimeEntries({ userId: user?.id });

  return (
    <Card className="h-full border-border/60">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Utilization</p>
            <p className="text-xl font-bold mt-0.5">{stats.utilizationPercent}%</p>
            <p className="text-[10px] text-muted-foreground">{stats.billableHours}h / {stats.totalHours}h</p>
          </div>
          <div className="w-8 h-8 rounded-md bg-accent flex items-center justify-center shrink-0">
            <Activity className="h-4 w-4 text-muted-foreground" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default UtilizationWidget;
