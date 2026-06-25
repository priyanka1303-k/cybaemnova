import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useAccessControl } from '@/hooks/useAccessControl';
import { useAIAccessControl } from '@/hooks/useAIAccessControl';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';

// Maps route paths to the moduleKey used in the sidebar's isItemVisible logic
const routeModuleMap: Record<string, string> = {
  '/leads': 'leads',
  '/closures': 'deals',
  '/delivery': 'delivery',
  '/performance': 'targets',
  '/incentives': 'incentives',
  '/templates': 'settings',
  '/integrations': 'integrations',
  '/integration-center': 'integrations',
  '/investor': 'board_dashboard',
  '/branches': 'settings',
  '/audit-logs': 'audit_logs',
  '/settings': 'settings',
  '/billing': 'settings',
  '/billing/addons': 'settings',
  '/billing/recurring': 'settings',
  '/finance': 'finance',
  '/subscription': 'settings',
  '/calling': 'calling_tracker',
  '/clients': 'clients',
  '/lead-integrations': 'leads',
  '/ai-prospects': 'ai_insights',
  '/ai-research': 'ai_insights',
  '/prospect-intelligence': 'calling_tracker',
  '/prospects': 'calling_tracker',
  '/prospect-analytics': 'calling_tracker',
  '/tasks': 'delivery',
  '/sales/tasks': 'leads',
  '/sales/quotation-workflow': 'leads',
  '/sales/forecasting': 'targets',
  '/sales/drip-sequences': 'leads',
  '/sales/proposal-builder': 'leads',
  '/projects': 'delivery',
  '/time-tracking': 'dashboard',
  '/documents': 'settings',
  '/support': 'settings',
  '/reports': 'dashboard',
  '/reports/utilization': 'delivery',
  '/access-governance': 'settings',
  '/automations': 'settings',
  '/marketing': 'marketing',
  '/marketing-dashboard': 'marketing',
  '/hr': 'hr',
  '/hr/appraisals': 'hr',
  '/hr/appraisals/analytics': 'hr',
  '/hr/appraisals/:id': 'dashboard',
  '/hr/succession': 'hr',
  '/my-appraisals': 'dashboard',
  '/team-appraisals': 'dashboard',
  '/purchase': 'purchase',
  '/it-dashboard': 'settings',
  '/assets': 'settings',
  '/amc': 'settings',
  '/it-operations': 'settings',
  '/delivery-management': 'delivery',
  '/documentation': 'leads',
};

// Roles that have access to specific departmental routes
const departmentRoles: Record<string, string[]> = {
  hr: ['admin', 'tenant_admin', 'founder', 'super_admin', 'hr_executive', 'hr_manager', 'auditor'],
  purchase: ['admin', 'tenant_admin', 'founder', 'purchase_manager', 'purchase_executive'],
  marketing: ['admin', 'tenant_admin', 'founder', 'digital_marketing', 'marketing_manager'],
  finance: ['admin', 'tenant_admin', 'founder', 'finance', 'finance_manager', 'accounts_executive', 'sales_manager'],
  itsm: ['admin', 'tenant_admin', 'founder', 'super_admin', 'support_itsm', 'support_engineer', 'technical_engineer', 'field_engineer', 'it_manager', 'operations_manager', 'itsm_team_lead', 'itsm_system_admin'],
};

// Admin/management roles that get full access
const fullAccessRoles = ['admin', 'tenant_admin', 'founder', 'super_admin'];

// Routes accessible to everyone who is logged in (no module restriction)
// `/contacts` (Relationship Hub) is universal — sidebar handles role visibility, RLS handles tenant data scoping
const universalRoutes = [
  '/dashboard', '/profile', '/privacy', '/compliance', '/team-directory',
  '/my-tasks', '/my-time-tracker', '/notifications', '/contacts',
];

// Default nav paths per role — mirrors Sidebar's defaultNavByRole
const defaultNavByRole: Record<string, string[]> = {
  admin: ['all'],
  tenant_admin: ['all'],
  founder: ['all'],
  super_admin: ['all'],
  branch_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/prospect-intelligence', '/calling', '/calls', '/leads', '/closures', '/delivery', '/projects', '/tasks', '/time-tracking', '/reports/utilization', '/performance', '/incentives', '/team-directory'],
  delivery: ['/dashboard', '/my-tasks', '/my-time-tracker', '/delivery', '/delivery-management', '/projects', '/tasks', '/time-tracking', '/reports/utilization', '/team-directory'],
  delivery_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/delivery', '/delivery-management', '/projects', '/tasks', '/time-tracking', '/reports/utilization', '/team-directory', '/documents'],
  sales_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/prospect-intelligence', '/calling', '/calls', '/leads', '/closures', '/sales/tasks', '/sales/quotation-workflow', '/sales/proposal-builder', '/tasks', '/time-tracking', '/team-directory', '/incentives', '/performance', '/visit-management'],
  sales_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/prospect-intelligence', '/calling', '/calls', '/leads', '/closures', '/sales/tasks', '/sales/quotation-workflow', '/sales/proposal-builder', '/sales/forecasting', '/tasks', '/time-tracking', '/reports/utilization', '/performance', '/incentives', '/team-directory', '/finance', '/finance/quotations', '/finance/sales-orders', '/finance/invoices', '/finance/payments', '/finance/reports', '/finance/ledger', '/finance/subscriptions', '/finance/recurring', '/finance/proforma', '/finance/credit-notes', '/finance/expenses', '/finance/tax', '/finance/portal'],
  client: ['/dashboard'],
  lead_partner: ['/dashboard', '/my-tasks', '/my-time-tracker', '/leads', '/prospect-intelligence', '/calling'],
  project_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/projects', '/tasks', '/time-tracking', '/delivery', '/delivery-management', '/reports/utilization', '/clients', '/team-directory', '/documents', '/support'],
  technical_engineer: ['/dashboard', '/my-tasks', '/my-time-tracker', '/projects', '/tasks', '/time-tracking', '/delivery', '/delivery-management', '/reports/utilization', '/team-directory', '/support', '/assets', '/amc', '/it-operations', '/visit-management', '/itsm/engineer/dashboard', '/itsm/support/dashboard', '/itsm/support/tickets', '/itsm/support/sla', '/itsm/support/knowledge-base', '/itsm/support/announcements', '/itsm/assets/allocation', '/itsm/assets/inventory', '/itsm/assets/procurement', '/itsm/monitoring/alerts', '/itsm/monitoring/incidents', '/itsm/monitoring/server-health', '/itsm/service/catalog', '/itsm/service/changes', '/itsm/service/problems', '/itsm/service/maintenance', '/itsm/analytics/tickets', '/itsm/analytics/sla', '/itsm/analytics/engineers', '/itsm/analytics/assets', '/itsm/field/my-visits'],
  finance: ['/dashboard', '/my-tasks', '/my-time-tracker', '/closures', '/incentives', '/clients', '/reports', '/team-directory', '/billing', '/sales/quotation-workflow', '/finance', '/finance/quotations', '/finance/sales-orders', '/finance/invoices', '/finance/payments', '/finance/reports', '/finance/ledger', '/finance/subscriptions', '/finance/recurring', '/finance/proforma', '/finance/credit-notes', '/finance/expenses', '/finance/tax', '/finance/portal'],
  finance_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/closures', '/incentives', '/clients', '/reports', '/team-directory', '/billing', '/sales/quotation-workflow', '/finance', '/finance/quotations', '/finance/sales-orders', '/finance/invoices', '/finance/payments', '/finance/reports', '/finance/ledger', '/finance/subscriptions', '/finance/recurring', '/finance/proforma', '/finance/credit-notes', '/finance/expenses', '/finance/tax', '/finance/portal'],
  accounts_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/closures', '/incentives', '/clients', '/team-directory', '/billing', '/sales/quotation-workflow', '/finance', '/finance/quotations', '/finance/sales-orders', '/finance/invoices', '/finance/payments', '/finance/reports', '/finance/ledger', '/finance/subscriptions', '/finance/recurring', '/finance/proforma', '/finance/credit-notes', '/finance/expenses', '/finance/tax', '/finance/portal'],
  digital_marketing: ['/dashboard', '/my-tasks', '/my-time-tracker', '/leads', '/prospect-intelligence', '/marketing', '/marketing/campaigns', '/marketing/leads', '/marketing/lead-scoring', '/marketing/lead-nurturing', '/marketing/lead-sources', '/marketing/tasks', '/marketing/time-tracking', '/marketing/analytics', '/marketing/reports', '/reports', '/team-directory', '/ai-prospects'],
  marketing_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/leads', '/prospect-intelligence', '/marketing', '/marketing/campaigns', '/marketing/leads', '/marketing/lead-scoring', '/marketing/lead-nurturing', '/marketing/lead-sources', '/marketing/tasks', '/marketing/time-tracking', '/marketing/analytics', '/marketing/reports', '/reports', '/team-directory', '/ai-prospects'],
  support_itsm: ['/dashboard', '/my-tasks', '/my-time-tracker', '/support', '/tasks', '/clients', '/delivery', '/delivery-management', '/projects', '/team-directory', '/it-dashboard', '/assets', '/amc', '/it-operations'],
  hr_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/hr', '/hr/openings', '/hr/candidates', '/hr/interviews', '/hr/offers', '/hr/onboarding', '/hr/employees', '/hr/pipeline', '/hr/activities', '/hr/archive', '/time-tracking', '/team-directory'],
  purchase_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/purchase', '/purchase/requests', '/purchase/orders', '/purchase/vendors', '/purchase/tasks', '/purchase/time-tracking', '/time-tracking', '/team-directory'],
  purchase_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/purchase', '/purchase/requests', '/purchase/orders', '/purchase/vendors', '/purchase/tasks', '/purchase/time-tracking', '/time-tracking', '/team-directory'],
  operations_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/projects', '/tasks', '/time-tracking', '/delivery', '/delivery-management', '/team-directory'],
  operations_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/tasks', '/time-tracking', '/delivery-management', '/team-directory'],
  data_uploader: ['/dashboard', '/data-capture', '/profile'],
  reviewer_360: ['/dashboard', '/my-appraisals', '/profile', '/notifications'],
  auditor: ['/dashboard', '/profile', '/hr/appraisals', '/hr/appraisals/analytics', '/my-appraisals', '/audit-logs', '/notifications'],
};

// Relationship Hub (/contacts) — accessible to ALL sales roles within tenant
['sales_executive', 'sales_manager', 'branch_manager', 'lead_partner', 'n'].forEach((roleKey) => {
  if (defaultNavByRole[roleKey] && !defaultNavByRole[roleKey].includes('/contacts')) {
    defaultNavByRole[roleKey].push('/contacts');
  }
});

// /my-visits — every internal role (except external clients/partners) can reach their own visits
Object.keys(defaultNavByRole).forEach((roleKey) => {
  if (roleKey === 'client' || roleKey === 'lead_partner' || roleKey === 'data_uploader') return;
  if (!defaultNavByRole[roleKey].includes('/my-visits')) {
    defaultNavByRole[roleKey].push('/my-visits');
  }
});

interface ProtectedRouteProps {
  children: React.ReactNode;
  path: string;
  requiredRoles?: string[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, path, requiredRoles }) => {
  const { user, role, roles: authRoles, loading } = useAuth();
  const { hasModuleAccess, isLoading: accessLoading, roles: accessRoles, moduleAccess } = useAccessControl();
  const { hasAIProspectingAccess, hasAIResearchAccess } = useAIAccessControl();
  const { hasModuleAccess: hasPlanModuleAccess } = useFeatureAccess();
  const location = useLocation();

  const basePath = path.split('/')[1]; // e.g., 'hr', 'purchase', 'marketing', 'itsm'
  const deptRoles = departmentRoles[basePath];

  // Friendly loader (instead of pure blank) while auth + roles hydrate.
  // Especially important for departmental paths like /itsm/* where users
  // were previously seeing a completely empty screen during hydration.
  const Loader = () => (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-muted-foreground">
      <div className="h-8 w-8 rounded-full border-2 border-muted-foreground/30 border-t-transparent animate-spin" />
      <div className="text-xs">Checking access…</div>
    </div>
  );

  // Still loading auth session
  if (loading) return <Loader />;

  // Not logged in → redirect to auth, preserving where the user was trying to go
  if (!user) return <Navigate to="/auth" replace state={{ from: location }} />;

  // Wait for roles to hydrate before guarding role-restricted routes.
  if (!role && authRoles.length === 0) return <Loader />;

  // Universal routes — always accessible when logged in
  if (universalRoutes.includes(path)) return <>{children}</>;

  const allUserRoles = authRoles.length > 0 ? authRoles : (role ? [role] : []);

  // Full access roles
  if (allUserRoles.some(r => fullAccessRoles.includes(r))) return <>{children}</>;

  // Required roles check (for super-admin, founder routes)
  if (requiredRoles && requiredRoles.length > 0) {
    if (!allUserRoles.some(r => requiredRoles.includes(r))) {
      return <Navigate to="/dashboard" replace />;
    }
    return <>{children}</>;
  }

  // AI-specific route checks
  if (path === '/ai-research' && !hasAIResearchAccess()) return <Navigate to="/dashboard" replace />;
  if (path === '/ai-prospects' && !hasAIProspectingAccess()) return <Navigate to="/dashboard" replace />;

  // Department-specific checks (hr, purchase, marketing, finance, itsm)
  if (deptRoles) {
    if (!allUserRoles.some(r => deptRoles.includes(r))) {
      // Clear any stale workspace pointer so the user doesn't get bounced back
      try {
        if (user?.id) {
          const stored = localStorage.getItem(`workspace.current.${user.id}`);
          if (stored === basePath) localStorage.removeItem(`workspace.current.${user.id}`);
        }
      } catch {}
      return <Navigate to="/dashboard" replace />;
    }
    return <>{children}</>;
  }

  // Check module access via access control system
  const moduleKey = routeModuleMap[path];

  // While access control data is still loading, don't redirect — wait.
  // Otherwise a page refresh on a protected route briefly sees empty access
  // data and incorrectly bounces the user to /dashboard.
  if (moduleKey && accessLoading) {
    return null;
  }

  if (moduleKey) {
    if (hasPlanModuleAccess(moduleKey) || hasModuleAccess(moduleKey)) {
      return <>{children}</>;
    }
    // If the role has no module permissions configured at all, fall through
    // to the defaultNavByRole whitelist below instead of blocking forever.
  }

  // Fallback: check against default role nav paths
  const mergedPaths = new Set<string>();
  allUserRoles.forEach(r => {
    const paths = defaultNavByRole[r as string];
    if (paths) {
      if (paths[0] === 'all') {
        mergedPaths.add(path); // grant access
      } else {
        paths.forEach(p => mergedPaths.add(p));
      }
    }
  });

  // Also match sub-paths (e.g., /prospects/123 matches /prospects)
  const hasAccess = mergedPaths.has(path) || 
    Array.from(mergedPaths).some(p => path.startsWith(p + '/'));

  if (!hasAccess) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
