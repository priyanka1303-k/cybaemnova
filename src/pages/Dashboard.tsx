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

        {/* Header */}
        <div className="mb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h1 className="text-lg font-bold">Dashboard</h1>
              <p className="text-xs text-muted-foreground">Welcome back! Here is your performance overview.</p>
            </div>
            <Badge variant="outline" className="text-xs h-6">
              <Zap className="h-3 w-3 mr-1" />
              Cybaem Nova — AI-Powered Business OS
            </Badge>
          </div>
        </div>

        {/* Date filter bar */}
        <div className="mb-4">
          <DashboardDateFilter />
        </div>

        {/* Access-controlled KPI cards */}
        <div className="mb-4">
          <DashboardKPISection />
        </div>

        {/* Existing widget grid */}
        <DashboardGrid />
      </DashboardFilterProvider>
    </MainLayout>
  );
};

export default Dashboard;
