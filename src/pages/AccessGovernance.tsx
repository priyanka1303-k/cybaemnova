import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, GitBranch, Users, Activity, Eye, Lock } from 'lucide-react';
import PermissionMatrixPanel from '@/components/governance/PermissionMatrixPanel';
import OrgTreePanel from '@/components/governance/OrgTreePanel';
import RoleInheritancePanel from '@/components/governance/RoleInheritancePanel';
import ComplianceDashboard from '@/components/governance/ComplianceDashboard';
import AccessSimulationPanel from '@/components/governance/AccessSimulationPanel';
import LockdownPanel from '@/components/governance/LockdownPanel';

const AccessGovernance: React.FC = () => {
  return (
    <MainLayout allowedRoles={['admin', 'tenant_admin', 'founder', 'super_admin']}>
      <div className="mb-5">
        <h1 className="page-header">Access Governance</h1>
        <p className="page-subtitle">Enterprise permission framework, org hierarchy & compliance monitoring</p>
      </div>

      <Tabs defaultValue="matrix">
        <TabsList className="h-9 mb-4 flex-wrap">
          <TabsTrigger value="matrix" className="text-xs"><Shield className="h-3.5 w-3.5 mr-1" />Permission Matrix</TabsTrigger>
          <TabsTrigger value="org" className="text-xs"><GitBranch className="h-3.5 w-3.5 mr-1" />Org Tree</TabsTrigger>
          <TabsTrigger value="inheritance" className="text-xs"><Users className="h-3.5 w-3.5 mr-1" />Role Inheritance</TabsTrigger>
          <TabsTrigger value="compliance" className="text-xs"><Activity className="h-3.5 w-3.5 mr-1" />Compliance</TabsTrigger>
          <TabsTrigger value="simulate" className="text-xs"><Eye className="h-3.5 w-3.5 mr-1" />Simulate</TabsTrigger>
          <TabsTrigger value="lockdown" className="text-xs"><Lock className="h-3.5 w-3.5 mr-1" />Lockdown</TabsTrigger>
        </TabsList>

        <TabsContent value="matrix"><PermissionMatrixPanel /></TabsContent>
        <TabsContent value="org"><OrgTreePanel /></TabsContent>
        <TabsContent value="inheritance"><RoleInheritancePanel /></TabsContent>
        <TabsContent value="compliance"><ComplianceDashboard /></TabsContent>
        <TabsContent value="simulate"><AccessSimulationPanel /></TabsContent>
        <TabsContent value="lockdown"><LockdownPanel /></TabsContent>
      </Tabs>
    </MainLayout>
  );
};

export default AccessGovernance;
