import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LayoutDashboard, Link2, Settings2 } from 'lucide-react';
import ZohoPeoplePanel from '@/components/integrations/ZohoPeoplePanel';
import ZohoSyncDashboard from './ZohoSyncDashboard';
import ZohoMappingCenter from './ZohoMappingCenter';

const ZohoIntegrationHub: React.FC = () => (
  <div className="space-y-4">
    <div>
      <h2 className="text-lg font-semibold">Zoho People Integration</h2>
      <p className="text-sm text-muted-foreground">
        Nova is your primary HR platform. Zoho People is treated as an external data source — employees pulled from Zoho appear here for mapping before they enter Nova.
      </p>
    </div>
    <Tabs defaultValue="dashboard" className="space-y-3">
      <TabsList>
        <TabsTrigger value="dashboard" className="gap-2"><LayoutDashboard className="h-3.5 w-3.5" />Sync Dashboard</TabsTrigger>
        <TabsTrigger value="mapping" className="gap-2"><Link2 className="h-3.5 w-3.5" />Mapping Center</TabsTrigger>
        <TabsTrigger value="connection" className="gap-2"><Settings2 className="h-3.5 w-3.5" />Connection & Sync</TabsTrigger>
      </TabsList>
      <TabsContent value="dashboard"><ZohoSyncDashboard /></TabsContent>
      <TabsContent value="mapping"><ZohoMappingCenter /></TabsContent>
      <TabsContent value="connection"><ZohoPeoplePanel /></TabsContent>
    </Tabs>
  </div>
);

export default ZohoIntegrationHub;
