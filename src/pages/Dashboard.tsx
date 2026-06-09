import React from 'react';
import { Navigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Badge } from '@/components/ui/badge';
import { Zap } from 'lucide-react';
import { DashboardFilterProvider } from '@/contexts/DashboardFilterContext';
import DashboardDateFilter from '@/components/dashboard/DashboardDateFilter';
import { UnifiedDashboard } from '@/components/dashboard/UnifiedDashboard';
import SecurityAlertsBanner from '@/components/security/SecurityAlertsBanner';
import { useAuth } from '@/contexts/AuthContext';

// Roles whose default dashboard is the dedicated Engineer Workspace,
// not the generic sales-oriented Unified Dashboard.
const ENGINEER_ROLES = new Set([
  'technical_engineer',
  'support_engineer',
  'field_engineer',
  'support_itsm',
]);

const ADMIN_OVERRIDE_ROLES = new Set([
  'admin', 'tenant_admin', 'super_admin', 'founder',
  'it_manager', 'itsm_team_lead', 'itsm_system_admin', 'operations_manager',
]);

const Dashboard: React.FC = () => {
  const { role, roles: authRoles, loading } = useAuth();
  const all = authRoles?.length ? authRoles : (role ? [role] : []);

  // Admins/managers always see the unified dashboard.
  const isAdminLike = all.some((r) => ADMIN_OVERRIDE_ROLES.has(r as string));
  const isEngineerOnly = !isAdminLike && all.length > 0 && all.every((r) => ENGINEER_ROLES.has(r as string));

  if (!loading && isEngineerOnly) {
    return <Navigate to="/itsm/engineer/dashboard" replace />;
  }

  return (
    <MainLayout>
      <DashboardFilterProvider>
        <SecurityAlertsBanner />

        {/* Header + Filter */}
        <div className="mb-4 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h1 className="text-lg font-bold tracking-tight">Dashboard</h1>
              <p className="text-xs text-muted-foreground">Your performance overview at a glance.</p>
            </div>
            <Badge variant="outline" className="text-[10px] h-5 px-2">
              <Zap className="h-2.5 w-2.5 mr-1" />
              Cybaem Nova
            </Badge>
          </div>
          <DashboardDateFilter />
        </div>

        {/* Single unified dashboard */}
        <UnifiedDashboard />
      </DashboardFilterProvider>
    </MainLayout>
  );
};

export default Dashboard;
