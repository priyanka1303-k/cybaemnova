import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Megaphone, BarChart3, FolderKanban, CheckSquare, Clock, Users, PieChart, Zap, Workflow, Globe, Sparkles, Calendar, TrendingUp, Send, FileText, Share2, LayoutDashboard } from 'lucide-react';
import CampaignList from '@/components/marketing/CampaignList';

const MarketingDashboardContent = React.lazy(() => import('@/components/marketing/MarketingDashboardContent'));
const MarketingLeadsList = React.lazy(() => import('@/components/marketing/MarketingLeadsList'));
const MarketingLeadScoring = React.lazy(() => import('@/components/marketing/MarketingLeadScoring'));
const MarketingLeadNurturing = React.lazy(() => import('@/components/marketing/MarketingLeadNurturing'));
const MarketingLeadSources = React.lazy(() => import('@/components/marketing/MarketingLeadSources'));
const MarketingTasksPlaceholder = React.lazy(() => import('@/components/marketing/MarketingTasks'));
const MarketingTimeTracking = React.lazy(() => import('@/components/marketing/MarketingTimeTracking'));
const MarketingCampaignAnalytics = React.lazy(() => import('@/components/marketing/MarketingCampaignAnalytics'));
const MarketingReports = React.lazy(() => import('@/components/marketing/MarketingReports'));
const ContentCreator = React.lazy(() => import('@/components/marketing/digital/ContentCreator'));
const ContentCalendar = React.lazy(() => import('@/components/marketing/digital/ContentCalendar'));
const TrendAnalyzer = React.lazy(() => import('@/components/marketing/digital/TrendAnalyzer'));
const PostPublisher = React.lazy(() => import('@/components/marketing/digital/PostPublisher'));
const SocialAccountsManager = React.lazy(() => import('@/components/marketing/digital/SocialAccountsManager'));
const LeadFormBuilder = React.lazy(() => import('@/components/marketing/digital/LeadFormBuilder'));
const CampaignDashboard = React.lazy(() => import('@/components/marketing/digital/CampaignDashboard'));

const Loading = () => <div className="py-8 text-center text-muted-foreground">Loading...</div>;

const tabFromPath: Record<string, string> = {
  '/marketing': 'dashboard',
  '/marketing/campaigns': 'campaigns',
  '/marketing/leads': 'leads',
  '/marketing/lead-scoring': 'lead-scoring',
  '/marketing/lead-nurturing': 'lead-nurturing',
  '/marketing/lead-sources': 'lead-sources',
  '/marketing/tasks': 'tasks',
  '/marketing/time-tracking': 'time-tracking',
  '/marketing/analytics': 'analytics',
  '/marketing/reports': 'reports',
  '/marketing/content-creator': 'content-creator',
  '/marketing/content-calendar': 'content-calendar',
  '/marketing/trends': 'trends',
  '/marketing/post-publisher': 'post-publisher',
  '/marketing/social-accounts': 'social-accounts',
  '/marketing/lead-forms': 'lead-forms',
  '/marketing/dm-dashboard': 'dm-dashboard',
};

const pathFromTab: Record<string, string> = Object.fromEntries(
  Object.entries(tabFromPath).map(([path, tab]) => [tab, path])
);

const MarketingModule: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const activeTab = tabFromPath[location.pathname] || 'dashboard';

  const handleTabChange = (tab: string) => {
    const path = pathFromTab[tab];
    if (path && path !== location.pathname) {
      navigate(path);
    }
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Megaphone className="w-6 h-6 text-primary" />
            Marketing
          </h1>
          <p className="text-muted-foreground text-sm">Campaign management, lead generation, content creation & analytics</p>
        </div>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="dashboard" className="gap-1.5">
              <BarChart3 className="w-4 h-4" /> Dashboard
            </TabsTrigger>
            <TabsTrigger value="content-creator" className="gap-1.5">
              <Sparkles className="w-4 h-4" /> AI Content
            </TabsTrigger>
            <TabsTrigger value="content-calendar" className="gap-1.5">
              <Calendar className="w-4 h-4" /> Calendar
            </TabsTrigger>
            <TabsTrigger value="trends" className="gap-1.5">
              <TrendingUp className="w-4 h-4" /> Trends & SEO
            </TabsTrigger>
            <TabsTrigger value="post-publisher" className="gap-1.5">
              <Send className="w-4 h-4" /> Post & Publish
            </TabsTrigger>
            <TabsTrigger value="social-accounts" className="gap-1.5">
              <Share2 className="w-4 h-4" /> Social Accounts
            </TabsTrigger>
            <TabsTrigger value="lead-forms" className="gap-1.5">
              <FileText className="w-4 h-4" /> Lead Forms
            </TabsTrigger>
            <TabsTrigger value="dm-dashboard" className="gap-1.5">
              <LayoutDashboard className="w-4 h-4" /> DM Dashboard
            </TabsTrigger>
            <TabsTrigger value="campaigns" className="gap-1.5">
              <FolderKanban className="w-4 h-4" /> Campaigns
            </TabsTrigger>
            <TabsTrigger value="leads" className="gap-1.5">
              <Users className="w-4 h-4" /> Leads
            </TabsTrigger>
            <TabsTrigger value="lead-scoring" className="gap-1.5">
              <Zap className="w-4 h-4" /> Lead Scoring
            </TabsTrigger>
            <TabsTrigger value="lead-nurturing" className="gap-1.5">
              <Workflow className="w-4 h-4" /> Nurturing
            </TabsTrigger>
            <TabsTrigger value="lead-sources" className="gap-1.5">
              <Globe className="w-4 h-4" /> Lead Sources
            </TabsTrigger>
            <TabsTrigger value="tasks" className="gap-1.5">
              <CheckSquare className="w-4 h-4" /> Tasks
            </TabsTrigger>
            <TabsTrigger value="time-tracking" className="gap-1.5">
              <Clock className="w-4 h-4" /> Time Tracking
            </TabsTrigger>
            <TabsTrigger value="analytics" className="gap-1.5">
              <PieChart className="w-4 h-4" /> Analytics
            </TabsTrigger>
            <TabsTrigger value="reports" className="gap-1.5">
              <BarChart3 className="w-4 h-4" /> Reports
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard">
            <React.Suspense fallback={<Loading />}><MarketingDashboardContent /></React.Suspense>
          </TabsContent>
          <TabsContent value="content-creator">
            <React.Suspense fallback={<Loading />}><ContentCreator /></React.Suspense>
          </TabsContent>
          <TabsContent value="content-calendar">
            <React.Suspense fallback={<Loading />}><ContentCalendar /></React.Suspense>
          </TabsContent>
          <TabsContent value="trends">
            <React.Suspense fallback={<Loading />}><TrendAnalyzer /></React.Suspense>
          </TabsContent>
          <TabsContent value="campaigns">
            <CampaignList />
          </TabsContent>
          <TabsContent value="leads">
            <React.Suspense fallback={<Loading />}><MarketingLeadsList /></React.Suspense>
          </TabsContent>
          <TabsContent value="lead-scoring">
            <React.Suspense fallback={<Loading />}><MarketingLeadScoring /></React.Suspense>
          </TabsContent>
          <TabsContent value="lead-nurturing">
            <React.Suspense fallback={<Loading />}><MarketingLeadNurturing /></React.Suspense>
          </TabsContent>
          <TabsContent value="lead-sources">
            <React.Suspense fallback={<Loading />}><MarketingLeadSources /></React.Suspense>
          </TabsContent>
          <TabsContent value="tasks">
            <React.Suspense fallback={<Loading />}><MarketingTasksPlaceholder /></React.Suspense>
          </TabsContent>
          <TabsContent value="time-tracking">
            <React.Suspense fallback={<Loading />}><MarketingTimeTracking /></React.Suspense>
          </TabsContent>
          <TabsContent value="analytics">
            <React.Suspense fallback={<Loading />}><MarketingCampaignAnalytics /></React.Suspense>
          </TabsContent>
          <TabsContent value="reports">
            <React.Suspense fallback={<Loading />}><MarketingReports /></React.Suspense>
          </TabsContent>
          <TabsContent value="post-publisher">
            <React.Suspense fallback={<Loading />}><PostPublisher /></React.Suspense>
          </TabsContent>
          <TabsContent value="social-accounts">
            <React.Suspense fallback={<Loading />}><SocialAccountsManager /></React.Suspense>
          </TabsContent>
          <TabsContent value="lead-forms">
            <React.Suspense fallback={<Loading />}><LeadFormBuilder /></React.Suspense>
          </TabsContent>
          <TabsContent value="dm-dashboard">
            <React.Suspense fallback={<Loading />}><CampaignDashboard /></React.Suspense>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default MarketingModule;
