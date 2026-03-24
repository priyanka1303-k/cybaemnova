import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LayoutDashboard, Users, ClipboardList, Headphones, Rocket, MapPin, Shield } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import DeliveryMgmtDashboard from '@/components/delivery-mgmt/DeliveryMgmtDashboard';
import TeamManagementTab from '@/components/delivery-mgmt/TeamManagementTab';
import WorkOrdersTab from '@/components/delivery-mgmt/WorkOrdersTab';
import ServiceRequestsTab from '@/components/delivery-mgmt/ServiceRequestsTab';
import DeploymentsTab from '@/components/delivery-mgmt/DeploymentsTab';
import FieldServiceTab from '@/components/delivery-mgmt/FieldServiceTab';
import SLAManagementTab from '@/components/delivery-mgmt/SLAManagementTab';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

const DeliveryManagement: React.FC = () => {
  const { role } = useAuth();
  const isManager = ['admin', 'tenant_admin', 'founder', 'delivery_manager', 'operations_manager'].includes(role || '');

  return (
    <MainLayout allowedRoles={['admin', 'tenant_admin', 'founder', 'delivery', 'delivery_manager', 'operations_manager', 'operations_executive', 'project_manager', 'technical_engineer', 'support_itsm']}>
      <div className="mb-5">
        <h1 className="page-header">Delivery Management</h1>
        <p className="page-subtitle">Manage IT, Cloud & Software teams with SLA tracking and resource optimization</p>
      </div>

      <Tabs defaultValue="dashboard">
        <ScrollArea className="w-full">
          <TabsList className="h-9 mb-4 w-max">
            <TabsTrigger value="dashboard" className="text-xs"><LayoutDashboard className="h-3.5 w-3.5 mr-1" />Dashboard</TabsTrigger>
            <TabsTrigger value="teams" className="text-xs"><Users className="h-3.5 w-3.5 mr-1" />Teams</TabsTrigger>
            <TabsTrigger value="work-orders" className="text-xs"><ClipboardList className="h-3.5 w-3.5 mr-1" />Work Orders</TabsTrigger>
            <TabsTrigger value="service-requests" className="text-xs"><Headphones className="h-3.5 w-3.5 mr-1" />Requests</TabsTrigger>
            <TabsTrigger value="deployments" className="text-xs"><Rocket className="h-3.5 w-3.5 mr-1" />Deployments</TabsTrigger>
            <TabsTrigger value="field-service" className="text-xs"><MapPin className="h-3.5 w-3.5 mr-1" />Field Service</TabsTrigger>
            {isManager && <TabsTrigger value="sla" className="text-xs"><Shield className="h-3.5 w-3.5 mr-1" />SLA Rules</TabsTrigger>}
          </TabsList>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>

        <TabsContent value="dashboard" className="mt-0"><DeliveryMgmtDashboard /></TabsContent>
        <TabsContent value="teams" className="mt-0"><TeamManagementTab /></TabsContent>
        <TabsContent value="work-orders" className="mt-0"><WorkOrdersTab /></TabsContent>
        <TabsContent value="service-requests" className="mt-0"><ServiceRequestsTab /></TabsContent>
        <TabsContent value="deployments" className="mt-0"><DeploymentsTab /></TabsContent>
        <TabsContent value="field-service" className="mt-0"><FieldServiceTab /></TabsContent>
        {isManager && <TabsContent value="sla" className="mt-0"><SLAManagementTab /></TabsContent>}
      </Tabs>
    </MainLayout>
  );
};

export default DeliveryManagement;
