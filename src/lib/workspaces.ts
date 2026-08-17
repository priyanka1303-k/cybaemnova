import {
  LayoutDashboard, Users, Headphones, Megaphone, ShoppingCart, FolderKanban,
  UserPlus, Brain, Shield, Cog, type LucideIcon, Briefcase, Sparkles, Send,
} from 'lucide-react';

export type WorkspaceKey =
  | 'crm' | 'projects' | 'itsm' | 'hrms' | 'purchase'
  | 'marketing' | 'comms' | 'finance' | 'legal' | 'intelligence' | 'admin' | 'personal' | 'smartquote';

export type WorkspaceCategory = 'Sales & CRM' | 'Operations' | 'People' | 'Finance & Legal' | 'Intelligence' | 'Workspace';

export interface WorkspaceDef {
  key: WorkspaceKey;
  name: string;
  short: string;
  description: string;
  category?: WorkspaceCategory;
  gradient?: string;
  icon: LucideIcon;
  /** Sidebar group labels (must match navGroups[].label in Sidebar.tsx) included in this workspace */
  groupLabels: string[];
  /** URL prefixes used for auto-detecting the active workspace from the current route */
  pathPrefixes: string[];
  /** Default landing route */
  homePath: string;
  /** Roles that gate this workspace. Empty = visible to all (subject to item-level checks) */
  roles?: string[];
  /** Brand color (semantic token name suffix or HSL) */
  accent: string;
}

export const WORKSPACES: WorkspaceDef[] = [
  {
    key: 'crm',
    name: 'CRM',
    short: 'Sales',
    description: 'Leads, deals, clients & sales ops',
    icon: Users,
    groupLabels: ['Workspace', 'Activities', 'Sales Operations', 'SmartQuote', 'Field Operations', 'Performance', 'Analytics'],
    pathPrefixes: ['/leads', '/closures', '/clients', '/calling', '/meetings', '/sales', '/lead-funnel', '/prospect-intelligence', '/targets', '/performance', '/incentives', '/documentation'],
    homePath: '/dashboard',
    roles: ['admin', 'tenant_admin', 'founder', 'super_admin', 'sales_manager', 'sales_executive', 'branch_manager', 'lead_partner', 'lead_generator', 'data_uploader'],
    accent: 'hsl(var(--ws-crm))',
  },
  {
    key: 'projects',
    name: 'Projects',
    short: 'Delivery',
    description: 'Projects, tasks & delivery',
    icon: FolderKanban,
    groupLabels: ['Projects', 'Field Operations'],
    pathPrefixes: ['/projects', '/delivery', '/delivery-management', '/tasks', '/team-workload'],
    homePath: '/projects',
    roles: ['admin', 'tenant_admin', 'founder', 'super_admin', 'project_manager', 'technical_engineer', 'delivery', 'delivery_manager', 'operations_manager'],
    accent: 'hsl(var(--ws-projects))',
  },
  {
    key: 'itsm',
    name: 'ITSM',
    short: 'IT Service',
    description: 'Tickets, assets, SLA & field ops',
    icon: Headphones,
    groupLabels: ['Support Desk', 'Field Operations', 'Asset Management', 'Monitoring & Ops', 'Service Management', 'ITSM Analytics'],
    pathPrefixes: ['/itsm', '/assets', '/amc', '/it-operations', '/visit-management'],
    homePath: '/itsm/support/dashboard',
    roles: ['admin', 'tenant_admin', 'founder', 'super_admin', 'support_itsm', 'support_engineer', 'technical_engineer', 'field_engineer', 'it_manager', 'operations_manager', 'itsm_team_lead', 'itsm_system_admin'],
    accent: 'hsl(var(--ws-itsm))',
  },
  {
    key: 'hrms',
    name: 'HRMS',
    short: 'People',
    description: 'Recruitment, employees & onboarding',
    icon: UserPlus,
    groupLabels: ['HR & People', 'Field Operations'],
    pathPrefixes: ['/hr'],
    homePath: '/hr',
    roles: ['admin', 'tenant_admin', 'founder', 'hr_executive'],
    accent: 'hsl(var(--ws-hrms))',
  },
  {
    key: 'purchase',
    name: 'Purchase',
    short: 'Procurement',
    description: 'Vendors, POs & requests',
    icon: ShoppingCart,
    groupLabels: ['Purchase', 'Field Operations'],
    pathPrefixes: ['/purchase'],
    homePath: '/purchase',
    roles: ['admin', 'tenant_admin', 'founder', 'super_admin', 'purchase_manager', 'purchase_executive'],
    accent: 'hsl(var(--ws-recruit))',
  },
  {
    key: 'marketing',
    name: 'Marketing',
    short: 'Growth',
    description: 'Campaigns, content & lead gen',
    icon: Megaphone,
    groupLabels: ['Marketing'],
    pathPrefixes: ['/marketing'],
    homePath: '/marketing',
    roles: ['admin', 'tenant_admin', 'founder', 'super_admin', 'marketing_manager', 'digital_marketing'],
    accent: 'hsl(var(--ws-intelligence))',
  },
  {
    key: 'comms',
    name: 'Communication Hub',
    short: 'Comms',
    description: 'Email, outreach, WhatsApp, SMS & campaigns',
    icon: Send,
    groupLabels: ['Communication Hub'],
    pathPrefixes: ['/comms'],
    homePath: '/comms',
    roles: ['admin', 'tenant_admin', 'founder', 'super_admin', 'marketing_manager', 'digital_marketing', 'sales_manager'],
    accent: 'hsl(var(--ws-intelligence))',
  },
  {
    key: 'finance',
    name: 'Finance',
    short: 'Billing',
    description: 'Quotations, invoices, payments & GST',
    icon: Briefcase,
    groupLabels: ['Finance & Billing'],
    pathPrefixes: ['/finance'],
    homePath: '/finance',
    roles: ['admin', 'tenant_admin', 'founder', 'super_admin', 'finance', 'finance_manager', 'accounts_executive', 'sales_manager'],
    accent: 'hsl(var(--ws-finance))',
  },
  {
    key: 'legal',
    name: 'Legal',
    short: 'Compliance',
    description: 'Agreements & compliance',
    icon: Shield,
    groupLabels: ['Legal & Compliance'],
    pathPrefixes: ['/agreements', '/compliance'],
    homePath: '/agreements',
    roles: ['admin', 'tenant_admin', 'founder', 'legal'],
    accent: 'hsl(var(--ws-sales))',
  },
  {
    key: 'intelligence',
    name: 'Intelligence',
    short: 'AI & Reports',
    description: 'AI insights, research & analytics',
    icon: Brain,
    groupLabels: ['Intelligence'],
    pathPrefixes: ['/ai-research', '/ai-prospects', '/reports', '/investor', '/sales/forecasting'],
    homePath: '/ai-research',
    roles: ['admin', 'tenant_admin', 'founder', 'super_admin'],
    accent: 'hsl(var(--ws-intelligence))',
  },
  {
    key: 'admin',
    name: 'Admin',
    short: 'Workspace',
    description: 'Settings, team & governance',
    icon: Cog,
    groupLabels: ['Administration'],
    pathPrefixes: ['/settings', '/team-directory', '/branches', '/templates', '/integration-center', '/automations', '/access-governance', '/audit-logs', '/support', '/billing'],
    homePath: '/settings',
    roles: ['admin', 'tenant_admin', 'founder', 'super_admin'],
    accent: 'hsl(var(--ws-admin))',
  },
  {
    key: 'smartquote',
    name: 'SmartQuote',
    short: 'CPQ & Quotes',
    description: 'Smart CPQ, cost sheets, proposal & quotation engine',
    icon: Sparkles,
    groupLabels: ['Sales Operations', 'SmartQuote'],
    pathPrefixes: ['/smartquote', '/sales/pricing-engine'],
    homePath: '/smartquote',
    roles: ['admin', 'tenant_admin', 'founder', 'super_admin', 'sales_manager', 'sales_executive', 'branch_manager', 'lead_partner', 'lead_generator', 'presales', 'finance', 'project_manager'],
    accent: 'hsl(var(--ws-crm))',
  },
  {
    key: 'personal',
    name: 'Nova Hub',
    short: 'Personal',
    description: 'Dashboard, tasks, time & notes',
    icon: LayoutDashboard,
    groupLabels: ['My Tasks', 'Field Operations', 'Notes', 'Time Tracker'],
    pathPrefixes: ['/dashboard', '/my-tasks', '/my-time-tracker', '/notes', '/notifications', '/profile', '/time-tracking'],
    homePath: '/dashboard',
    accent: 'hsl(var(--ws-personal))',
  },
];

export const getWorkspaceFromPath = (pathname: string): WorkspaceKey => {
  // Find best (longest prefix) match
  let best: { key: WorkspaceKey; len: number } | null = null;
  for (const ws of WORKSPACES) {
    for (const p of ws.pathPrefixes) {
      if (pathname === p || pathname.startsWith(p + '/') || pathname.startsWith(p + '?')) {
        if (!best || p.length > best.len) best = { key: ws.key, len: p.length };
      }
    }
  }
  return best?.key ?? 'personal';
};

export const getWorkspace = (key: WorkspaceKey): WorkspaceDef =>
  WORKSPACES.find(w => w.key === key) ?? WORKSPACES[WORKSPACES.length - 1];
