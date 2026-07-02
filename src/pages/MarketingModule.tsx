import React from 'react';
import { useLocation } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import MarketingModuleHeader from '@/components/marketing/MarketingModuleHeader';
import CampaignList from '@/components/marketing/CampaignList';

const MarketingDashboardContent = React.lazy(() => import('@/components/marketing/MarketingDashboardContent'));
const MarketingLeadsList = React.lazy(() => import('@/components/marketing/MarketingLeadsList'));
const MarketingLeadScoring = React.lazy(() => import('@/components/marketing/MarketingLeadScoring'));
const MarketingLeadNurturing = React.lazy(() => import('@/components/marketing/MarketingLeadNurturing'));
const MarketingLeadSources = React.lazy(() => import('@/components/marketing/MarketingLeadSources'));
const MarketingTasksPlaceholder = React.lazy(() => import('@/components/marketing/MarketingTasks'));
const MarketingCalendar = React.lazy(() => import('@/components/marketing/MarketingCalendar'));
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
const GoogleAdsIntegrationPanel = React.lazy(() => import('@/components/marketing/digital/GoogleAdsWorkspace'));
const StudioShell = React.lazy(() => import('@/components/marketing/studio/StudioShell'));
const AdsIntegrations = React.lazy(() => import('@/components/marketing/ads/AdsIntegrations'));
const ComingSoonPanel = React.lazy(() => import('@/components/marketing/ComingSoonPanel'));
const BudgetSpendPanel = React.lazy(() => import('@/components/marketing/BudgetSpendPanel'));
const LandingPagesPanel = React.lazy(() => import('@/components/marketing/landing/LandingPagesPanel'));
const LinkedInAdsIntegrationPanel = React.lazy(() => import('@/components/marketing/digital/LinkedInAdsIntegrationPanel'));
const MetaAdsIntegrationPanel = React.lazy(() => import('@/components/marketing/digital/MetaAdsIntegrationPanel'));
const KeywordsPanel = React.lazy(() => import('@/components/marketing/pages/KeywordsPanel'));
const AudiencesPanel = React.lazy(() => import('@/components/marketing/pages/AudiencesPanel'));
const ConversionTrackingPanel = React.lazy(() => import('@/components/marketing/pages/ConversionTrackingPanel'));
const AdCreativesPanel = React.lazy(() => import('@/components/marketing/pages/AdCreativesPanel'));
const AiCampaignGeneratorPanel = React.lazy(() => import('@/components/marketing/pages/AiCampaignGeneratorPanel'));
const MicrosoftAdsPanel = React.lazy(() => import('@/components/marketing/pages/MicrosoftAdsPanel'));
const WhatsAppCampaignsPanel = React.lazy(() => import('@/components/marketing/pages/WhatsAppCampaignsPanel'));

const Loading = () => (
  <div className="flex items-center justify-center py-16">
    <div className="flex flex-col items-center gap-3">
      <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      <span className="text-sm text-muted-foreground">Loading...</span>
    </div>
  </div>
);

const soon = (title: string) => (
  <React.Suspense fallback={<Loading />}><ComingSoonPanel title={title} /></React.Suspense>
);

const contentMap: Record<string, React.ReactNode> = {
  '/marketing': <React.Suspense fallback={<Loading />}><MarketingDashboardContent /></React.Suspense>,
  '/marketing/campaigns': <CampaignList />,
  '/marketing/leads': <React.Suspense fallback={<Loading />}><MarketingLeadsList /></React.Suspense>,
  '/marketing/lead-scoring': <React.Suspense fallback={<Loading />}><MarketingLeadScoring /></React.Suspense>,
  '/marketing/lead-nurturing': <React.Suspense fallback={<Loading />}><MarketingLeadNurturing /></React.Suspense>,
  '/marketing/lead-sources': <React.Suspense fallback={<Loading />}><MarketingLeadSources /></React.Suspense>,
  '/marketing/tasks': <React.Suspense fallback={<Loading />}><MarketingTasksPlaceholder /></React.Suspense>,
  '/marketing/calendar': <React.Suspense fallback={<Loading />}><MarketingCalendar /></React.Suspense>,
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
  '/marketing/google-ads': <React.Suspense fallback={<Loading />}><GoogleAdsIntegrationPanel /></React.Suspense>,
  '/marketing/ads-integrations': <React.Suspense fallback={<Loading />}><AdsIntegrations /></React.Suspense>,
  '/marketing/studio': <React.Suspense fallback={<Loading />}><StudioShell /></React.Suspense>,
  '/marketing/studio/library': <React.Suspense fallback={<Loading />}><StudioShell /></React.Suspense>,
  '/marketing/studio/brand-kits': <React.Suspense fallback={<Loading />}><StudioShell /></React.Suspense>,
  '/marketing/studio/approvals': <React.Suspense fallback={<Loading />}><StudioShell /></React.Suspense>,
  '/marketing/meta-ads': <React.Suspense fallback={<Loading />}><MetaAdsIntegrationPanel /></React.Suspense>,
  '/marketing/linkedin-ads': <React.Suspense fallback={<Loading />}><LinkedInAdsIntegrationPanel /></React.Suspense>,
  '/marketing/microsoft-ads': <React.Suspense fallback={<Loading />}><MicrosoftAdsPanel /></React.Suspense>,
  '/marketing/whatsapp-campaigns': <React.Suspense fallback={<Loading />}><WhatsAppCampaignsPanel /></React.Suspense>,
  '/marketing/landing-pages': <React.Suspense fallback={<Loading />}><LandingPagesPanel /></React.Suspense>,
  '/marketing/audiences': <React.Suspense fallback={<Loading />}><AudiencesPanel /></React.Suspense>,
  '/marketing/conversion-tracking': <React.Suspense fallback={<Loading />}><ConversionTrackingPanel /></React.Suspense>,
  '/marketing/budget-spend': <React.Suspense fallback={<Loading />}><BudgetSpendPanel /></React.Suspense>,
  '/marketing/keywords': <React.Suspense fallback={<Loading />}><KeywordsPanel /></React.Suspense>,
  '/marketing/ad-creatives': <React.Suspense fallback={<Loading />}><AdCreativesPanel /></React.Suspense>,
  '/marketing/ai-campaign-generator': <React.Suspense fallback={<Loading />}><AiCampaignGeneratorPanel /></React.Suspense>,
};


const MarketingModule: React.FC = () => {
  const location = useLocation();
  const content = contentMap[location.pathname] || contentMap['/marketing'];

  return (
    <MainLayout>
      <div className="-mx-3 -mt-3 lg:-mx-6 lg:-mt-6">
        <MarketingModuleHeader />
        <div className="p-4 lg:p-6">
          {content}
        </div>
      </div>
    </MainLayout>
  );
};

export default MarketingModule;
