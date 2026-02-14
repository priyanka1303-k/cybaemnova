import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock } from 'lucide-react';

const TimeLoggedWidget: React.FC = () => {
  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <Clock className="h-4 w-4" />
          Time Logged
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">0h</div>
        <p className="text-xs text-muted-foreground mt-1">Today</p>
      </CardContent>
    </Card>
  );
};

export default TimeLoggedWidget;
