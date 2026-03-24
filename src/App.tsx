import React, { Suspense, lazy } from "react";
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

// Public pages — eagerly loaded for fast LCP
import Home from "./pages/public/Home";
import Auth from "./pages/Auth";

// Lazy-loaded public pages
const Product = lazy(() => import("./pages/public/Product"));
const Features = lazy(() => import("./pages/public/Features"));
const About = lazy(() => import("./pages/public/About"));
const Contact = lazy(() => import("./pages/public/Contact"));
const Pricing = lazy(() => import("./pages/Pricing"));
const SaaSRegister = lazy(() => import("./pages/SaaSRegister"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const TermsOfService = lazy(() => import("./pages/public/TermsOfService"));
const PrivacyPolicy = lazy(() => import("./pages/public/PrivacyPolicy"));
const CookiePolicy = lazy(() => import("./pages/public/CookiePolicy"));
const RefundPolicy = lazy(() => import("./pages/public/RefundPolicy"));

// Lazy-loaded app pages
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Leads = lazy(() => import("./pages/Leads"));
const Closures = lazy(() => import("./pages/Closures"));
const Delivery = lazy(() => import("./pages/Delivery"));
const Performance = lazy(() => import("./pages/Performance"));
const Incentives = lazy(() => import("./pages/Incentives"));
const Templates = lazy(() => import("./pages/Templates"));
const Integrations = lazy(() => import("./pages/Integrations"));
const IntegrationCenter = lazy(() => import("./pages/IntegrationCenter"));
const InvestorDashboard = lazy(() => import("./pages/InvestorDashboard"));
const Branches = lazy(() => import("./pages/Branches"));
const AuditLogs = lazy(() => import("./pages/AuditLogs"));
const Settings = lazy(() => import("./pages/Settings"));
const Billing = lazy(() => import("./pages/Billing"));
const ManageAddons = lazy(() => import("./pages/ManageAddons"));
const SuperAdminDashboard = lazy(() => import("./pages/SuperAdminDashboard"));
const PlatformAdminLogin = lazy(() => import("./pages/PlatformAdminLogin"));
const SystemHealth = lazy(() => import("./pages/SystemHealth"));
const GoLiveChecklist = lazy(() => import("./pages/GoLiveChecklist"));
const SASubscriptions = lazy(() => import("./pages/super-admin/SASubscriptions"));
const SAPricingConfig = lazy(() => import("./pages/super-admin/SAPricingConfig"));
const SAPlansManager = lazy(() => import("./pages/super-admin/SAPlansManager"));
const SAModuleManager = lazy(() => import("./pages/super-admin/SAModuleManager"));
const SATenantOverrides = lazy(() => import("./pages/super-admin/SATenantOverrides"));
const SAPlatformSettings = lazy(() => import("./pages/super-admin/SAPlatformSettings"));
const SAErrorLogs = lazy(() => import("./pages/super-admin/SAErrorLogs"));
const SASystemHealth = lazy(() => import("./pages/super-admin/SASystemHealth"));
const SAEmailPlatform = lazy(() => import("./pages/super-admin/SAEmailPlatform"));
const SASystemAudit = lazy(() => import("./pages/super-admin/SASystemAudit"));
const SATenantAdmins = lazy(() => import("./pages/super-admin/SATenantAdmins"));
const SAAuditLogs = lazy(() => import("./pages/super-admin/SAAuditLogs"));
const TenantSubscriptionDashboard = lazy(() => import("./pages/TenantSubscriptionDashboard"));
const ClientLogin = lazy(() => import("./pages/client/ClientLogin"));
const ClientDashboard = lazy(() => import("./pages/client/ClientDashboard"));
const ClientSubmitDetails = lazy(() => import("./pages/client/ClientSubmitDetails"));
const ClientAcceptQuotation = lazy(() => import("./pages/client/ClientAcceptQuotation"));
const NotFound = lazy(() => import("./pages/NotFound"));
const DailyCallingTracker = lazy(() => import("./pages/DailyCallingTracker"));
const LeadIntegrations = lazy(() => import("./pages/LeadIntegrations"));
const ProspectList = lazy(() => import("./pages/ProspectList"));
const ProspectDetailPage = lazy(() => import("./pages/ProspectDetailPage"));
const Clients = lazy(() => import("./pages/Clients"));
const FounderDashboard = lazy(() => import("./pages/founder/FounderDashboard"));
const FounderTeam = lazy(() => import("./pages/founder/FounderTeam"));
const FounderTargets = lazy(() => import("./pages/founder/FounderTargets"));
const AIProspects = lazy(() => import("./pages/AIProspects"));
const AIResearch = lazy(() => import("./pages/AIResearch"));
const ProspectIntelligence = lazy(() => import("./pages/ProspectIntelligence"));
const ProspectDetail = lazy(() => import("./pages/ProspectDetail"));
const ProspectAnalytics = lazy(() => import("./pages/ProspectAnalytics"));
const Tasks = lazy(() => import("./pages/Tasks"));
const TaskDetail = lazy(() => import("./pages/TaskDetail"));
const Projects = lazy(() => import("./pages/Projects"));
const ProjectDetail = lazy(() => import("./pages/ProjectDetail"));
const TimeTracking = lazy(() => import("./pages/TimeTracking"));
const Documents = lazy(() => import("./pages/Documents"));
const Support = lazy(() => import("./pages/Support"));
const MyProfile = lazy(() => import("./pages/MyProfile"));
const PrivacyDashboardPage = lazy(() => import("./pages/PrivacyDashboard"));
const ComplianceDashboard = lazy(() => import("./pages/ComplianceDashboard"));
const TeamDirectory = lazy(() => import("./pages/TeamDirectory"));
const Automations = lazy(() => import("./pages/Automations"));
const Reports = lazy(() => import("./pages/Reports"));
const UtilizationPage = lazy(() => import("./pages/UtilizationPage"));
const AccessGovernance = lazy(() => import("./pages/AccessGovernance"));
const DigitalMarketingDashboard = lazy(() => import("./pages/DigitalMarketingDashboard"));
const MarketingModule = lazy(() => import("./pages/MarketingModule"));
const HRModule = lazy(() => import("./pages/HRModule"));
const PurchaseModule = lazy(() => import("./pages/PurchaseModule"));
const MyTasks = lazy(() => import("./pages/MyTasks"));
const MyTimeTracker = lazy(() => import("./pages/MyTimeTracker"));
const SalesTasks = lazy(() => import("./pages/SalesTasks"));
const NotificationCenter = lazy(() => import("./pages/NotificationCenter"));
const QuotationWorkflowDashboard = lazy(() => import("./pages/QuotationWorkflowDashboard"));
const SalesForecasting = lazy(() => import("./pages/SalesForecasting"));
const EmailDripSequences = lazy(() => import("./pages/EmailDripSequences"));
const RecurringBilling = lazy(() => import("./pages/RecurringBilling"));
const ProposalBuilder = lazy(() => import("./pages/ProposalBuilder"));
const AssetManagement = lazy(() => import("./pages/AssetManagement"));
const AssetDetail = lazy(() => import("./pages/AssetDetail"));
const AMCManagement = lazy(() => import("./pages/AMCManagement"));
const ITOperations = lazy(() => import("./pages/ITOperations"));
const ITAssetsDashboard = lazy(() => import("./pages/ITAssetsDashboard"));
const DeliveryManagement = lazy(() => import("./pages/DeliveryManagement"));

// Eagerly loaded global components
import ProtectedRoute from "./components/auth/ProtectedRoute";
import ChatPanel from "./components/chat/ChatPanel";
import OfflineStatusIndicator from "./components/common/OfflineStatusIndicator";
import TrialBanner from "./components/saas/TrialBanner";
import { AICommandBar } from "./components/ai/AICommandBar";

const queryClient = new QueryClient();

// Minimal loading fallback
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-[60vh]">
    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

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
                  <Suspense fallback={<PageLoader />}>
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
                    <Route path="/terms-of-service" element={<TermsOfService />} />
                    <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                    <Route path="/cookie-policy" element={<CookiePolicy />} />
                    <Route path="/refund-policy" element={<RefundPolicy />} />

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
                  </Suspense>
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
