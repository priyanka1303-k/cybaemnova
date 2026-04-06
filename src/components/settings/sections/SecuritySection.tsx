import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Monitor, Globe, Lock, FileCheck } from 'lucide-react';
import SessionManagementPanel from '@/components/security/SessionManagementPanel';
import IPControlPanel from '@/components/security/IPControlPanel';
import SessionSecurityCard from '@/components/settings/SessionSecurityCard';
import ComplianceReportPanel from '@/components/security/ComplianceReportPanel';

const SecuritySection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">Security</h2>
      <p className="text-sm text-muted-foreground">Sessions, IP control, password policy & compliance</p>
    </div>
    <Tabs defaultValue="sessions" className="space-y-4">
      <div className="overflow-x-auto">
        <TabsList className="bg-muted/50 border inline-flex">
          <TabsTrigger value="sessions" className="gap-2"><Monitor className="h-3.5 w-3.5" />Sessions</TabsTrigger>
          <TabsTrigger value="ip-control" className="gap-2"><Globe className="h-3.5 w-3.5" />IP Control</TabsTrigger>
          <TabsTrigger value="password" className="gap-2"><Lock className="h-3.5 w-3.5" />Password Policy</TabsTrigger>
          <TabsTrigger value="compliance" className="gap-2"><FileCheck className="h-3.5 w-3.5" />Compliance</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="sessions"><SessionManagementPanel /></TabsContent>
      <TabsContent value="ip-control"><IPControlPanel /></TabsContent>
      <TabsContent value="password"><SessionSecurityCard /></TabsContent>
      <TabsContent value="compliance"><ComplianceReportPanel /></TabsContent>
    </Tabs>
  </div>
);

export default SecuritySection;
