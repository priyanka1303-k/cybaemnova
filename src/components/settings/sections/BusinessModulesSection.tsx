import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TrendingUp, Award, Briefcase, FileText } from 'lucide-react';
import { ServicesSettingsTab } from '@/components/settings/ServicesSettingsTab';
import { IndustriesSettingsTab } from '@/components/settings/IndustriesSettingsTab';
import { IncentivesSettingsTab } from '@/components/settings/IncentivesSettingsTab';
import QuotationSettingsTab from '@/components/settings/QuotationSettingsTab';

const BusinessModulesSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">Business Modules</h2>
      <p className="text-sm text-muted-foreground">Configure Sales, HR, Procurement & IT operations</p>
    </div>
    <Tabs defaultValue="services" className="space-y-4">
      <div className="overflow-x-auto">
        <TabsList className="bg-muted/50 border inline-flex">
          <TabsTrigger value="services" className="gap-2"><TrendingUp className="h-3.5 w-3.5" />Services</TabsTrigger>
          <TabsTrigger value="industries" className="gap-2"><Briefcase className="h-3.5 w-3.5" />Client Categories</TabsTrigger>
          <TabsTrigger value="incentives" className="gap-2"><Award className="h-3.5 w-3.5" />Incentives</TabsTrigger>
          <TabsTrigger value="quotations" className="gap-2"><FileText className="h-3.5 w-3.5" />Quotations</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="services"><ServicesSettingsTab /></TabsContent>
      <TabsContent value="industries"><IndustriesSettingsTab /></TabsContent>
      <TabsContent value="incentives"><IncentivesSettingsTab /></TabsContent>
      <TabsContent value="quotations"><QuotationSettingsTab /></TabsContent>
    </Tabs>
  </div>
);

export default BusinessModulesSection;
