import React from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import GoogleAdsIntegrationPanel from './GoogleAdsIntegrationPanel';
import GoogleAdsDataPanel from './GoogleAdsDataPanel';

const GoogleAdsWorkspace: React.FC = () => {
  return (
    <Tabs defaultValue="data" className="w-full">
      <TabsList>
        <TabsTrigger value="data">Live Data</TabsTrigger>
        <TabsTrigger value="setup">Setup & Webhook</TabsTrigger>
      </TabsList>
      <TabsContent value="data" className="mt-4">
        <GoogleAdsDataPanel />
      </TabsContent>
      <TabsContent value="setup" className="mt-4">
        <GoogleAdsIntegrationPanel />
      </TabsContent>
    </Tabs>
  );
};

export default GoogleAdsWorkspace;
