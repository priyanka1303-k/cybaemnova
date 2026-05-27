import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import ITVisitsTab from '@/components/it-operations/ITVisitsTab';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LayoutDashboard, ListChecks, ClipboardCheck, BarChart3 } from 'lucide-react';
import ModuleFilterBar, { ModuleType } from '@/components/field-ops/ModuleFilterBar';
import FieldOpsDashboard from '@/components/field-ops/FieldOpsDashboard';
import VisitApprovalsTab from '@/components/field-ops/VisitApprovalsTab';
import VisitAnalyticsTab from '@/components/field-ops/VisitAnalyticsTab';
import { useFieldService } from '@/hooks/useFieldService';
import { Badge } from '@/components/ui/badge';

const VisitManagement: React.FC = () => {
  const [moduleFilter, setModuleFilter] = useState<ModuleType>('all');
  const [tab, setTab] = useState('dashboard');
  const { visits } = useFieldService();
  const pendingCount = visits.filter(v => v.approval_status === 'pending').length;

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
              Field Operations
            </h1>
            <p className="text-sm text-muted-foreground">
              Centralized visit workspace across CRM, ITSM, AMC, Projects, HR &amp; Vendors — with approvals, GPS, and analytics.
            </p>
          </div>
          <ModuleFilterBar value={moduleFilter} onChange={setModuleFilter} />
        </div>

        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="dashboard" className="text-xs gap-1.5">
              <LayoutDashboard className="h-3.5 w-3.5" /> Dashboard
            </TabsTrigger>
            <TabsTrigger value="visits" className="text-xs gap-1.5">
              <ListChecks className="h-3.5 w-3.5" /> All Visits
            </TabsTrigger>
            <TabsTrigger value="approvals" className="text-xs gap-1.5 relative">
              <ClipboardCheck className="h-3.5 w-3.5" /> Approvals
              {pendingCount > 0 && (
                <Badge variant="destructive" className="ml-1 h-4 min-w-4 px-1 text-[9px]">{pendingCount}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="analytics" className="text-xs gap-1.5">
              <BarChart3 className="h-3.5 w-3.5" /> Analytics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="mt-4">
            <FieldOpsDashboard moduleFilter={moduleFilter} />
          </TabsContent>
          <TabsContent value="visits" className="mt-4">
            <ITVisitsTab />
          </TabsContent>
          <TabsContent value="approvals" className="mt-4">
            <VisitApprovalsTab moduleFilter={moduleFilter} />
          </TabsContent>
          <TabsContent value="analytics" className="mt-4">
            <VisitAnalyticsTab moduleFilter={moduleFilter} />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default VisitManagement;
