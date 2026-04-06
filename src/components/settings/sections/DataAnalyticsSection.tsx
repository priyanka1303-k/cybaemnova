import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Database, Download, Search, Trash2 } from 'lucide-react';
import DataManagementTab from '@/components/settings/DataManagementTab';
import DataExportTab from '@/components/settings/DataExportTab';
import DeletedRecordsRecovery from '@/components/settings/DeletedRecordsRecovery';
import { SearchAnalyticsTab } from '@/components/settings/SearchAnalyticsTab';

const DataAnalyticsSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">Data & Analytics</h2>
      <p className="text-sm text-muted-foreground">Import, export, recovery & search analytics</p>
    </div>
    <Tabs defaultValue="data" className="space-y-4">
      <div className="overflow-x-auto">
        <TabsList className="bg-muted/50 border inline-flex">
          <TabsTrigger value="data" className="gap-2"><Database className="h-3.5 w-3.5" />Data Management</TabsTrigger>
          <TabsTrigger value="export" className="gap-2"><Download className="h-3.5 w-3.5" />Export</TabsTrigger>
          <TabsTrigger value="recovery" className="gap-2"><Trash2 className="h-3.5 w-3.5" />Recovery</TabsTrigger>
          <TabsTrigger value="search" className="gap-2"><Search className="h-3.5 w-3.5" />Search Analytics</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="data"><DataManagementTab /></TabsContent>
      <TabsContent value="export"><DataExportTab /></TabsContent>
      <TabsContent value="recovery"><DeletedRecordsRecovery /></TabsContent>
      <TabsContent value="search"><SearchAnalyticsTab /></TabsContent>
    </Tabs>
  </div>
);

export default DataAnalyticsSection;
