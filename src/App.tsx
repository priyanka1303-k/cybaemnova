import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ClientProvider } from "@/contexts/ClientContext";
import { AppModeProvider } from "@/contexts/AppModeContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { GlobalSearchProvider } from "@/contexts/GlobalSearchContext";
import { TenantProvider } from "@/contexts/TenantContext";
import ConsentGate from "@/components/auth/ConsentGate";
import CookieConsentBanner from "@/components/compliance/CookieConsentBanner";

// Public pages
import Home from "./pages/public/Home";
import Product from "./pages/public/Product";
import Features from "./pages/public/Features";
import About from "./pages/public/About";
import Contact from "./pages/public/Contact";
import Pricing from "./pages/Pricing";
import Auth from "./pages/Auth";
import SaaSRegister from "./pages/SaaSRegister";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

// App pages
import Dashboard from "./pages/Dashboard";
import Leads from "./pages/Leads";
import Closures from "./pages/Closures";
import Delivery from "./pages/Delivery";
import Performance from "./pages/Performance";
import Incentives from "./pages/Incentives";
import Templates from "./pages/Templates";
import Integrations from "./pages/Integrations";
import IntegrationCenter from "./pages/IntegrationCenter";
import InvestorDashboard from "./pages/InvestorDashboard";
import Branches from "./pages/Branches";
import AuditLogs from "./pages/AuditLogs";
import Settings from "./pages/Settings";
import Billing from "./pages/Billing";
import ManageAddons from "./pages/ManageAddons";
import SuperAdminDashboard from "./pages/SuperAdminDashboard";
import PlatformAdminLogin from "./pages/PlatformAdminLogin";
import SystemHealth from "./pages/SystemHealth";
import GoLiveChecklist from "./pages/GoLiveChecklist";
import SASubscriptions from "./pages/super-admin/SASubscriptions";
import SAPricingConfig from "./pages/super-admin/SAPricingConfig";
import SAPlansManager from "./pages/super-admin/SAPlansManager";
import SAModuleManager from "./pages/super-admin/SAModuleManager";
import SATenantOverrides from "./pages/super-admin/SATenantOverrides";
import SAPlatformSettings from "./pages/super-admin/SAPlatformSettings";
import SAErrorLogs from "./pages/super-admin/SAErrorLogs";
import SASystemHealth from "./pages/super-admin/SASystemHealth";
import SAEmailPlatform from "./pages/super-admin/SAEmailPlatform";
import SASystemAudit from "./pages/super-admin/SASystemAudit";
import SATenantAdmins from "./pages/super-admin/SATenantAdmins";
import SAAuditLogs from "./pages/super-admin/SAAuditLogs";
import TenantSubscriptionDashboard from "./pages/TenantSubscriptionDashboard";
import ClientLogin from "./pages/client/ClientLogin";
import ClientDashboard from "./pages/client/ClientDashboard";
import ClientSubmitDetails from "./pages/client/ClientSubmitDetails";
import ClientAcceptQuotation from "./pages/client/ClientAcceptQuotation";
import NotFound from "./pages/NotFound";
import ChatPanel from "./components/chat/ChatPanel";
import OfflineStatusIndicator from "./components/common/OfflineStatusIndicator";
import TrialBanner from "./components/saas/TrialBanner";
import { AICommandBar } from "./components/ai/AICommandBar";
import DailyCallingTracker from "./pages/DailyCallingTracker";
import LeadIntegrations from "./pages/LeadIntegrations";
import ProspectList from "./pages/ProspectList";
import ProspectDetailPage from "./pages/ProspectDetailPage";
import Clients from "./pages/Clients";
import FounderDashboard from "./pages/founder/FounderDashboard";
import FounderTeam from "./pages/founder/FounderTeam";
import FounderTargets from "./pages/founder/FounderTargets";
import AIProspects from "./pages/AIProspects";
import AIResearch from "./pages/AIResearch";
import ProspectIntelligence from "./pages/ProspectIntelligence";
import ProspectDetail from "./pages/ProspectDetail";
import ProspectAnalytics from "./pages/ProspectAnalytics";
import Tasks from "./pages/Tasks";
import TaskDetail from "./pages/TaskDetail";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import TimeTracking from "./pages/TimeTracking";
import Documents from "./pages/Documents";
import Support from "./pages/Support";
import MyProfile from "./pages/MyProfile";
import PrivacyDashboardPage from "@/pages/PrivacyDashboard";
import ComplianceDashboard from "./pages/ComplianceDashboard";
import TeamDirectory from "./pages/TeamDirectory";
import Automations from "./pages/Automations";
import Reports from "./pages/Reports";
import UtilizationPage from "./pages/UtilizationPage";
import AccessGovernance from "./pages/AccessGovernance";
import DigitalMarketingDashboard from "./pages/DigitalMarketingDashboard";
import MarketingModule from "./pages/MarketingModule";
import HRModule from "./pages/HRModule";
import PurchaseModule from "./pages/PurchaseModule";
import MyTasks from "./pages/MyTasks";
import MyTimeTracker from "./pages/MyTimeTracker";
import SalesTasks from "./pages/SalesTasks";
import NotificationCenter from "./pages/NotificationCenter";
import QuotationWorkflowDashboard from "./pages/QuotationWorkflowDashboard";
import SalesForecasting from "./pages/SalesForecasting";
import EmailDripSequences from "./pages/EmailDripSequences";
import RecurringBilling from "./pages/RecurringBilling";
import ProposalBuilder from "./pages/ProposalBuilder";
import AssetManagement from "./pages/AssetManagement";
import AssetDetail from "./pages/AssetDetail";
import AMCManagement from "./pages/AMCManagement";
import ITOperations from "./pages/ITOperations";
import ITAssetsDashboard from "./pages/ITAssetsDashboard";
import DeliveryManagement from "./pages/DeliveryManagement";
const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <ThemeProvider>
        <AppModeProvider>
          <ClientProvider>
            <TenantProvider>
              <GlobalSearchProvider>
                <TooltipProvider>
                  <Toaster />
                  <Sonner />
                  <BrowserRouter>
                  <ConsentGate>
                  <TrialBanner />
                  <Routes>
                    {/* Public marketing pages */}
                    <Route path="/" element={<Home />} />
                    <Route path="/product" element={<Product />} />
                    <Route path="/features" element={<Features />} />
                    <Route path="/pricing" element={<Pricing />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/auth" element={<Auth />} />
                    <Route path="/register" element={<SaaSRegister />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password" element={<ResetPassword />} />

                    {/* App routes */}
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/leads" element={<Leads />} />
                    <Route path="/closures" element={<Closures />} />
                    <Route path="/delivery" element={<Delivery />} />
                    <Route path="/performance" element={<Performance />} />
                    <Route path="/incentives" element={<Incentives />} />
                    <Route path="/templates" element={<Templates />} />
                    <Route path="/integrations" element={<Integrations />} />
                    <Route path="/integration-center" element={<IntegrationCenter />} />
                    <Route path="/investor" element={<InvestorDashboard />} />
                    <Route path="/branches" element={<Branches />} />
                    <Route path="/audit-logs" element={<AuditLogs />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/billing" element={<Billing />} />
                    <Route path="/billing/addons" element={<ManageAddons />} />
                    <Route path="/subscription" element={<TenantSubscriptionDashboard />} />
                    {/* Super Admin / Platform routes */}
                    <Route path="/platform-admin" element={<PlatformAdminLogin />} />
                    <Route path="/super-admin" element={<SuperAdminDashboard />} />
                    <Route path="/super-admin/tenant-admins" element={<SATenantAdmins />} />
                    <Route path="/super-admin/subscriptions" element={<SASubscriptions />} />
                    <Route path="/super-admin/pricing" element={<SAPricingConfig />} />
                    <Route path="/super-admin/overrides" element={<SATenantOverrides />} />
                    <Route path="/super-admin/system-health" element={<SASystemHealth />} />
                    <Route path="/super-admin/error-logs" element={<SAErrorLogs />} />
                    <Route path="/super-admin/email" element={<SAEmailPlatform />} />
                    <Route path="/super-admin/go-live" element={<GoLiveChecklist />} />
                    <Route path="/super-admin/audit" element={<SASystemAudit />} />
                    <Route path="/super-admin/audit-logs" element={<SAAuditLogs />} />
                    <Route path="/super-admin/settings" element={<SAPlatformSettings />} />
                    <Route path="/super-admin/plans" element={<SAPlansManager />} />
                    <Route path="/super-admin/modules" element={<SAModuleManager />} />
                    <Route path="/system-health" element={<SystemHealth />} />
                    <Route path="/go-live" element={<GoLiveChecklist />} />
                    <Route path="/calling" element={<DailyCallingTracker />} />
                    <Route path="/prospects" element={<ProspectIntelligence />} />
                    <Route path="/clients" element={<Clients />} />
                    <Route path="/lead-integrations" element={<LeadIntegrations />} />
                    <Route path="/ai-prospects" element={<AIProspects />} />
                     <Route path="/ai-research" element={<AIResearch />} />
                     <Route path="/prospect-intelligence" element={<ProspectIntelligence />} />
                     <Route path="/prospect-intelligence/:id" element={<ProspectDetail />} />
                     <Route path="/prospects/:id" element={<ProspectDetailPage />} />
                     <Route path="/prospect-analytics" element={<ProspectAnalytics />} />
                    <Route path="/tasks" element={<Tasks />} />
                     <Route path="/sales/tasks" element={<SalesTasks />} />
                     <Route path="/sales/quotation-workflow" element={<QuotationWorkflowDashboard />} />
                    <Route path="/my-tasks" element={<MyTasks />} />
                    <Route path="/tasks/:id" element={<TaskDetail />} />
                    <Route path="/projects" element={<Projects />} />
                    <Route path="/projects/:id" element={<ProjectDetail />} />
                    <Route path="/time-tracking" element={<TimeTracking />} />
                    <Route path="/my-time-tracker" element={<MyTimeTracker />} />
                    <Route path="/notifications" element={<NotificationCenter />} />
                    <Route path="/documents" element={<Documents />} />
                    <Route path="/support" element={<Support />} />
                    <Route path="/profile" element={<MyProfile />} />
                    <Route path="/privacy" element={<PrivacyDashboardPage />} />
                    <Route path="/compliance" element={<ComplianceDashboard />} />
                    <Route path="/team-directory" element={<TeamDirectory />} />
                     <Route path="/automations" element={<Automations />} />
                     <Route path="/sales/forecasting" element={<SalesForecasting />} />
                     <Route path="/sales/drip-sequences" element={<EmailDripSequences />} />
                     <Route path="/billing/recurring" element={<RecurringBilling />} />
                     <Route path="/sales/proposal-builder" element={<ProposalBuilder />} />
                     <Route path="/reports" element={<Reports />} />
                     <Route path="/reports/utilization" element={<UtilizationPage />} />
                     <Route path="/access-governance" element={<AccessGovernance />} />
                     <Route path="/marketing-dashboard" element={<DigitalMarketingDashboard />} />
                     <Route path="/marketing" element={<MarketingModule />} />
                     <Route path="/marketing/campaigns" element={<MarketingModule />} />
                     <Route path="/marketing/leads" element={<MarketingModule />} />
                     <Route path="/marketing/lead-scoring" element={<MarketingModule />} />
                     <Route path="/marketing/lead-nurturing" element={<MarketingModule />} />
                     <Route path="/marketing/lead-sources" element={<MarketingModule />} />
                     <Route path="/marketing/tasks" element={<MarketingModule />} />
                     <Route path="/marketing/time-tracking" element={<MarketingModule />} />
                     <Route path="/marketing/analytics" element={<MarketingModule />} />
                     <Route path="/marketing/reports" element={<MarketingModule />} />
                     <Route path="/hr" element={<HRModule />} />
                     <Route path="/hr/openings" element={<HRModule />} />
                     <Route path="/hr/candidates" element={<HRModule />} />
                     <Route path="/hr/interviews" element={<HRModule />} />
                     <Route path="/hr/onboarding" element={<HRModule />} />
                     <Route path="/hr/employees" element={<HRModule />} />
                     <Route path="/hr/offers" element={<HRModule />} />
                     <Route path="/hr/pipeline" element={<HRModule />} />
                     <Route path="/hr/activities" element={<HRModule />} />
                     <Route path="/purchase" element={<PurchaseModule />} />
                     <Route path="/purchase/requests" element={<PurchaseModule />} />
                     <Route path="/purchase/orders" element={<PurchaseModule />} />
                     <Route path="/purchase/vendors" element={<PurchaseModule />} />
                     <Route path="/purchase/tasks" element={<PurchaseModule />} />
                     <Route path="/purchase/time-tracking" element={<PurchaseModule />} />

                     {/* IT & Assets */}
                     <Route path="/it-dashboard" element={<ITAssetsDashboard />} />
                     <Route path="/assets" element={<AssetManagement />} />
                     <Route path="/assets/:id" element={<AssetDetail />} />
                     <Route path="/amc" element={<AMCManagement />} />
                     <Route path="/it-operations" element={<ITOperations />} />
                     <Route path="/delivery-management" element={<DeliveryManagement />} />

                    {/* Founder routes */}
                    <Route path="/founder" element={<FounderDashboard />} />
                    <Route path="/founder/team" element={<FounderTeam />} />
                    <Route path="/founder/targets" element={<FounderTargets />} />

                    {/* Client portal */}
                    <Route path="/client/login" element={<ClientLogin />} />
                    <Route path="/client/dashboard" element={<ClientDashboard />} />
                    <Route path="/client/submit-details" element={<ClientSubmitDetails />} />
                    <Route path="/client/accept/:token" element={<ClientAcceptQuotation />} />

                    <Route path="*" element={<NotFound />} />
                  </Routes>
                  <ChatPanel />
                  <AICommandBar />
                  <OfflineStatusIndicator />
                  <CookieConsentBanner />
                  </ConsentGate>
                </BrowserRouter>
              </TooltipProvider>
            </GlobalSearchProvider>
          </TenantProvider>
        </ClientProvider>
      </AppModeProvider>
    </ThemeProvider>
  </AuthProvider>
</QueryClientProvider>
);

export default App;
