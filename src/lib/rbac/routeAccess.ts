/**
 * Canonical RBAC route configuration — Phase 5 consolidation.
 *
 * Single source of truth for:
 *   - route → moduleKey mapping (consumed by ProtectedRoute + Sidebar)
 *   - department → role allow-lists (hr, purchase, marketing, finance, itsm)
 *   - full-access role list
 *   - universal (logged-in only) routes
 *   - per-role default nav whitelists
 *
 * Historically these tables were duplicated across ProtectedRoute.tsx and
 * Sidebar.tsx. Both should now import from here.
 */

export const ROUTE_MODULE_MAP: Record<string, string> = {
  '/leads': 'leads',
  '/meetings': 'leads',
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
  '/smartquote': 'leads',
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
  '/comms': 'marketing',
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

export const DEPARTMENT_ROLES: Record<string, string[]> = {
  hr: ['admin', 'tenant_admin', 'founder', 'super_admin', 'hr_executive', 'hr_manager', 'auditor'],
  purchase: ['admin', 'tenant_admin', 'founder', 'purchase_manager', 'purchase_executive'],
  marketing: ['admin', 'tenant_admin', 'founder', 'digital_marketing', 'marketing_manager'],
  finance: ['admin', 'tenant_admin', 'founder', 'finance', 'finance_manager', 'accounts_executive', 'sales_manager'],
  itsm: ['admin', 'tenant_admin', 'founder', 'super_admin', 'support_itsm', 'support_engineer', 'technical_engineer', 'field_engineer', 'it_manager', 'operations_manager', 'itsm_team_lead', 'itsm_system_admin'],
  comms: ['admin', 'tenant_admin', 'founder', 'super_admin', 'marketing_manager', 'digital_marketing', 'sales_manager', 'sales_executive', 'delivery_manager', 'delivery', 'branch_manager'],
};

export const FULL_ACCESS_ROLES = ['admin', 'tenant_admin', 'founder', 'super_admin'];

export const UNIVERSAL_ROUTES = [
  '/dashboard', '/profile', '/privacy', '/compliance', '/team-directory',
  '/my-tasks', '/my-time-tracker', '/notifications', '/contacts', '/smartquote',
  '/meetings',
];

export const DEFAULT_NAV_BY_ROLE: Record<string, string[]> = {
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
  lead_partner: ['/dashboard', '/leads'],
  project_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/projects', '/tasks', '/time-tracking', '/delivery', '/delivery-management', '/reports/utilization', '/clients', '/team-directory', '/documents', '/support'],
  technical_engineer: ['/dashboard', '/my-tasks', '/my-time-tracker', '/projects', '/tasks', '/time-tracking', '/delivery', '/delivery-management', '/reports/utilization', '/team-directory', '/support', '/assets', '/amc', '/it-operations', '/visit-management', '/itsm/engineer/dashboard', '/itsm/support/dashboard', '/itsm/support/tickets', '/itsm/support/sla', '/itsm/support/knowledge-base', '/itsm/support/announcements', '/itsm/assets/allocation', '/itsm/assets/inventory', '/itsm/assets/procurement', '/itsm/monitoring/alerts', '/itsm/monitoring/incidents', '/itsm/monitoring/server-health', '/itsm/service/catalog', '/itsm/service/changes', '/itsm/service/problems', '/itsm/service/maintenance', '/itsm/analytics/tickets', '/itsm/analytics/sla', '/itsm/analytics/engineers', '/itsm/analytics/assets', '/itsm/field/my-visits'],
  finance: ['/dashboard', '/my-tasks', '/my-time-tracker', '/closures', '/incentives', '/clients', '/reports', '/team-directory', '/billing', '/sales/quotation-workflow', '/finance', '/finance/quotations', '/finance/sales-orders', '/finance/invoices', '/finance/payments', '/finance/reports', '/finance/ledger', '/finance/subscriptions', '/finance/recurring', '/finance/proforma', '/finance/credit-notes', '/finance/expenses', '/finance/tax', '/finance/portal'],
  finance_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/closures', '/incentives', '/clients', '/reports', '/team-directory', '/billing', '/sales/quotation-workflow', '/finance', '/finance/quotations', '/finance/sales-orders', '/finance/invoices', '/finance/payments', '/finance/reports', '/finance/ledger', '/finance/subscriptions', '/finance/recurring', '/finance/proforma', '/finance/credit-notes', '/finance/expenses', '/finance/tax', '/finance/portal'],
  accounts_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/closures', '/incentives', '/clients', '/team-directory', '/billing', '/sales/quotation-workflow', '/finance', '/finance/quotations', '/finance/sales-orders', '/finance/invoices', '/finance/payments', '/finance/reports', '/finance/ledger', '/finance/subscriptions', '/finance/recurring', '/finance/proforma', '/finance/credit-notes', '/finance/expenses', '/finance/tax', '/finance/portal'],
  digital_marketing: ['/dashboard', '/my-tasks', '/my-time-tracker', '/leads', '/prospect-intelligence', '/marketing', '/marketing/campaigns', '/marketing/leads', '/marketing/lead-scoring', '/marketing/lead-nurturing', '/marketing/lead-sources', '/marketing/tasks', '/marketing/calendar', '/marketing/time-tracking', '/marketing/analytics', '/marketing/reports', '/reports', '/team-directory', '/ai-prospects'],
  marketing_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/leads', '/prospect-intelligence', '/marketing', '/marketing/campaigns', '/marketing/leads', '/marketing/lead-scoring', '/marketing/lead-nurturing', '/marketing/lead-sources', '/marketing/tasks', '/marketing/calendar', '/marketing/time-tracking', '/marketing/analytics', '/marketing/reports', '/reports', '/team-directory', '/ai-prospects'],
  support_itsm: ['/dashboard', '/my-tasks', '/my-time-tracker', '/support', '/tasks', '/clients', '/delivery', '/delivery-management', '/projects', '/team-directory', '/it-dashboard', '/assets', '/amc', '/it-operations'],
  hr_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/hr', '/hr/openings', '/hr/candidates', '/hr/interviews', '/hr/offers', '/hr/onboarding', '/hr/employees', '/hr/pipeline', '/hr/activities', '/hr/archive', '/time-tracking', '/team-directory'],
  purchase_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/purchase', '/purchase/requests', '/purchase/orders', '/purchase/vendors', '/purchase/tasks', '/purchase/time-tracking', '/time-tracking', '/team-directory'],
  purchase_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/purchase', '/purchase/requests', '/purchase/orders', '/purchase/vendors', '/purchase/tasks', '/purchase/time-tracking', '/time-tracking', '/team-directory'],
  operations_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/projects', '/tasks', '/time-tracking', '/delivery', '/delivery-management', '/team-directory'],
  // IT Manager — full ITSM access including customer company administration
  it_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/team-directory', '/clients', '/contacts', '/assets', '/amc', '/it-operations', '/visit-management', '/itsm/engineer/dashboard', '/itsm/support/dashboard', '/itsm/support/tickets', '/itsm/support/sla', '/itsm/support/knowledge-base', '/itsm/support/announcements', '/itsm/assets/allocation', '/itsm/assets/inventory', '/itsm/assets/procurement', '/itsm/monitoring/alerts', '/itsm/monitoring/incidents', '/itsm/monitoring/server-health', '/itsm/service/catalog', '/itsm/service/changes', '/itsm/service/problems', '/itsm/service/maintenance', '/itsm/reports', '/itsm/analytics/tickets', '/itsm/analytics/sla', '/itsm/analytics/engineers', '/itsm/analytics/assets', '/itsm/analytics/categories', '/itsm/admin/categories', '/itsm/admin/companies', '/itsm/admin/branding', '/itsm/admin/notifications', '/itsm/known-errors', '/itsm/service/change-calendar', '/itsm/releases', '/itsm/reports/change-problem', '/itsm/field/my-visits'],
  // ITSM Team Lead — edit/assign tickets, manage customer companies (no destructive admin surfaces)
  itsm_team_lead: ['/dashboard', '/my-tasks', '/my-time-tracker', '/team-directory', '/clients', '/contacts', '/assets', '/amc', '/it-operations', '/visit-management', '/itsm/engineer/dashboard', '/itsm/support/dashboard', '/itsm/support/tickets', '/itsm/support/sla', '/itsm/support/knowledge-base', '/itsm/support/announcements', '/itsm/assets/allocation', '/itsm/assets/inventory', '/itsm/assets/procurement', '/itsm/monitoring/alerts', '/itsm/monitoring/incidents', '/itsm/service/catalog', '/itsm/service/changes', '/itsm/service/problems', '/itsm/service/maintenance', '/itsm/reports', '/itsm/analytics/tickets', '/itsm/analytics/sla', '/itsm/analytics/engineers', '/itsm/analytics/assets', '/itsm/analytics/categories', '/itsm/admin/categories', '/itsm/admin/companies', '/itsm/known-errors', '/itsm/service/change-calendar', '/itsm/field/my-visits'],
  operations_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/tasks', '/time-tracking', '/delivery-management', '/team-directory'],
  data_uploader: ['/dashboard', '/data-capture', '/profile'],
  reviewer_360: ['/dashboard', '/my-appraisals', '/profile', '/notifications'],
  auditor: ['/dashboard', '/profile', '/hr/appraisals', '/hr/appraisals/analytics', '/my-appraisals', '/audit-logs', '/notifications'],
};

// Relationship Hub & Meetings — accessible to all sales roles
['sales_executive', 'sales_manager', 'branch_manager'].forEach((roleKey) => {
  if (DEFAULT_NAV_BY_ROLE[roleKey]) {
    if (!DEFAULT_NAV_BY_ROLE[roleKey].includes('/contacts')) {
      DEFAULT_NAV_BY_ROLE[roleKey].push('/contacts');
    }
    if (!DEFAULT_NAV_BY_ROLE[roleKey].includes('/meetings')) {
      DEFAULT_NAV_BY_ROLE[roleKey].push('/meetings');
    }
  }
});

// /my-visits — every internal role can reach their own visits
Object.keys(DEFAULT_NAV_BY_ROLE).forEach((roleKey) => {
  if (roleKey === 'client' || roleKey === 'lead_partner' || roleKey === 'data_uploader') return;
  if (!DEFAULT_NAV_BY_ROLE[roleKey].includes('/my-visits')) {
    DEFAULT_NAV_BY_ROLE[roleKey].push('/my-visits');
  }
});

export function isFullAccess(roles: string[]): boolean {
  return roles.some((r) => FULL_ACCESS_ROLES.includes(r));
}

export function isUniversalRoute(path: string): boolean {
  return UNIVERSAL_ROUTES.includes(path);
}

export function getDepartmentForPath(path: string): string | undefined {
  const base = path.split('/')[1];
  return DEPARTMENT_ROLES[base] ? base : undefined;
}

export function hasDefaultNavAccess(roles: string[], path: string): boolean {
  const merged = new Set<string>();
  for (const r of roles) {
    const paths = DEFAULT_NAV_BY_ROLE[r];
    if (!paths) continue;
    if (paths[0] === 'all') return true;
    paths.forEach((p) => merged.add(p));
  }
  if (merged.has(path)) return true;
  for (const p of merged) {
    if (path.startsWith(p + '/')) return true;
  }
  return false;
}
