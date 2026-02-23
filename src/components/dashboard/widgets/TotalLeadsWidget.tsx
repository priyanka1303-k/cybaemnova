import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Users } from 'lucide-react';
import { useLeads } from '@/hooks/useLeads';

const TotalLeadsWidget: React.FC = () => {
  const { leads } = useLeads();

  return (
    <Card className="h-full border-border/60">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Total Leads</p>
            <p className="text-xl font-bold mt-0.5">{leads.length}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {leads.filter(l => l.call_status === 'new').length} new
            </p>
          </div>
          <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
            <Users className="h-4 w-4 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default TotalLeadsWidget;
