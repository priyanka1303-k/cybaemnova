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
import { BrandProvider } from "@/contexts/BrandContext";
import ConsentGate from "@/components/auth/ConsentGate";
import CookieConsentBanner from "@/components/compliance/CookieConsentBanner";


// Public pages — eagerly loaded for fast LCP
import Home from "./pages/public/Home";
import PublicLandingPage from "./pages/PublicLandingPage";
import PublicLeadForm from "./pages/PublicLeadForm";
import Auth from "./pages/Auth";

// Technician Mobile PWA
const MobileShell = lazy(() => import("./m/layout/MobileShell"));
const MDashboard = lazy(() => import("./m/pages/Dashboard"));
const MTickets = lazy(() => import("./m/pages/Tickets"));
const MTicketDetail = lazy(() => import("./m/pages/TicketDetail"));
const MNewTicket = lazy(() => import("./m/pages/NewTicket"));
const MVisits = lazy(() => import("./m/pages/Visits"));
const MVisitDetail = lazy(() => import("./m/pages/VisitDetail"));
const MScan = lazy(() => import("./m/pages/Scan"));
const MApprovals = lazy(() => import("./m/pages/Approvals"));
const MKB = lazy(() => import("./m/pages/KB"));
const MChat = lazy(() => import("./m/pages/Chat"));
const MMe = lazy(() => import("./m/pages/Me"));
const MAlerts = lazy(() => import("./m/pages/Alerts"));
const MBiometric = lazy(() => import("./m/pages/Biometric"));
const MPushSettings = lazy(() => import("./m/pages/PushSettings"));
const AttendanceReports = lazy(() => import("./pages/itsm/AttendanceReports"));
const CompaniesAdmin = lazy(() => import("./pages/itsm/admin/Companies"));
const CompanyAdminDetail = lazy(() => import("./pages/itsm/admin/CompanyDetail"));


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
const OAuthCallback = lazy(() => import("./pages/OAuthCallback"));
const InternshipApply = lazy(() => import("./pages/public/InternshipApply"));

// Lazy-loaded app pages
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Leads = lazy(() => import("./pages/Leads"));
const Closures = lazy(() => import("./pages/Closures"));
const Delivery = lazy(() => import("./pages/Delivery"));
const Performance = lazy(() => import("./pages/Performance"));
const Incentives = lazy(() => import("./pages/Incentives"));
const Targets = lazy(() => import("./pages/Targets"));
const Templates = lazy(() => import("./pages/Templates"));
const Integrations = lazy(() => import("./pages/Integrations"));
const IntegrationCenter = lazy(() => import("./pages/IntegrationCenter"));
const InvestorDashboard = lazy(() => import("./pages/InvestorDashboard"));
const Branches = lazy(() => import("./pages/Branches"));
const AuditLogs = lazy(() => import("./pages/AuditLogs"));
const Settings = lazy(() => import("./pages/Settings"));
const Calls = lazy(() => import("./pages/Calls"));
const CallRecordings = lazy(() => import("./pages/CallRecordings"));
const ContactCenterMonitor = lazy(() => import("./pages/ContactCenterMonitor"));
const VoiceIntelligence = lazy(() => import("./pages/VoiceIntelligence"));
const FinanceLayout = lazy(() => import("./components/finance/FinanceLayout"));
const FinanceDashboard = lazy(() => import("./pages/finance/FinanceDashboard"));
const FinanceSalesOrders = lazy(() => import("./pages/finance/SalesOrders"));
const FinanceSalesOrderEditor = lazy(() => import("./pages/finance/SalesOrderEditor"));
const FinanceInvoices = lazy(() => import("./pages/finance/Invoices"));
const FinanceInvoiceEditor = lazy(() => import("./pages/finance/InvoiceEditor"));
const FinancePayments = lazy(() => import("./pages/finance/Payments"));
const FinancialReports = lazy(() => import("./pages/finance/FinancialReports"));
const CustomerLedger = lazy(() => import("./pages/finance/CustomerLedger"));
const FinanceSubscriptions = lazy(() => import("./pages/finance/Subscriptions"));
const FinanceRecurring = lazy(() => import("./pages/finance/RecurringBilling"));
const FinanceProforma = lazy(() => import("./pages/finance/ProformaInvoices"));
const FinanceCreditNotes = lazy(() => import("./pages/finance/CreditNotes"));
const FinanceExpenses = lazy(() => import("./pages/finance/Expenses"));
const FinanceTax = lazy(() => import("./pages/finance/TaxManagement"));
const FinancePortalAdmin = lazy(() => import("./pages/finance/CustomerPortalAdmin"));
const FinanceTemplates = lazy(() => import("./pages/finance/templates/TemplateList"));
const FinanceBrands = lazy(() => import("./pages/finance/templates/BrandManager"));
const FinanceTemplateBuilder = lazy(() => import("./pages/finance/templates/TemplateBuilder"));
const FinanceTrash = lazy(() => import("./pages/finance/DocumentTrash"));
const FinanceQuotations = lazy(() => import("./pages/finance/Quotations"));
const FinanceQuotationEditor = lazy(() => import("./pages/finance/QuotationEditor"));
const PublicCustomerPortal = lazy(() => import("./pages/portal/CustomerPortal"));
const TelephonySettings = lazy(() => import("./pages/TelephonySettings"));
const Billing = lazy(() => import("./pages/Billing"));
const ManageAddons = lazy(() => import("./pages/ManageAddons"));
const SuperAdminDashboard = lazy(() => import("./pages/SuperAdminDashboard"));
const PlatformAdminLogin = lazy(() => import("./pages/PlatformAdminLogin"));
const SystemHealth = lazy(() => import("./pages/SystemHealth"));
const GoLiveChecklist = lazy(() => import("./pages/GoLiveChecklist"));
const SASubscriptions = lazy(() => import("./pages/super-admin/SASubscriptions"));
const SAPricingConfig = lazy(() => import("./pages/super-admin/SAPricingConfig"));
const SACountryPricing = lazy(() => import("./pages/super-admin/SACountryPricing"));
const SATaxManager = lazy(() => import("./pages/super-admin/SATaxManager"));
const SARevenueAnalytics = lazy(() => import("./pages/super-admin/SARevenueAnalytics"));
const SAPaymentMethods = lazy(() => import("./pages/super-admin/SAPaymentMethods"));
const SAInvoiceManager = lazy(() => import("./pages/super-admin/SAInvoiceManager"));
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
const SAAffiliateManager = lazy(() => import("./pages/super-admin/SAAffiliateManager"));
const SAAddonManager = lazy(() => import("./pages/super-admin/SAAddonManager"));
const SASuperAdminUsers = lazy(() => import("./pages/super-admin/SASuperAdminUsers"));
const AffiliateDashboard = lazy(() => import("./pages/AffiliateDashboard"));
const TenantSubscriptionDashboard = lazy(() => import("./pages/TenantSubscriptionDashboard"));
const ClientLogin = lazy(() => import("./pages/client/ClientLogin"));
const ClientDashboard = lazy(() => import("./pages/client/ClientDashboard"));
const ClientSubmitDetails = lazy(() => import("./pages/client/ClientSubmitDetails"));
const ClientAcceptQuotation = lazy(() => import("./pages/client/ClientAcceptQuotation"));
const NotFound = lazy(() => import("./pages/NotFound"));
const AppraisalCycles = lazy(() => import("./pages/hr/AppraisalCycles"));
const AppraisalCycleDetail = lazy(() => import("./pages/hr/AppraisalCycleDetail"));
const AppraisalDetail = lazy(() => import("./pages/hr/AppraisalDetail"));
const MyAppraisals = lazy(() => import("./pages/MyAppraisals"));
const TeamAppraisals = lazy(() => import("./pages/TeamAppraisals"));
const AppraisalAnalytics = lazy(() => import("./pages/hr/AppraisalAnalytics"));
const SuccessionPlanning = lazy(() => import("./pages/hr/SuccessionPlanning"));
const DailyCallingTracker = lazy(() => import("./pages/DailyCallingTracker"));
const LeadIntegrations = lazy(() => import("./pages/LeadIntegrations"));
const ProspectList = lazy(() => import("./pages/ProspectList"));
const ProspectDetailPage = lazy(() => import("./pages/ProspectDetailPage"));
const Clients = lazy(() => import("./pages/Clients"));
const Contacts = lazy(() => import("./pages/Contacts"));
const FounderDashboard = lazy(() => import("./pages/founder/FounderDashboard"));
const FounderTeam = lazy(() => import("./pages/founder/FounderTeam"));
const FounderTargets = lazy(() => import("./pages/founder/FounderTargets"));
const AIProspects = lazy(() => import("./pages/AIProspects"));
const AIResearch = lazy(() => import("./pages/AIResearch"));
const ProspectIntelligence = lazy(() => import("./pages/ProspectIntelligence"));
const LeadDiscovery = lazy(() => import("./pages/LeadDiscovery"));
const ProspectDetail = lazy(() => import("./pages/ProspectDetail"));
const ProspectAnalytics = lazy(() => import("./pages/ProspectAnalytics"));
const ProspectReport = lazy(() => import("./pages/ProspectReport"));
const Tasks = lazy(() => import("./pages/Tasks"));
const TaskDetail = lazy(() => import("./pages/TaskDetail"));
const Projects = lazy(() => import("./pages/Projects"));
const TeamWorkload = lazy(() => import("./pages/TeamWorkload"));
const ProjectDetail = lazy(() => import("./pages/ProjectDetail"));
const TimeTracking = lazy(() => import("./pages/TimeTracking"));
const Documents = lazy(() => import("./pages/Documents"));
const DataCapture = lazy(() => import("./pages/DataCapture"));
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
const CommunicationHub = lazy(() => import("./pages/CommunicationHub"));
const HRModule = lazy(() => import("./pages/HRModule"));
const HRSelfServicePortal = lazy(() => import("./pages/HRSelfServicePortal"));
const EmployeePortal = lazy(() => import("./pages/EmployeePortal"));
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
const ProposalBuilderV2 = lazy(() => import("./pages/proposals/v2/ProposalBuilderV2"));
const ProposalWizard = lazy(() => import("./pages/proposals/v2/ProposalWizard"));
const ProposalPortalView = lazy(() => import("./pages/proposals/v2/ProposalPortalView"));
const CostingPricingEngine = lazy(() => import("./pages/CostingPricingEngine"));
const AssetManagement = lazy(() => import("./pages/AssetManagement"));
const AssetDetail = lazy(() => import("./pages/AssetDetail"));
const AMCManagement = lazy(() => import("./pages/AMCManagement"));
const ITOperations = lazy(() => import("./pages/ITOperations"));
const VisitManagement = lazy(() => import("./pages/VisitManagement"));
const ITAssetsDashboard = lazy(() => import("./pages/ITAssetsDashboard"));
const DeliveryManagement = lazy(() => import("./pages/DeliveryManagement"));
const Documentation = lazy(() => import("./pages/Documentation"));
const Meetings = lazy(() => import("./pages/Meetings"));
const LeadFunnel = lazy(() => import("./pages/LeadFunnel"));
const EmailPerformanceDashboard = lazy(() => import("./pages/EmailPerformanceDashboard"));
const Agreements = lazy(() => import("./pages/Agreements"));
const AgreementsDashboard = lazy(() => import("./pages/AgreementsDashboard"));
const AgreementBuilder = lazy(() => import("./pages/AgreementBuilder"));
const PublicAgreementView = lazy(() => import("./pages/PublicAgreementView"));
const NotesPage = lazy(() => import("./pages/NotesPage"));

// Customer Support Portal (multi-tenant)
import { PortalProvider } from "@/contexts/SupportPortalContext";
const SupportPortalLayout = lazy(() => import("./components/support-portal/SupportPortalLayout"));
const SupportPortalLogin = lazy(() => import("./pages/support-portal/SupportPortalLogin"));
const SupportPortalDashboard = lazy(() => import("./pages/support-portal/SupportPortalDashboard"));
const SupportPortalTickets = lazy(() => import("./pages/support-portal/SupportPortalTickets"));
const SupportPortalTicketDetail = lazy(() => import("./pages/support-portal/SupportPortalTicketDetail"));
const SupportPortalNewTicket = lazy(() => import("./pages/support-portal/SupportPortalNewTicket"));
const SupportPortalAssets = lazy(() => import("./pages/support-portal/SupportPortalAssets"));
const SupportPortalAmc = lazy(() => import("./pages/support-portal/SupportPortalAmc"));
const SupportPortalKnowledge = lazy(() => import("./pages/support-portal/SupportPortalKnowledge"));
const SupportPortalVisits = lazy(() => import("./pages/support-portal/SupportPortalVisits"));
const SupportPortalProfile = lazy(() => import("./pages/support-portal/SupportPortalProfile"));
const SupportPortalSetPassword = lazy(() => import("./pages/support-portal/SupportPortalSetPassword"));

// ITSM stub pages (Stage 1 of ITSM redesign)
const ItsmStubs = {
  SupportDeskDashboard: lazy(() => import("./pages/itsm/SupportDeskDashboard")),
  TicketsPage: lazy(() => import("./pages/itsm/Tickets")),
  TicketDetailPage: lazy(() => import("./pages/itsm/TicketDetail")),
  SlaEscalationsPage: lazy(() => import("./pages/itsm/SlaEscalations")),
  KnowledgeBasePage: lazy(() => import("./pages/itsm/KnowledgeBase")),
  AnnouncementsPage: lazy(() => import("./pages/itsm/ItsmStubs").then(m => ({ default: m.AnnouncementsPage }))),
  AssetAllocationPage: lazy(() => import("./pages/itsm/AssetAllocationPage")),
  InventoryPage: lazy(() => import("./pages/itsm/InventoryPage")),
  ProcurementRequestsPage: lazy(() => import("./pages/itsm/ProcurementRequestsPage")),
  AlertsPage: lazy(() => import("./pages/itsm/MonitoringAlerts")),
  BrandingAdminPage: lazy(() => import("./pages/itsm/admin/BrandingAdmin")),
  IncidentLogsPage: lazy(() => import("./pages/itsm/ItsmStubs").then(m => ({ default: m.IncidentLogsPage }))),
  ServerHealthPage: lazy(() => import("./pages/itsm/ItsmStubs").then(m => ({ default: m.ServerHealthPage }))),
  ServiceCatalogPage: lazy(() => import("./pages/itsm/ServiceCatalog")),
  ChangeRequestsPage: lazy(() => import("./pages/itsm/ChangeRequests")),
  ProblemManagementPage: lazy(() => import("./pages/itsm/ProblemManagement")),
  MaintenanceSchedulePage: lazy(() => import("./pages/itsm/MaintenanceSchedule")),
  TicketReportsPage: lazy(() => import("./pages/itsm/TicketReports")),
  SlaPerformancePage: lazy(() => import("./pages/itsm/SlaPerformance")),
  EngineerProductivityPage: lazy(() => import("./pages/itsm/EngineerProductivity")),
  AssetReportsPage: lazy(() => import("./pages/itsm/AssetReports")),
  ReportsHubPage: lazy(() => import("./pages/itsm/ReportsHub")),
  MyVisitsPage: lazy(() => import("./pages/itsm/MyVisits")),
  CmdbPage: lazy(() => import("./pages/itsm/Cmdb")),
  CmdbDetailPage: lazy(() => import("./pages/itsm/CmdbDetail")),
  CategoryManagementPage: lazy(() => import("./pages/itsm/admin/CategoryManagement")),
  CategoryReportsPage: lazy(() => import("./pages/itsm/admin/CategoryReports")),
  ChangeCalendarPage: lazy(() => import("./pages/itsm/ChangeCalendar")),
  KnownErrorsPage: lazy(() => import("./pages/itsm/KnownErrors")),
  ReleasesPage: lazy(() => import("./pages/itsm/Releases")),
  ReleaseDetailPage: lazy(() => import("./pages/itsm/ReleaseDetail")),
  ChangeProblemReportsPage: lazy(() => import("./pages/itsm/ChangeProblemReports")),
  EngineerDashboardPage: lazy(() => import("./pages/itsm/EngineerDashboard")),
  NotificationCenterPage: lazy(() => import("./pages/itsm/admin/NotificationCenter")),
};

// Eagerly loaded global components
import ProtectedRoute from "./components/auth/ProtectedRoute";
import ChatPanel from "./components/chat/ChatPanel";
import OfflineStatusIndicator from "./components/common/OfflineStatusIndicator";
import TrialBanner from "./components/saas/TrialBanner";
import { AICommandBar } from "./components/ai/AICommandBar";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60 * 1000, // 2 minutes - data considered fresh
      gcTime: 10 * 60 * 1000, // 10 minutes - keep in cache after unmount
      refetchOnWindowFocus: false, // Don't refetch on tab switch
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10000),
    },
    mutations: {
      retry: 1,
    },
  },
});

// Minimal loading fallback
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-[60vh]">
    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

// SmartQuote standalone app — force hard navigation so IIS serves the sub-application
// (React Router client-side navigation is bypassed; the browser reloads and IIS serves
//  C:\inetpub\wwwroot\smartquote\dist directly)
const SmartQuoteRedirect = () => {
  React.useEffect(() => {
    // Full page redirect — bypasses React Router so IIS serves the smartquote sub-app
    window.location.replace('/smartquote/');
  }, []);
  return (
    <div className="flex items-center justify-center min-h-[60vh] flex-col gap-4">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      <p className="text-sm text-muted-foreground">Opening SmartQuote…</p>
    </div>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <ThemeProvider>
        <AppModeProvider>
          <ClientProvider>
            <TenantProvider>
              <BrandProvider>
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
                    <Route path="/lp/:slug" element={<PublicLandingPage />} />
                    <Route path="/forms/:formId" element={<PublicLeadForm />} />
                    <Route path="/" element={<Home />} />
                    <Route path="/product" element={<Product />} />
                    <Route path="/features" element={<Features />} />
                    <Route path="/pricing" element={<Navigate to="/contact" replace />} />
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
                    <Route path="/oauth/callback" element={<OAuthCallback />} />
                    <Route path="/apply" element={<InternshipApply />} />
                    <Route path="/apply/:tenantId" element={<InternshipApply />} />
                    {/* Backward-compat */}
                    <Route path="/apply/internship" element={<InternshipApply />} />
                   <Route path="/apply/internship/:tenantId" element={<InternshipApply />} />

                    {/* Customer Support Portal — multi-tenant, slug-based, public */}
                    <Route path="/support/:slug" element={<PortalProvider><Navigate to="dashboard" replace /></PortalProvider>} />
                    <Route path="/support/:slug/login" element={<PortalProvider><SupportPortalLogin /></PortalProvider>} />
                    <Route path="/support/:slug/set-password" element={<PortalProvider><SupportPortalSetPassword /></PortalProvider>} />
                    <Route path="/support/:slug" element={<PortalProvider><SupportPortalLayout /></PortalProvider>}>
                      <Route path="dashboard" element={<SupportPortalDashboard />} />
                      <Route path="tickets" element={<SupportPortalTickets />} />
                      <Route path="tickets/new" element={<SupportPortalNewTicket />} />
                      <Route path="tickets/:id" element={<SupportPortalTicketDetail />} />
                      <Route path="assets" element={<SupportPortalAssets />} />
                      <Route path="amc" element={<SupportPortalAmc />} />
                      <Route path="knowledge" element={<SupportPortalKnowledge />} />
                      <Route path="visits" element={<SupportPortalVisits />} />
                      <Route path="profile" element={<SupportPortalProfile />} />
                    </Route>

                    {/* App routes — protected by role/module access */}
                    <Route path="/dashboard" element={<ProtectedRoute path="/dashboard"><Dashboard /></ProtectedRoute>} />
                    <Route path="/leads" element={<ProtectedRoute path="/leads"><Leads /></ProtectedRoute>} />
                    <Route path="/prospect-intelligence" element={<ProtectedRoute path="/prospect-intelligence"><ProspectIntelligence /></ProtectedRoute>} />
                    <Route path="/closures" element={<ProtectedRoute path="/closures"><Closures /></ProtectedRoute>} />
                    <Route path="/meetings" element={<ProtectedRoute path="/meetings"><Meetings /></ProtectedRoute>} />
                    <Route path="/calls" element={<ProtectedRoute path="/calls"><Calls /></ProtectedRoute>} />
                    <Route path="/calls/recordings" element={<ProtectedRoute path="/calls/recordings"><CallRecordings /></ProtectedRoute>} />
                    <Route path="/calls/monitor" element={<ProtectedRoute path="/calls/monitor"><ContactCenterMonitor /></ProtectedRoute>} />
                    <Route path="/calls/intelligence" element={<ProtectedRoute path="/calls/intelligence"><VoiceIntelligence /></ProtectedRoute>} />
                    <Route path="/finance" element={<ProtectedRoute path="/finance"><FinanceLayout /></ProtectedRoute>}>
                      <Route index element={<FinanceDashboard />} />
                      <Route path="quotations" element={<FinanceQuotations />} />
                      <Route path="quotations/:id" element={<FinanceQuotationEditor />} />
                      <Route path="sales-orders" element={<FinanceSalesOrders />} />
                      <Route path="sales-orders/:id" element={<FinanceSalesOrderEditor />} />
                      <Route path="invoices" element={<FinanceInvoices />} />
                      <Route path="invoices/:id" element={<FinanceInvoiceEditor />} />
                      <Route path="payments" element={<FinancePayments />} />
                      <Route path="reports" element={<FinancialReports />} />
                      <Route path="ledger" element={<CustomerLedger />} />
                      <Route path="subscriptions" element={<FinanceSubscriptions />} />
                      <Route path="recurring" element={<FinanceRecurring />} />
                      <Route path="proforma" element={<FinanceProforma />} />
                      <Route path="credit-notes" element={<FinanceCreditNotes />} />
                      <Route path="expenses" element={<FinanceExpenses />} />
                      <Route path="tax" element={<FinanceTax />} />
                      <Route path="portal" element={<FinancePortalAdmin />} />
                      <Route path="templates" element={<FinanceTemplates />} />
                      <Route path="templates/:docType/:id" element={<FinanceTemplateBuilder />} />
                      <Route path="brands" element={<FinanceBrands />} />
                      <Route path="trash" element={<FinanceTrash />} />
                    </Route>
                    <Route path="/portal/:token" element={<PublicCustomerPortal />} />
                    <Route path="/settings/telephony" element={<ProtectedRoute path="/settings/telephony"><TelephonySettings /></ProtectedRoute>} />
                    <Route path="/lead-funnel" element={<ProtectedRoute path="/lead-funnel"><LeadFunnel /></ProtectedRoute>} />
                    <Route path="/delivery" element={<ProtectedRoute path="/delivery"><Delivery /></ProtectedRoute>} />
                    <Route path="/performance" element={<ProtectedRoute path="/performance"><Performance /></ProtectedRoute>} />
                    <Route path="/incentives" element={<ProtectedRoute path="/incentives"><Incentives /></ProtectedRoute>} />
                    <Route path="/targets" element={<ProtectedRoute path="/targets"><Targets /></ProtectedRoute>} />
                    <Route path="/templates" element={<ProtectedRoute path="/templates"><Templates /></ProtectedRoute>} />
                    <Route path="/integrations" element={<ProtectedRoute path="/integrations"><Integrations /></ProtectedRoute>} />
                    <Route path="/integration-center" element={<ProtectedRoute path="/integration-center"><IntegrationCenter /></ProtectedRoute>} />
                    <Route path="/investor" element={<ProtectedRoute path="/investor"><InvestorDashboard /></ProtectedRoute>} />
                    <Route path="/branches" element={<ProtectedRoute path="/branches"><Branches /></ProtectedRoute>} />
                    <Route path="/audit-logs" element={<ProtectedRoute path="/audit-logs"><AuditLogs /></ProtectedRoute>} />
                    <Route path="/settings" element={<ProtectedRoute path="/settings"><Settings /></ProtectedRoute>} />
                    <Route path="/billing" element={<ProtectedRoute path="/billing"><Billing /></ProtectedRoute>} />
                    <Route path="/billing/addons" element={<ProtectedRoute path="/billing/addons"><ManageAddons /></ProtectedRoute>} />
                    <Route path="/subscription" element={<ProtectedRoute path="/subscription"><TenantSubscriptionDashboard /></ProtectedRoute>} />
                    <Route path="/affiliate" element={<ProtectedRoute path="/affiliate"><AffiliateDashboard /></ProtectedRoute>} />

                    {/* Super Admin / Platform routes */}
                    <Route path="/platform-admin" element={<PlatformAdminLogin />} />
                    <Route path="/super-admin" element={<ProtectedRoute path="/super-admin" requiredRoles={['super_admin']}><SuperAdminDashboard /></ProtectedRoute>} />
                    <Route path="/super-admin/tenant-admins" element={<ProtectedRoute path="/super-admin/tenant-admins" requiredRoles={['super_admin']}><SATenantAdmins /></ProtectedRoute>} />
                    <Route path="/super-admin/subscriptions" element={<ProtectedRoute path="/super-admin/subscriptions" requiredRoles={['super_admin']}><SASubscriptions /></ProtectedRoute>} />
                    <Route path="/super-admin/pricing" element={<ProtectedRoute path="/super-admin/pricing" requiredRoles={['super_admin']}><SAPricingConfig /></ProtectedRoute>} />
                    <Route path="/super-admin/country-pricing" element={<ProtectedRoute path="/super-admin/country-pricing" requiredRoles={['super_admin']}><SACountryPricing /></ProtectedRoute>} />
                    <Route path="/super-admin/tax-rules" element={<ProtectedRoute path="/super-admin/tax-rules" requiredRoles={['super_admin']}><SATaxManager /></ProtectedRoute>} />
                    <Route path="/super-admin/revenue" element={<ProtectedRoute path="/super-admin/revenue" requiredRoles={['super_admin']}><SARevenueAnalytics /></ProtectedRoute>} />
                    <Route path="/super-admin/payment-methods" element={<ProtectedRoute path="/super-admin/payment-methods" requiredRoles={['super_admin']}><SAPaymentMethods /></ProtectedRoute>} />
                    <Route path="/super-admin/invoices" element={<ProtectedRoute path="/super-admin/invoices" requiredRoles={['super_admin']}><SAInvoiceManager /></ProtectedRoute>} />
                    <Route path="/super-admin/overrides" element={<ProtectedRoute path="/super-admin/overrides" requiredRoles={['super_admin']}><SATenantOverrides /></ProtectedRoute>} />
                    <Route path="/super-admin/system-health" element={<ProtectedRoute path="/super-admin/system-health" requiredRoles={['super_admin']}><SASystemHealth /></ProtectedRoute>} />
                    <Route path="/super-admin/error-logs" element={<ProtectedRoute path="/super-admin/error-logs" requiredRoles={['super_admin']}><SAErrorLogs /></ProtectedRoute>} />
                    <Route path="/super-admin/email" element={<ProtectedRoute path="/super-admin/email" requiredRoles={['super_admin']}><SAEmailPlatform /></ProtectedRoute>} />
                    <Route path="/super-admin/go-live" element={<ProtectedRoute path="/super-admin/go-live" requiredRoles={['super_admin']}><GoLiveChecklist /></ProtectedRoute>} />
                    <Route path="/super-admin/audit" element={<ProtectedRoute path="/super-admin/audit" requiredRoles={['super_admin']}><SASystemAudit /></ProtectedRoute>} />
                    <Route path="/super-admin/audit-logs" element={<ProtectedRoute path="/super-admin/audit-logs" requiredRoles={['super_admin']}><SAAuditLogs /></ProtectedRoute>} />
                    <Route path="/super-admin/settings" element={<ProtectedRoute path="/super-admin/settings" requiredRoles={['super_admin']}><SAPlatformSettings /></ProtectedRoute>} />
                    <Route path="/super-admin/affiliates" element={<ProtectedRoute path="/super-admin/affiliates" requiredRoles={['super_admin']}><SAAffiliateManager /></ProtectedRoute>} />
                    <Route path="/super-admin/plans" element={<ProtectedRoute path="/super-admin/plans" requiredRoles={['super_admin']}><SAPlansManager /></ProtectedRoute>} />
                    <Route path="/super-admin/modules" element={<ProtectedRoute path="/super-admin/modules" requiredRoles={['super_admin']}><SAModuleManager /></ProtectedRoute>} />
                    <Route path="/super-admin/addons" element={<ProtectedRoute path="/super-admin/addons" requiredRoles={['super_admin']}><SAAddonManager /></ProtectedRoute>} />
                    <Route path="/super-admin/super-admins" element={<ProtectedRoute path="/super-admin/super-admins" requiredRoles={['super_admin']}><SASuperAdminUsers /></ProtectedRoute>} />
                    <Route path="/system-health" element={<ProtectedRoute path="/system-health" requiredRoles={['super_admin', 'admin']}><SystemHealth /></ProtectedRoute>} />
                    <Route path="/go-live" element={<ProtectedRoute path="/go-live" requiredRoles={['super_admin', 'admin']}><GoLiveChecklist /></ProtectedRoute>} />

                    <Route path="/calling" element={<ProtectedRoute path="/calling"><DailyCallingTracker /></ProtectedRoute>} />
                    <Route path="/clients" element={<ProtectedRoute path="/clients"><Clients /></ProtectedRoute>} />
                    <Route path="/contacts" element={<ProtectedRoute path="/contacts"><Contacts /></ProtectedRoute>} />
                    <Route path="/clients" element={<ProtectedRoute path="/clients"><Clients /></ProtectedRoute>} />
                    <Route path="/lead-integrations" element={<ProtectedRoute path="/lead-integrations"><LeadIntegrations /></ProtectedRoute>} />
                    <Route path="/ai-prospects" element={<ProtectedRoute path="/ai-prospects"><AIProspects /></ProtectedRoute>} />
                    <Route path="/ai-research" element={<ProtectedRoute path="/ai-research"><AIResearch /></ProtectedRoute>} />
                    <Route path="/prospects" element={<ProtectedRoute path="/prospect-intelligence"><ProspectIntelligence /></ProtectedRoute>} />
                    <Route path="/lead-discovery" element={<ProtectedRoute path="/lead-discovery"><LeadDiscovery /></ProtectedRoute>} />
                    <Route path="/prospect-intelligence/:id" element={<ProtectedRoute path="/prospect-intelligence"><ProspectDetail /></ProtectedRoute>} />
                    <Route path="/prospects/:id" element={<ProtectedRoute path="/prospects"><ProspectDetailPage /></ProtectedRoute>} />
                    <Route path="/prospect-analytics" element={<ProtectedRoute path="/prospect-analytics"><ProspectAnalytics /></ProtectedRoute>} />
                    <Route path="/prospect-report" element={<ProtectedRoute path="/prospect-report"><ProspectReport /></ProtectedRoute>} />
                    <Route path="/tasks" element={<ProtectedRoute path="/tasks"><Tasks /></ProtectedRoute>} />
                     <Route path="/sales" element={<Navigate to="/sales/pricing-engine" replace />} />
                     <Route path="/sales/tasks" element={<ProtectedRoute path="/sales/tasks"><SalesTasks /></ProtectedRoute>} />
                     <Route path="/sales/quotation-workflow" element={<ProtectedRoute path="/sales/quotation-workflow"><QuotationWorkflowDashboard /></ProtectedRoute>} />
                    <Route path="/my-tasks" element={<ProtectedRoute path="/my-tasks"><MyTasks /></ProtectedRoute>} />
                    <Route path="/tasks/:id" element={<ProtectedRoute path="/tasks"><TaskDetail /></ProtectedRoute>} />
                    <Route path="/projects" element={<ProtectedRoute path="/projects"><Projects /></ProtectedRoute>} />
                    <Route path="/projects/:id" element={<ProtectedRoute path="/projects"><ProjectDetail /></ProtectedRoute>} />
                    <Route path="/team-workload" element={<ProtectedRoute path="/team-workload"><TeamWorkload /></ProtectedRoute>} />
                    <Route path="/time-tracking" element={<ProtectedRoute path="/time-tracking"><TimeTracking /></ProtectedRoute>} />
                    <Route path="/my-time-tracker" element={<ProtectedRoute path="/my-time-tracker"><MyTimeTracker /></ProtectedRoute>} />
                    <Route path="/documents" element={<ProtectedRoute path="/documents"><Documents /></ProtectedRoute>} />
                    <Route path="/data-capture" element={<ProtectedRoute path="/data-capture"><DataCapture /></ProtectedRoute>} />
                    <Route path="/documents" element={<ProtectedRoute path="/documents"><Documents /></ProtectedRoute>} />
                    <Route path="/documentation" element={<ProtectedRoute path="/documentation"><Documentation /></ProtectedRoute>} />
                    <Route path="/notes" element={<ProtectedRoute path="/notes"><NotesPage /></ProtectedRoute>} />
                    <Route path="/notes/:tab" element={<ProtectedRoute path="/notes"><NotesPage /></ProtectedRoute>} />
                    <Route path="/support" element={<ProtectedRoute path="/support"><Support /></ProtectedRoute>} />
                    <Route path="/profile" element={<ProtectedRoute path="/profile"><MyProfile /></ProtectedRoute>} />
                    <Route path="/privacy" element={<ProtectedRoute path="/privacy"><PrivacyDashboardPage /></ProtectedRoute>} />
                    <Route path="/compliance" element={<ProtectedRoute path="/compliance"><ComplianceDashboard /></ProtectedRoute>} />
                    <Route path="/team-directory" element={<ProtectedRoute path="/team-directory"><TeamDirectory /></ProtectedRoute>} />
                    <Route path="/automations" element={<ProtectedRoute path="/automations"><Automations /></ProtectedRoute>} />
                    <Route path="/sales/forecasting" element={<ProtectedRoute path="/sales/forecasting"><SalesForecasting /></ProtectedRoute>} />
                    <Route path="/sales/drip-sequences" element={<ProtectedRoute path="/sales/drip-sequences"><EmailDripSequences /></ProtectedRoute>} />
                    <Route path="/sales/email-performance" element={<ProtectedRoute path="/sales/email-performance"><EmailPerformanceDashboard /></ProtectedRoute>} />
                    <Route path="/billing/recurring" element={<ProtectedRoute path="/billing/recurring"><RecurringBilling /></ProtectedRoute>} />
                    <Route path="/sales/proposal-builder" element={<ProtectedRoute path="/sales/proposal-builder"><ProposalBuilderV2 /></ProtectedRoute>} />
                    <Route path="/sales/proposal-builder-legacy" element={<ProtectedRoute path="/sales/proposal-builder"><ProposalBuilder /></ProtectedRoute>} />
                    <Route path="/proposals/v2" element={<ProtectedRoute path="/sales/proposal-builder"><ProposalBuilderV2 /></ProtectedRoute>} />
                    <Route path="/proposals/v2/:id" element={<ProtectedRoute path="/sales/proposal-builder"><ProposalWizard /></ProtectedRoute>} />
                    <Route path="/sales/pricing-engine" element={<ProtectedRoute path="/sales/pricing-engine"><CostingPricingEngine /></ProtectedRoute>} />
                     <Route path="/smartquote" element={<SmartQuoteRedirect />} />
                     <Route path="/smartquote/*" element={<SmartQuoteRedirect />} />
                    <Route path="/agreements" element={<ProtectedRoute path="/agreements" requiredRoles={['admin', 'super_admin', 'tenant_admin', 'founder', 'legal']}><AgreementsDashboard /></ProtectedRoute>} />
                    <Route path="/agreements/list" element={<ProtectedRoute path="/agreements" requiredRoles={['admin', 'super_admin', 'tenant_admin', 'founder', 'legal']}><Agreements /></ProtectedRoute>} />
                    <Route path="/agreements/:id" element={<ProtectedRoute path="/agreements" requiredRoles={['admin', 'super_admin', 'tenant_admin', 'founder', 'legal']}><AgreementBuilder /></ProtectedRoute>} />
                    <Route path="/reports" element={<ProtectedRoute path="/reports"><Reports /></ProtectedRoute>} />
                    <Route path="/reports/utilization" element={<ProtectedRoute path="/reports/utilization"><UtilizationPage /></ProtectedRoute>} />
                    <Route path="/access-governance" element={<ProtectedRoute path="/access-governance"><AccessGovernance /></ProtectedRoute>} />
                    <Route path="/marketing-dashboard" element={<ProtectedRoute path="/marketing"><DigitalMarketingDashboard /></ProtectedRoute>} />
                    <Route path="/marketing" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/comms/*" element={<ProtectedRoute path="/comms"><CommunicationHub /></ProtectedRoute>} />
                    <Route path="/marketing/campaigns" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/leads" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/lead-scoring" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/lead-nurturing" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/lead-sources" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/tasks" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/calendar" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/time-tracking" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/analytics" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/reports" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/content-creator" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/content-calendar" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/trends" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/post-publisher" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/social-accounts" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/lead-forms" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/dm-dashboard" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/google-ads" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/ads-integrations" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/studio" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/studio/library" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                    <Route path="/marketing/studio/brand-kits" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                   <Route path="/marketing/studio/approvals" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                   <Route path="/marketing/meta-ads" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                   <Route path="/marketing/linkedin-ads" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                   <Route path="/marketing/microsoft-ads" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                   <Route path="/marketing/whatsapp-campaigns" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                   <Route path="/marketing/landing-pages" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                   <Route path="/marketing/audiences" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                   <Route path="/marketing/conversion-tracking" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                   <Route path="/marketing/budget-spend" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                   <Route path="/marketing/keywords" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                   <Route path="/marketing/ad-creatives" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                   <Route path="/marketing/ai-campaign-generator" element={<ProtectedRoute path="/marketing"><MarketingModule /></ProtectedRoute>} />
                   <Route path="/hr/me" element={<ProtectedRoute path="/hr"><HRSelfServicePortal /></ProtectedRoute>} />
                   <Route path="/employee-portal" element={<ProtectedRoute path="/hr"><EmployeePortal /></ProtectedRoute>} />
                   <Route path="/employee-portal/:section" element={<ProtectedRoute path="/hr"><EmployeePortal /></ProtectedRoute>} />
                   <Route path="/hr" element={<ProtectedRoute path="/hr"><HRModule /></ProtectedRoute>} />
                    <Route path="/hr/openings" element={<ProtectedRoute path="/hr"><HRModule /></ProtectedRoute>} />
                    <Route path="/hr/candidates" element={<ProtectedRoute path="/hr"><HRModule /></ProtectedRoute>} />
                   <Route path="/hr/applications" element={<ProtectedRoute path="/hr"><HRModule /></ProtectedRoute>} />
                   <Route path="/hr/submissions" element={<ProtectedRoute path="/hr"><HRModule /></ProtectedRoute>} />
                    <Route path="/hr/interviews" element={<ProtectedRoute path="/hr"><HRModule /></ProtectedRoute>} />
                    <Route path="/hr/onboarding" element={<ProtectedRoute path="/hr"><HRModule /></ProtectedRoute>} />
                    <Route path="/hr/employees" element={<ProtectedRoute path="/hr"><HRModule /></ProtectedRoute>} />
                    <Route path="/hr/offers" element={<ProtectedRoute path="/hr"><HRModule /></ProtectedRoute>} />
                    <Route path="/hr/pipeline" element={<ProtectedRoute path="/hr"><HRModule /></ProtectedRoute>} />
                    <Route path="/hr/activities" element={<ProtectedRoute path="/hr"><HRModule /></ProtectedRoute>} />
                    <Route path="/hr/reports" element={<ProtectedRoute path="/hr"><HRModule /></ProtectedRoute>} />
                   <Route path="/hr/archive" element={<ProtectedRoute path="/hr"><HRModule /></ProtectedRoute>} />
                   <Route path="/hr/operations" element={<ProtectedRoute path="/hr"><HRModule /></ProtectedRoute>} />
                   <Route path="/hr/recruitment" element={<ProtectedRoute path="/hr"><HRModule /></ProtectedRoute>} />
                   <Route path="/hr/analytics" element={<ProtectedRoute path="/hr"><HRModule /></ProtectedRoute>} />

                    <Route path="/purchase" element={<ProtectedRoute path="/purchase"><PurchaseModule /></ProtectedRoute>} />
                    <Route path="/purchase/requests" element={<ProtectedRoute path="/purchase"><PurchaseModule /></ProtectedRoute>} />
                    <Route path="/purchase/orders" element={<ProtectedRoute path="/purchase"><PurchaseModule /></ProtectedRoute>} />
                    <Route path="/purchase/vendors" element={<ProtectedRoute path="/purchase"><PurchaseModule /></ProtectedRoute>} />
                    <Route path="/purchase/grn" element={<ProtectedRoute path="/purchase"><PurchaseModule /></ProtectedRoute>} />
                    <Route path="/purchase/payments" element={<ProtectedRoute path="/purchase"><PurchaseModule /></ProtectedRoute>} />
                    <Route path="/purchase/budget" element={<ProtectedRoute path="/purchase"><PurchaseModule /></ProtectedRoute>} />
                    <Route path="/purchase/inventory" element={<ProtectedRoute path="/purchase"><PurchaseModule /></ProtectedRoute>} />
                    <Route path="/purchase/tasks" element={<ProtectedRoute path="/purchase"><PurchaseModule /></ProtectedRoute>} />
                    <Route path="/purchase/time-tracking" element={<ProtectedRoute path="/purchase"><PurchaseModule /></ProtectedRoute>} />

                    {/* IT & Assets */}
                    <Route path="/it-dashboard" element={<ProtectedRoute path="/it-dashboard"><ITAssetsDashboard /></ProtectedRoute>} />
                    <Route path="/assets" element={<ProtectedRoute path="/assets"><AssetManagement /></ProtectedRoute>} />
                    <Route path="/assets/:id" element={<ProtectedRoute path="/assets"><AssetDetail /></ProtectedRoute>} />
                    <Route path="/amc" element={<ProtectedRoute path="/amc"><AMCManagement /></ProtectedRoute>} />
                    <Route path="/it-operations" element={<ProtectedRoute path="/it-operations"><ITOperations /></ProtectedRoute>} />
                    <Route path="/visit-management" element={<ProtectedRoute path="/visit-management"><VisitManagement /></ProtectedRoute>} />

                    {/* ITSM module — Stage 1 stubs */}
                    <Route path="/itsm/engineer/dashboard" element={<ProtectedRoute path="/itsm/engineer/dashboard"><ItsmStubs.EngineerDashboardPage /></ProtectedRoute>} />
                    <Route path="/itsm/support/dashboard" element={<ProtectedRoute path="/itsm/support/dashboard"><ItsmStubs.SupportDeskDashboard /></ProtectedRoute>} />
                    <Route path="/itsm/support/tickets" element={<ProtectedRoute path="/itsm/support/tickets"><ItsmStubs.TicketsPage /></ProtectedRoute>} />
                    <Route path="/itsm/support/tickets/:id" element={<ProtectedRoute path="/itsm/support/tickets"><ItsmStubs.TicketDetailPage /></ProtectedRoute>} />
                    <Route path="/itsm/support/sla" element={<ProtectedRoute path="/itsm/support/sla"><ItsmStubs.SlaEscalationsPage /></ProtectedRoute>} />
                    <Route path="/itsm/support/knowledge-base" element={<ProtectedRoute path="/itsm/support/knowledge-base"><ItsmStubs.KnowledgeBasePage /></ProtectedRoute>} />
                    <Route path="/itsm/support/announcements" element={<ProtectedRoute path="/itsm/support/announcements"><ItsmStubs.AnnouncementsPage /></ProtectedRoute>} />
                    <Route path="/itsm/assets/allocation" element={<ProtectedRoute path="/itsm/assets/allocation"><ItsmStubs.AssetAllocationPage /></ProtectedRoute>} />
                    <Route path="/itsm/assets/inventory" element={<ProtectedRoute path="/itsm/assets/inventory"><ItsmStubs.InventoryPage /></ProtectedRoute>} />
                    <Route path="/itsm/assets/procurement" element={<ProtectedRoute path="/itsm/assets/procurement"><ItsmStubs.ProcurementRequestsPage /></ProtectedRoute>} />
                    <Route path="/itsm/monitoring/alerts" element={<ProtectedRoute path="/itsm/monitoring/alerts"><ItsmStubs.AlertsPage /></ProtectedRoute>} />
                    <Route path="/itsm/monitoring/incidents" element={<ProtectedRoute path="/itsm/monitoring/incidents"><ItsmStubs.IncidentLogsPage /></ProtectedRoute>} />
                    <Route path="/itsm/monitoring/server-health" element={<ProtectedRoute path="/itsm/monitoring/server-health"><ItsmStubs.ServerHealthPage /></ProtectedRoute>} />
                    <Route path="/itsm/service/catalog" element={<ProtectedRoute path="/itsm/service/catalog"><ItsmStubs.ServiceCatalogPage /></ProtectedRoute>} />
                    <Route path="/itsm/service/changes" element={<ProtectedRoute path="/itsm/service/changes"><ItsmStubs.ChangeRequestsPage /></ProtectedRoute>} />
                    <Route path="/itsm/service/problems" element={<ProtectedRoute path="/itsm/service/problems"><ItsmStubs.ProblemManagementPage /></ProtectedRoute>} />
                    <Route path="/itsm/service/change-calendar" element={<ProtectedRoute path="/itsm/service/changes"><ItsmStubs.ChangeCalendarPage /></ProtectedRoute>} />
                    <Route path="/itsm/known-errors" element={<ProtectedRoute path="/itsm/service/problems"><ItsmStubs.KnownErrorsPage /></ProtectedRoute>} />
                    <Route path="/itsm/releases" element={<ProtectedRoute path="/itsm/service/changes"><ItsmStubs.ReleasesPage /></ProtectedRoute>} />
                    <Route path="/itsm/releases/:id" element={<ProtectedRoute path="/itsm/service/changes"><ItsmStubs.ReleaseDetailPage /></ProtectedRoute>} />
                    <Route path="/itsm/reports/change-problem" element={<ProtectedRoute path="/itsm/service/changes"><ItsmStubs.ChangeProblemReportsPage /></ProtectedRoute>} />
                    <Route path="/itsm/service/maintenance" element={<ProtectedRoute path="/itsm/service/maintenance"><ItsmStubs.MaintenanceSchedulePage /></ProtectedRoute>} />
                    <Route path="/itsm/reports" element={<ProtectedRoute path="/itsm/analytics/tickets"><ItsmStubs.ReportsHubPage /></ProtectedRoute>} />
                    <Route path="/itsm/analytics/tickets" element={<ProtectedRoute path="/itsm/analytics/tickets"><ItsmStubs.TicketReportsPage /></ProtectedRoute>} />
                    <Route path="/itsm/analytics/sla" element={<ProtectedRoute path="/itsm/analytics/sla"><ItsmStubs.SlaPerformancePage /></ProtectedRoute>} />
                    <Route path="/itsm/analytics/engineers" element={<ProtectedRoute path="/itsm/analytics/engineers"><ItsmStubs.EngineerProductivityPage /></ProtectedRoute>} />
                    <Route path="/itsm/analytics/assets" element={<ProtectedRoute path="/itsm/analytics/assets"><ItsmStubs.AssetReportsPage /></ProtectedRoute>} />
                    <Route path="/itsm/analytics/attendance" element={<ProtectedRoute path="/itsm/analytics/engineers"><AttendanceReports /></ProtectedRoute>} />
                    <Route path="/itsm/field/my-visits" element={<ProtectedRoute path="/itsm/field/my-visits"><ItsmStubs.MyVisitsPage /></ProtectedRoute>} />
                    <Route path="/my-visits" element={<ProtectedRoute path="/my-visits"><ItsmStubs.MyVisitsPage /></ProtectedRoute>} />

                    {/* Performance Appraisal */}
                    <Route path="/hr/appraisals" element={<ProtectedRoute path="/hr/appraisals"><AppraisalCycles /></ProtectedRoute>} />
                    <Route path="/hr/appraisals/cycles/:cycleId" element={<ProtectedRoute path="/hr/appraisals"><AppraisalCycleDetail /></ProtectedRoute>} />
                    <Route path="/hr/appraisals/:id" element={<ProtectedRoute path="/hr/appraisals/:id"><AppraisalDetail /></ProtectedRoute>} />
                    <Route path="/my-appraisals" element={<ProtectedRoute path="/my-appraisals"><MyAppraisals /></ProtectedRoute>} />
                    <Route path="/team-appraisals" element={<ProtectedRoute path="/team-appraisals"><TeamAppraisals /></ProtectedRoute>} />
                    <Route path="/hr/appraisals/analytics" element={<ProtectedRoute path="/hr/appraisals"><AppraisalAnalytics /></ProtectedRoute>} />
                    <Route path="/hr/succession" element={<ProtectedRoute path="/hr/appraisals"><SuccessionPlanning /></ProtectedRoute>} />


                    <Route path="/itsm/cmdb" element={<ProtectedRoute path="/itsm/cmdb"><ItsmStubs.CmdbPage /></ProtectedRoute>} />
                    <Route path="/itsm/cmdb/:id" element={<ProtectedRoute path="/itsm/cmdb"><ItsmStubs.CmdbDetailPage /></ProtectedRoute>} />
                    <Route path="/itsm/admin/categories" element={<ProtectedRoute path="/itsm/admin/categories"><ItsmStubs.CategoryManagementPage /></ProtectedRoute>} />
                    <Route path="/itsm/admin/branding" element={<ProtectedRoute path="/itsm/admin/branding"><ItsmStubs.BrandingAdminPage /></ProtectedRoute>} />
                    <Route path="/itsm/admin/notifications" element={<ProtectedRoute path="/itsm/admin/notifications"><ItsmStubs.NotificationCenterPage /></ProtectedRoute>} />
                    <Route path="/itsm/admin/companies" element={<ProtectedRoute path="/itsm/admin/companies"><CompaniesAdmin /></ProtectedRoute>} />
                    <Route path="/itsm/admin/companies/:id" element={<ProtectedRoute path="/itsm/admin/companies"><CompanyAdminDetail /></ProtectedRoute>} />

                    <Route path="/itsm/analytics/categories" element={<ProtectedRoute path="/itsm/analytics/categories"><ItsmStubs.CategoryReportsPage /></ProtectedRoute>} />

                    <Route path="/delivery-management" element={<ProtectedRoute path="/delivery-management"><DeliveryManagement /></ProtectedRoute>} />

                    {/* Founder routes */}
                    <Route path="/founder" element={<ProtectedRoute path="/founder" requiredRoles={['founder', 'admin', 'tenant_admin']}><FounderDashboard /></ProtectedRoute>} />
                    <Route path="/founder/team" element={<ProtectedRoute path="/founder/team" requiredRoles={['founder', 'admin', 'tenant_admin']}><FounderTeam /></ProtectedRoute>} />
                    <Route path="/founder/targets" element={<ProtectedRoute path="/founder/targets" requiredRoles={['founder', 'admin', 'tenant_admin']}><FounderTargets /></ProtectedRoute>} />

                    {/* Client portal — no guard needed, uses ClientContext auth */}
                    <Route path="/client/login" element={<ClientLogin />} />
                    <Route path="/client/dashboard" element={<ClientDashboard />} />
                    <Route path="/client/submit-details" element={<ClientSubmitDetails />} />
                    <Route path="/client/accept/:token" element={<ClientAcceptQuotation />} />

                    {/* Public agreement viewer (token-based, no auth) */}
                    <Route path="/agreement/view/:token" element={<PublicAgreementView />} />
                    <Route path="/p/proposal/:token" element={<ProposalPortalView />} />

                    {/* Technician Mobile PWA */}
                    <Route path="/m" element={<ProtectedRoute path="/m"><MobileShell /></ProtectedRoute>}>
                      <Route index element={<Navigate to="/m/dashboard" replace />} />
                      <Route path="dashboard" element={<MDashboard />} />
                      <Route path="tickets" element={<MTickets />} />
                      <Route path="tickets/new" element={<MNewTicket />} />
                      <Route path="tickets/:id" element={<MTicketDetail />} />
                      <Route path="visits" element={<MVisits />} />
                      <Route path="visits/:id" element={<MVisitDetail />} />
                      <Route path="scan" element={<MScan />} />
                      <Route path="approvals" element={<MApprovals />} />
                      <Route path="kb" element={<MKB />} />
                      <Route path="chat" element={<MChat />} />
                      <Route path="me" element={<MMe />} />
                      <Route path="alerts" element={<MAlerts />} />
                      <Route path="biometric" element={<MBiometric />} />
                      <Route path="push" element={<MPushSettings />} />
                    </Route>

                    <Route path="*" element={<NotFound />} />
                  </Routes>
                  </Suspense>
                  {/* ChatPanel is rendered inside MainLayout header (auth-only) */}
                  <AICommandBar />
                  <OfflineStatusIndicator />
                  <CookieConsentBanner />
                  
                  </ConsentGate>
                </BrowserRouter>
              </TooltipProvider>
            </GlobalSearchProvider>
              </BrandProvider>
            </TenantProvider>
        </ClientProvider>
      </AppModeProvider>
    </ThemeProvider>
  </AuthProvider>
</QueryClientProvider>
);

export default App;
