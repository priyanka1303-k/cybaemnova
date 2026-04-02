import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useDeliveryWorkspace, DELIVERY_STATUS_OPTIONS } from '@/hooks/useDeliveryWorkspace';
import { useAuth } from '@/contexts/AuthContext';
import { useDeliveryFilters } from '@/hooks/useDeliveryFilters';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Activity, Zap, Shield, BarChart3, ClipboardList, Lock } from 'lucide-react';
import AgileFilterBar from '@/components/delivery/AgileFilterBar';
import DeliveryOverview from '@/components/delivery/DeliveryOverview';
import VelocityChart from '@/components/delivery/VelocityChart';
import UtilizationReport from '@/components/delivery/UtilizationReport';
import DeliverySLATable from '@/components/delivery/DeliverySLATable';
import DeliverySprintView from '@/components/delivery/DeliverySprintView';
import DeliveryRiskView from '@/components/delivery/DeliveryRiskView';
import ProjectAccessManagement from '@/components/delivery/ProjectAccessManagement';

const Delivery: React.FC = () => {
  const { role } = useAuth();
  const filterState = useDeliveryFilters();

  const isDeliveryRole = role === 'delivery';
  const isManagerRole = ['admin', 'tenant_admin', 'founder', 'branch_manager', 'sales_manager', 'delivery_manager'].includes(role || '');

  return (
    <MainLayout allowedRoles={['admin', 'delivery', 'delivery_manager', 'branch_manager', 'sales_executive', 'founder', 'tenant_admin', 'sales_manager']}>
      <div className="mb-5">
        <h1 className="page-header">SLA Tracking</h1>
        <p className="page-subtitle">Agile sprints, SLA management & project delivery</p>
      </div>

      {/* Filter Bar */}
      <div className="mb-4">
        <AgileFilterBar
          filters={filterState.filters}
          updateFilter={filterState.updateFilter}
          clearFilters={filterState.clearFilters}
          activeFilterCount={filterState.activeFilterCount}
          branches={filterState.branches}
          departments={filterState.departments}
          projects={filterState.projects}
          sprints={filterState.sprints}
          assignees={filterState.assignees}
          canFilterByBranch={filterState.canFilterByBranch}
          canFilterByDepartment={filterState.canFilterByDepartment}
          canFilterByAssignee={filterState.canFilterByAssignee}
        />
      </div>

      {isDeliveryRole ? (
        <Tabs defaultValue="sla">
          <TabsList className="h-9 mb-4">
            <TabsTrigger value="sla" className="text-xs"><ClipboardList className="h-3.5 w-3.5 mr-1" />My Tasks</TabsTrigger>
            <TabsTrigger value="sprints" className="text-xs"><Zap className="h-3.5 w-3.5 mr-1" />Sprints</TabsTrigger>
          </TabsList>
          <TabsContent value="sla" className="mt-0">
            <DeliverySLATable filters={filterState.filters} />
          </TabsContent>
          <TabsContent value="sprints" className="mt-0">
            <DeliverySprintView filters={filterState.filters} />
          </TabsContent>
        </Tabs>
      ) : (
        <Tabs defaultValue="overview">
          <TabsList className="h-9 mb-4">
            <TabsTrigger value="overview" className="text-xs"><Activity className="h-3.5 w-3.5 mr-1" />Overview</TabsTrigger>
            <TabsTrigger value="sprints" className="text-xs"><Zap className="h-3.5 w-3.5 mr-1" />Sprints</TabsTrigger>
            <TabsTrigger value="risk" className="text-xs"><Shield className="h-3.5 w-3.5 mr-1" />Risk</TabsTrigger>
            <TabsTrigger value="utilization" className="text-xs"><BarChart3 className="h-3.5 w-3.5 mr-1" />Utilization</TabsTrigger>
            <TabsTrigger value="sla" className="text-xs"><ClipboardList className="h-3.5 w-3.5 mr-1" />SLA</TabsTrigger>
            {isManagerRole && <TabsTrigger value="access" className="text-xs"><Shield className="h-3.5 w-3.5 mr-1" />Access</TabsTrigger>}
          </TabsList>
          <TabsContent value="overview" className="mt-0">
            <DeliveryOverview filters={filterState.filters} />
          </TabsContent>
          <TabsContent value="sprints" className="mt-0">
            <DeliverySprintView filters={filterState.filters} />
          </TabsContent>
          <TabsContent value="risk" className="mt-0">
            <DeliveryRiskView filters={filterState.filters} />
          </TabsContent>
          <TabsContent value="utilization" className="mt-0">
            <UtilizationReport />
          </TabsContent>
          <TabsContent value="sla" className="mt-0">
            <DeliverySLATable filters={filterState.filters} />
          </TabsContent>
          {isManagerRole && (
            <TabsContent value="access" className="mt-0">
              <ProjectAccessManagement />
            </TabsContent>
          )}
        </Tabs>
      )}
    </MainLayout>
  );
};

export default Delivery;
