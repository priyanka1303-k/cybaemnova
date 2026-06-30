import React from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import UnifiedLeadFunnel from '@/components/leads/UnifiedLeadFunnel';
import QualificationRulesPanel from '@/components/leads/QualificationRulesPanel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { TrendingUp, Zap, ArrowLeft } from 'lucide-react';

const LeadFunnelPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <MainLayout>
      <div className="p-4 space-y-4 max-w-[1400px] mx-auto">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Prospect Funnel</h1>
            <p className="text-xs text-muted-foreground">Unified view across Marketing &amp; Sales pipelines</p>
          </div>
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
    </MainLayout>
  );
};

export default LeadFunnelPage;
