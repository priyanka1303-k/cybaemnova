import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity } from 'lucide-react';

const UtilizationWidget: React.FC = () => {
  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <Activity className="h-4 w-4" />
          Utilization
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">—</div>
        <p className="text-xs text-muted-foreground mt-1">No data yet</p>
      </CardContent>
    </Card>
  );
};

export default UtilizationWidget;
