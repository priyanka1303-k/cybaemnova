import React from 'react';
import UnifiedLeadFunnel from '@/components/leads/UnifiedLeadFunnel';
import QualificationRulesPanel from '@/components/leads/QualificationRulesPanel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TrendingUp, Zap } from 'lucide-react';

const LeadFunnelPage: React.FC = () => {
  return (
    <div className="p-4 space-y-4 max-w-[1400px] mx-auto">
      <div>
        <h1 className="text-lg font-bold text-foreground">Lead Funnel</h1>
        <p className="text-xs text-muted-foreground">Unified view across Marketing &amp; Sales pipelines</p>
      </div>

      <Tabs defaultValue="funnel" className="space-y-3">
        <TabsList>
          <TabsTrigger value="funnel" className="text-xs">
            <TrendingUp className="h-3 w-3 mr-1" />Funnel View
          </TabsTrigger>
          <TabsTrigger value="rules" className="text-xs">
            <Zap className="h-3 w-3 mr-1" />Qualification Rules
          </TabsTrigger>
        </TabsList>
        <TabsContent value="funnel">
          <UnifiedLeadFunnel />
        </TabsContent>
        <TabsContent value="rules">
          <QualificationRulesPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default LeadFunnelPage;
