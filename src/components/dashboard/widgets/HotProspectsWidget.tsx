import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp } from 'lucide-react';
import { useLeads } from '@/hooks/useLeads';

const HotProspectsWidget: React.FC = () => {
  const { leads } = useLeads();
  const hotLeads = leads.filter(l => l.lead_score && l.lead_score >= 80);

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <TrendingUp className="h-4 w-4" />
          Hot Prospects
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">{hotLeads.length}</div>
        <p className="text-xs text-muted-foreground mt-1">{leads.length} total leads</p>
      </CardContent>
    </Card>
  );
};

export default HotProspectsWidget;
