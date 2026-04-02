import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Badge } from '@/components/ui/badge';
import { Zap } from 'lucide-react';
import { DashboardGrid } from '@/components/dashboard/DashboardGrid';
import { DashboardFilterProvider } from '@/contexts/DashboardFilterContext';
import DashboardDateFilter from '@/components/dashboard/DashboardDateFilter';
import DashboardKPISection from '@/components/dashboard/DashboardKPISection';
import SecurityAlertsBanner from '@/components/security/SecurityAlertsBanner';

const Dashboard: React.FC = () => {
  const { user } = useAuth();

  return (
    <MainLayout>
      <DashboardFilterProvider>
        <SecurityAlertsBanner />

        {/* Header + Filter bar */}
        <div className="mb-4 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h1 className="text-lg font-bold tracking-tight">Dashboard</h1>
              <p className="text-xs text-muted-foreground">
                Welcome back! Here is your performance overview.
              </p>
            </div>
            <Badge variant="outline" className="text-[10px] h-5 px-2">
              <Zap className="h-2.5 w-2.5 mr-1" />
              Cybaem Nova
            </Badge>
          </div>

          <DashboardDateFilter />
        </div>

        {/* Access-controlled KPI cards */}
        <div className="mb-5">
          <DashboardKPISection />
        </div>

        {/* Customizable widget grid */}
        <DashboardGrid />
      </DashboardFilterProvider>
    </MainLayout>
  );
};

export default Dashboard;
