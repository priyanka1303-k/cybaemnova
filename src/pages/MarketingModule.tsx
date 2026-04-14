import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import MarketingModuleSidebar from '@/components/marketing/MarketingModuleSidebar';
import MarketingModuleHeader from '@/components/marketing/MarketingModuleHeader';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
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

const Loading = () => (
  <div className="flex items-center justify-center py-16">
    <div className="flex flex-col items-center gap-3">
      <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      <span className="text-sm text-muted-foreground">Loading...</span>
    </div>
  </div>
);

const contentMap: Record<string, React.ReactNode> = {
  '/marketing': <React.Suspense fallback={<Loading />}><MarketingDashboardContent /></React.Suspense>,
  '/marketing/campaigns': <CampaignList />,
  '/marketing/leads': <React.Suspense fallback={<Loading />}><MarketingLeadsList /></React.Suspense>,
  '/marketing/lead-scoring': <React.Suspense fallback={<Loading />}><MarketingLeadScoring /></React.Suspense>,
  '/marketing/lead-nurturing': <React.Suspense fallback={<Loading />}><MarketingLeadNurturing /></React.Suspense>,
  '/marketing/lead-sources': <React.Suspense fallback={<Loading />}><MarketingLeadSources /></React.Suspense>,
  '/marketing/tasks': <React.Suspense fallback={<Loading />}><MarketingTasksPlaceholder /></React.Suspense>,
  '/marketing/time-tracking': <React.Suspense fallback={<Loading />}><MarketingTimeTracking /></React.Suspense>,
  '/marketing/analytics': <React.Suspense fallback={<Loading />}><MarketingCampaignAnalytics /></React.Suspense>,
  '/marketing/reports': <React.Suspense fallback={<Loading />}><MarketingReports /></React.Suspense>,
  '/marketing/content-creator': <React.Suspense fallback={<Loading />}><ContentCreator /></React.Suspense>,
  '/marketing/content-calendar': <React.Suspense fallback={<Loading />}><ContentCalendar /></React.Suspense>,
  '/marketing/trends': <React.Suspense fallback={<Loading />}><TrendAnalyzer /></React.Suspense>,
  '/marketing/post-publisher': <React.Suspense fallback={<Loading />}><PostPublisher /></React.Suspense>,
  '/marketing/social-accounts': <React.Suspense fallback={<Loading />}><SocialAccountsManager /></React.Suspense>,
  '/marketing/lead-forms': <React.Suspense fallback={<Loading />}><LeadFormBuilder /></React.Suspense>,
  '/marketing/dm-dashboard': <React.Suspense fallback={<Loading />}><CampaignDashboard /></React.Suspense>,
};

const MarketingModule: React.FC = () => {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const content = contentMap[location.pathname] || contentMap['/marketing'];

  return (
    <MainLayout>
      <div className="flex h-[calc(100vh-4rem)] -mx-6 -mt-6">
        {/* Desktop sidebar */}
        <MarketingModuleSidebar />

        {/* Mobile sidebar sheet */}
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetContent side="left" className="w-56 p-0">
            <div className="w-full h-full">
              <MarketingModuleSidebar className="block border-r-0" />
            </div>
          </SheetContent>
        </Sheet>

        {/* Main content area */}
        <div className="flex-1 flex flex-col min-w-0">
          <MarketingModuleHeader onMobileMenuToggle={() => setMobileMenuOpen(true)} />
          <ScrollArea className="flex-1">
            <div className="p-6">
              {content}
            </div>
          </ScrollArea>
        </div>
      </div>
    </MainLayout>
  );
};

export default MarketingModule;
