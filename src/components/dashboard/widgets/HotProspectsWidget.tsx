import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp } from 'lucide-react';
import { useLeads } from '@/hooks/useLeads';

const HotProspectsWidget: React.FC = () => {
  const { leads } = useLeads();
  const hotLeads = leads.filter(l => l.lead_score && l.lead_score >= 80);

  return (
    <Card className="h-full border-border/60">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Hot Prospects</p>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-bold">{hotLeads.length}</span>
              <span className="text-[10px] text-muted-foreground">of {leads.length}</span>
            </div>
          </div>
          <div className="w-8 h-8 rounded-md bg-success/10 flex items-center justify-center shrink-0">
            <TrendingUp className="h-4 w-4 text-success" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default HotProspectsWidget;
