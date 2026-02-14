import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const OverdueTasksWidget: React.FC = () => {
  // Placeholder – overdue tasks count
  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" />
          Overdue Tasks
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold text-destructive">0</div>
        <p className="text-xs text-muted-foreground mt-1">All tasks on track</p>
      </CardContent>
    </Card>
  );
};

export default OverdueTasksWidget;
