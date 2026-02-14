import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Badge } from '@/components/ui/badge';
import { Zap } from 'lucide-react';
import { DashboardGrid } from '@/components/dashboard/DashboardGrid';

const Dashboard: React.FC = () => {
  const { user } = useAuth();

  return (
    <MainLayout>
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Welcome back! Here is your performance overview.</p>
          </div>
          <Badge variant="outline" className="text-sm">
            <Zap className="h-3 w-3 mr-1" />
            Cybaem Tech CRM
          </Badge>
        </div>
      </div>

      <DashboardGrid />
    </MainLayout>
  );
};

export default Dashboard;
