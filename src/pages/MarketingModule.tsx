import React from 'react';
import { useLocation } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Megaphone, BarChart3, FolderKanban, CheckSquare, Clock } from 'lucide-react';
import DigitalMarketingDashboard from '@/pages/DigitalMarketingDashboard';
import CampaignList from '@/components/marketing/CampaignList';

// Reuse existing task and time tracking components pattern
const MarketingTasksPlaceholder = React.lazy(() => import('@/components/marketing/MarketingTasks'));
const MarketingTimeTracking = React.lazy(() => import('@/components/marketing/MarketingTimeTracking'));

const tabFromPath: Record<string, string> = {
  '/marketing': 'dashboard',
  '/marketing/campaigns': 'campaigns',
  '/marketing/tasks': 'tasks',
  '/marketing/time-tracking': 'time-tracking',
};

const MarketingModule: React.FC = () => {
  const location = useLocation();
  const defaultTab = tabFromPath[location.pathname] || 'dashboard';

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Megaphone className="w-6 h-6 text-primary" />
            Marketing
          </h1>
          <p className="text-muted-foreground text-sm">Campaign management, lead generation analytics & marketing tasks</p>
        </div>

        <Tabs defaultValue={defaultTab} className="space-y-4">
          <TabsList>
            <TabsTrigger value="dashboard" className="gap-1.5">
              <BarChart3 className="w-4 h-4" /> Dashboard
            </TabsTrigger>
            <TabsTrigger value="campaigns" className="gap-1.5">
              <FolderKanban className="w-4 h-4" /> Campaigns
            </TabsTrigger>
            <TabsTrigger value="tasks" className="gap-1.5">
              <CheckSquare className="w-4 h-4" /> Tasks
            </TabsTrigger>
            <TabsTrigger value="time-tracking" className="gap-1.5">
              <Clock className="w-4 h-4" /> Time Tracking
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard">
            <MarketingDashboardInline />
          </TabsContent>

          <TabsContent value="campaigns">
            <CampaignList />
          </TabsContent>

          <TabsContent value="tasks">
            <React.Suspense fallback={<div className="py-8 text-center text-muted-foreground">Loading tasks...</div>}>
              <MarketingTasksPlaceholder />
            </React.Suspense>
          </TabsContent>

          <TabsContent value="time-tracking">
            <React.Suspense fallback={<div className="py-8 text-center text-muted-foreground">Loading time tracking...</div>}>
              <MarketingTimeTracking />
            </React.Suspense>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

// Inline dashboard that reuses the existing DigitalMarketingDashboard logic without MainLayout wrapper
const MarketingDashboardInline: React.FC = () => {
  // Import and render the dashboard content without the layout wrapper
  const DigitalMarketingContent = React.lazy(() => import('@/components/marketing/MarketingDashboardContent'));
  return (
    <React.Suspense fallback={<div className="py-8 text-center text-muted-foreground">Loading dashboard...</div>}>
      <DigitalMarketingContent />
    </React.Suspense>
  );
};

export default MarketingModule;
