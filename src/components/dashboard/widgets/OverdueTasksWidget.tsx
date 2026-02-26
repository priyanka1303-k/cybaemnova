import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';
import { useTasks } from '@/hooks/useTasks';

const OverdueTasksWidget: React.FC = () => {
  const { taskStats } = useTasks({ status: ['overdue'] });

  return (
    <Card className="h-full border-border/60">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Overdue Tasks</p>
            <p className={`text-xl font-bold mt-0.5 ${taskStats.total > 0 ? 'text-destructive' : 'text-success'}`}>{taskStats.total}</p>
            <p className="text-[10px] text-muted-foreground">{taskStats.total > 0 ? 'Needs attention' : 'All on track'}</p>
          </div>
          <div className="w-8 h-8 rounded-md bg-destructive/10 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default OverdueTasksWidget;
