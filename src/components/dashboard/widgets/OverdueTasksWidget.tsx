import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';

const OverdueTasksWidget: React.FC = () => {
  return (
    <Card className="h-full border-border/60">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Overdue Tasks</p>
            <p className="text-xl font-bold mt-0.5 text-success">0</p>
            <p className="text-[10px] text-muted-foreground">All on track</p>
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
