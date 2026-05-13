import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calculator, Library, Gauge, History } from 'lucide-react';
import CostSheetsTab from '@/components/pricing-engine/CostSheetsTab';
import PricingLibraryTab from '@/components/pricing-engine/PricingLibraryTab';
import MarginRulesTab from '@/components/pricing-engine/MarginRulesTab';

const CostingPricingEngine: React.FC = () => {
  return (
    <MainLayout>
    <div className="container mx-auto py-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Costing & Pricing Engine</h1>
        <p className="text-sm text-muted-foreground">Cost sheets, pricing library, margin rules, and AI/historical recommendations.</p>
      </div>
      <Tabs defaultValue="sheets" className="space-y-4">
        <TabsList>
          <TabsTrigger value="sheets" className="gap-2"><Calculator className="h-4 w-4" /> Cost Sheets</TabsTrigger>
          <TabsTrigger value="library" className="gap-2"><Library className="h-4 w-4" /> Pricing Library</TabsTrigger>
          <TabsTrigger value="rules" className="gap-2"><Gauge className="h-4 w-4" /> Margin Rules</TabsTrigger>
          <TabsTrigger value="history" className="gap-2" disabled><History className="h-4 w-4" /> Recommendations</TabsTrigger>
        </TabsList>
        <TabsContent value="sheets"><CostSheetsTab /></TabsContent>
        <TabsContent value="library"><PricingLibraryTab /></TabsContent>
        <TabsContent value="rules"><MarginRulesTab /></TabsContent>
      </Tabs>
    </div>
    </MainLayout>
  );
};

export default CostingPricingEngine;
