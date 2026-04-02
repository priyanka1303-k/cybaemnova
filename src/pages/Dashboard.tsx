import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Badge } from '@/components/ui/badge';
import { Zap } from 'lucide-react';
import { DashboardFilterProvider } from '@/contexts/DashboardFilterContext';
import DashboardDateFilter from '@/components/dashboard/DashboardDateFilter';
import { UnifiedDashboard } from '@/components/dashboard/UnifiedDashboard';
import SecurityAlertsBanner from '@/components/security/SecurityAlertsBanner';

const Dashboard: React.FC = () => {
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
