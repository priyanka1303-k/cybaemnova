import React from 'react';
import { useLocation } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Megaphone, BarChart3, FolderKanban, CheckSquare, Clock, Users, PieChart } from 'lucide-react';
import CampaignList from '@/components/marketing/CampaignList';

const MarketingDashboardContent = React.lazy(() => import('@/components/marketing/MarketingDashboardContent'));
const MarketingLeadsList = React.lazy(() => import('@/components/marketing/MarketingLeadsList'));
const MarketingTasksPlaceholder = React.lazy(() => import('@/components/marketing/MarketingTasks'));
const MarketingTimeTracking = React.lazy(() => import('@/components/marketing/MarketingTimeTracking'));
const MarketingReports = React.lazy(() => import('@/components/marketing/MarketingReports'));

const Loading = () => <div className="py-8 text-center text-muted-foreground">Loading...</div>;

const tabFromPath: Record<string, string> = {
  '/marketing': 'dashboard',
  '/marketing/campaigns': 'campaigns',
  '/marketing/leads': 'leads',
  '/marketing/tasks': 'tasks',
  '/marketing/time-tracking': 'time-tracking',
  '/marketing/reports': 'reports',
};

// Support direct navigation from sidebar to specific tabs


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
          <p className="text-muted-foreground text-sm">Campaign management, lead generation, scoring & analytics</p>
        </div>

        <Tabs defaultValue={defaultTab} className="space-y-4">
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="dashboard" className="gap-1.5">
              <BarChart3 className="w-4 h-4" /> Dashboard
            </TabsTrigger>
            <TabsTrigger value="campaigns" className="gap-1.5">
              <FolderKanban className="w-4 h-4" /> Campaigns
            </TabsTrigger>
            <TabsTrigger value="leads" className="gap-1.5">
              <Users className="w-4 h-4" /> Leads
            </TabsTrigger>
            <TabsTrigger value="tasks" className="gap-1.5">
              <CheckSquare className="w-4 h-4" /> Tasks
            </TabsTrigger>
            <TabsTrigger value="time-tracking" className="gap-1.5">
              <Clock className="w-4 h-4" /> Time Tracking
            </TabsTrigger>
            <TabsTrigger value="reports" className="gap-1.5">
              <PieChart className="w-4 h-4" /> Reports
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard">
            <React.Suspense fallback={<Loading />}>
              <MarketingDashboardContent />
            </React.Suspense>
          </TabsContent>

          <TabsContent value="campaigns">
            <CampaignList />
          </TabsContent>

          <TabsContent value="leads">
            <React.Suspense fallback={<Loading />}>
              <MarketingLeadsList />
            </React.Suspense>
          </TabsContent>

          <TabsContent value="tasks">
            <React.Suspense fallback={<Loading />}>
              <MarketingTasksPlaceholder />
            </React.Suspense>
          </TabsContent>

          <TabsContent value="time-tracking">
            <React.Suspense fallback={<Loading />}>
              <MarketingTimeTracking />
            </React.Suspense>
          </TabsContent>

          <TabsContent value="reports">
            <React.Suspense fallback={<Loading />}>
              <MarketingReports />
            </React.Suspense>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default MarketingModule;
