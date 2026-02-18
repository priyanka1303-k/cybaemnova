import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { History } from 'lucide-react';

const RecentActivityWidget: React.FC = () => {
  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2 px-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <History className="h-3.5 w-3.5" />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        <p className="text-xs text-muted-foreground">No recent activity.</p>
      </CardContent>
    </Card>
  );
};

export default RecentActivityWidget;
