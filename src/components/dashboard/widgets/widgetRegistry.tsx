import React, { lazy, Suspense } from 'react';
import { AppRole } from '@/types/crm';
import {
  IndianRupee, Target, Users, Clock, AlertTriangle, TrendingUp,
  Briefcase, Zap, Activity, Shield, ListTodo, History, GitBranch,
  Filter, FolderKanban, Send, Gift, UserSearch, Globe, Flame, PieChart
} from 'lucide-react';
import { CardSkeleton } from '@/components/common/TableSkeleton';

// Lazy-loaded widget components
const RevenueSummaryWidget = lazy(() => import('./RevenueSummaryWidget'));
const ActiveDealsWidget = lazy(() => import('./ActiveDealsWidget'));
const HotProspectsWidget = lazy(() => import('./HotProspectsWidget'));
const OverdueTasksWidget = lazy(() => import('./OverdueTasksWidget'));
const SlaAlertsWidgetWrapper = lazy(() => import('./SlaAlertsWidgetWrapper'));
const TimeLoggedWidget = lazy(() => import('./TimeLoggedWidget'));
const UtilizationWidget = lazy(() => import('./UtilizationWidget'));
const AIInsightsWidgetWrapper = lazy(() => import('./AIInsightsWidgetWrapper'));
const TeamPerformanceWidget = lazy(() => import('./TeamPerformanceWidget'));
const RevenueRiskWidgetWrapper = lazy(() => import('./RevenueRiskWidgetWrapper'));
const MyTasksWidget = lazy(() => import('./MyTasksWidget'));
const RecentActivityWidget = lazy(() => import('./RecentActivityWidget'));
const FocusTodayWidgetWrapper = lazy(() => import('./FocusTodayWidgetWrapper'));
const LeadsPipelineWidget = lazy(() => import('./LeadsPipelineWidget'));
const DealFunnelWidget = lazy(() => import('./DealFunnelWidget'));
const TargetProgressWidget = lazy(() => import('./TargetProgressWidget'));
const TotalLeadsWidget = lazy(() => import('./TotalLeadsWidget'));
const TotalDealsWidget = lazy(() => import('./TotalDealsWidget'));
const ActiveProjectsWidget = lazy(() => import('./ActiveProjectsWidget'));
const LeadsSubmittedWidget = lazy(() => import('./LeadsSubmittedWidget'));
const ProjectStatusWidget = lazy(() => import('./ProjectStatusWidget'));
const MyRevenueWidget = lazy(() => import('./MyRevenueWidget'));
const MyIncentiveWidget = lazy(() => import('./MyIncentiveWidget'));
const ModuleSummaryWidget = lazy(() => import('./ModuleSummaryWidget'));
const ProspectStatusWidget2 = lazy(() => import('./ProspectStatusWidget'));
const ProspectScoreWidget = lazy(() => import('./ProspectScoreWidget'));
const ProspectSourceWidget = lazy(() => import('./ProspectSourceWidget'));
const ProspectFunnelWidget = lazy(() => import('./ProspectFunnelWidget'));
const ConversionFunnelWidget = lazy(() => import('./ConversionFunnelWidget'));
const ServiceDistributionWidget = lazy(() => import('./ServiceDistributionWidget'));
const RevenueBreakdownWidget = lazy(() => import('./RevenueBreakdownWidget'));

export interface WidgetConfig {
  id: string;
  title: string;
  icon: React.ElementType;
  component: React.LazyExoticComponent<React.ComponentType>;
  defaultSize: { w: number; h: number };
  minSize: { w: number; h: number };
  allowedRoles: AppRole[];
  category: 'sales' | 'delivery' | 'finance' | 'productivity' | 'ai' | 'prospecting';
}

export const WIDGET_REGISTRY: WidgetConfig[] = [
  {
    id: 'module_summary',
    title: 'My Overview',
    icon: Zap,
    component: ModuleSummaryWidget,
    defaultSize: { w: 12, h: 6 },
    minSize: { w: 8, h: 4 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive', 'sales_manager', 'delivery', 'delivery_manager', 'project_manager', 'lead_partner', 'accounts', 'digital_marketing', 'marketing_manager'],
    category: 'productivity',
  },
  {
    id: 'focus_today',
    title: 'Focus Today',
    icon: Zap,
    component: FocusTodayWidgetWrapper,
    defaultSize: { w: 12, h: 5 },
    minSize: { w: 6, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'sales_executive', 'sales_manager', 'delivery', 'founder', 'digital_marketing', 'marketing_manager'],
    category: 'productivity',
  },
  {
    id: 'total_leads',
    title: 'Total Leads',
    icon: Users,
    component: TotalLeadsWidget,
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 2 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_manager', 'sales_executive', 'lead_partner', 'digital_marketing', 'marketing_manager'],
    category: 'sales',
  },
  {
    id: 'total_deals',
    title: 'Total Deals',
    icon: Briefcase,
    component: TotalDealsWidget,
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 2 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_manager', 'sales_executive'],
    category: 'sales',
  },
  {
    id: 'revenue_summary',
    title: 'Revenue Today',
    icon: IndianRupee,
    component: RevenueSummaryWidget,
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 2 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'accounts'],
    category: 'finance',
  },
  {
    id: 'my_revenue',
    title: 'My Revenue',
    icon: IndianRupee,
    component: MyRevenueWidget,
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 2 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'accounts'],
    category: 'finance',
  },
  {
    id: 'revenue_breakdown',
    title: 'Revenue Breakdown',
    icon: TrendingUp,
    component: RevenueBreakdownWidget,
    defaultSize: { w: 4, h: 4 },
    minSize: { w: 3, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'accounts', 'sales_manager'],
    category: 'finance',
  },
  {
    id: 'active_deals',
    title: "Today's Deals",
    icon: Target,
    component: ActiveDealsWidget,
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 2 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive', 'sales_manager'],
    category: 'sales',
  },
  {
    id: 'target_progress',
    title: 'Target Progress',
    icon: Target,
    component: TargetProgressWidget,
    defaultSize: { w: 3, h: 4 },
    minSize: { w: 2, h: 3 },
    allowedRoles: ['sales_executive', 'sales_manager', 'admin', 'tenant_admin', 'founder'],
    category: 'sales',
  },
  {
    id: 'hot_prospects',
    title: 'Hot Prospects',
    icon: TrendingUp,
    component: HotProspectsWidget,
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 2 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive', 'sales_manager'],
    category: 'sales',
  },
  {
    id: 'overdue_tasks',
    title: 'Overdue Tasks',
    icon: AlertTriangle,
    component: OverdueTasksWidget,
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 2 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive', 'sales_manager', 'delivery'],
    category: 'productivity',
  },
  {
    id: 'active_projects',
    title: 'Active Projects',
    icon: FolderKanban,
    component: ActiveProjectsWidget,
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 2 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'delivery'],
    category: 'delivery',
  },
  {
    id: 'my_incentive',
    title: 'My Incentives',
    icon: Gift,
    component: MyIncentiveWidget,
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 2 },
    allowedRoles: ['sales_executive', 'admin', 'tenant_admin', 'founder', 'accounts'],
    category: 'finance',
  },
  {
    id: 'leads_pipeline',
    title: 'Pipeline by Stage',
    icon: GitBranch,
    component: LeadsPipelineWidget,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_manager'],
    category: 'sales',
  },
  {
    id: 'deal_funnel',
    title: 'Deal Funnel',
    icon: Filter,
    component: DealFunnelWidget,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_manager', 'sales_executive'],
    category: 'sales',
  },
  {
    id: 'sla_alerts',
    title: 'SLA Alerts',
    icon: Shield,
    component: SlaAlertsWidgetWrapper,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'delivery'],
    category: 'delivery',
  },
  {
    id: 'project_status',
    title: 'Project Status',
    icon: FolderKanban,
    component: ProjectStatusWidget,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'delivery'],
    category: 'delivery',
  },
  {
    id: 'my_tasks',
    title: 'My Tasks',
    icon: ListTodo,
    component: MyTasksWidget,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive', 'sales_manager', 'delivery'],
    category: 'productivity',
  },
  {
    id: 'leads_submitted',
    title: 'My Leads Summary',
    icon: Send,
    component: LeadsSubmittedWidget,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['lead_partner'],
    category: 'sales',
  },
  {
    id: 'revenue_risk',
    title: 'Revenue Risk',
    icon: AlertTriangle,
    component: RevenueRiskWidgetWrapper,
    defaultSize: { w: 12, h: 5 },
    minSize: { w: 6, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'accounts'],
    category: 'finance',
  },
  {
    id: 'team_performance',
    title: 'Team Performance',
    icon: Users,
    component: TeamPerformanceWidget,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_manager'],
    category: 'productivity',
  },
  {
    id: 'ai_insights',
    title: 'AI Insights',
    icon: Zap,
    component: AIInsightsWidgetWrapper,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive'],
    category: 'ai',
  },
  {
    id: 'recent_activity',
    title: 'Recent Activity',
    icon: History,
    component: RecentActivityWidget,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive', 'sales_manager', 'delivery'],
    category: 'productivity',
  },
  {
    id: 'time_logged',
    title: 'Time Logged',
    icon: Clock,
    component: TimeLoggedWidget,
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 2 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'delivery'],
    category: 'productivity',
  },
  {
    id: 'utilization',
    title: 'Utilization',
    icon: Activity,
    component: UtilizationWidget,
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 2 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'delivery'],
    category: 'delivery',
  },
  {
    id: 'prospect_status',
    title: 'Prospect Status',
    icon: UserSearch,
    component: ProspectStatusWidget2,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive', 'sales_manager'],
    category: 'prospecting',
  },
  {
    id: 'prospect_score',
    title: 'Hot / Warm / Cold',
    icon: Flame,
    component: ProspectScoreWidget,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive', 'sales_manager'],
    category: 'prospecting',
  },
  {
    id: 'prospect_source',
    title: 'Prospects by Source',
    icon: Globe,
    component: ProspectSourceWidget,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive', 'sales_manager'],
    category: 'prospecting',
  },
  {
    id: 'prospect_funnel',
    title: 'Prospect Conversion Funnel',
    icon: GitBranch,
    component: ProspectFunnelWidget,
    defaultSize: { w: 12, h: 5 },
    minSize: { w: 6, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive', 'sales_manager'],
    category: 'prospecting',
  },
  {
    id: 'conversion_funnel',
    title: 'Prospect → Lead → Deal',
    icon: GitBranch,
    component: ConversionFunnelWidget,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_manager'],
    category: 'prospecting',
  },
  {
    id: 'service_distribution',
    title: 'Service-wise Opportunities',
    icon: PieChart,
    component: ServiceDistributionWidget,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_manager'],
    category: 'prospecting',
  },
];

export function WidgetSuspense({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<CardSkeleton count={1} />}>
      {children}
    </Suspense>
  );
}

export function getWidgetsForRole(role: AppRole | null): WidgetConfig[] {
  if (!role) return [];
  return WIDGET_REGISTRY.filter(w => w.allowedRoles.includes(role));
}

export interface DashboardLayout {
  id: string;
  name: string;
  widgets: string[];
  positions: Record<string, { x: number; y: number; w: number; h: number }>;
}

/**
 * Role-specific default widget selections.
 * Controls which widgets appear by default per role and their order.
 */
const ROLE_DEFAULT_WIDGETS: Partial<Record<AppRole, string[]>> = {
  tenant_admin: [
    'module_summary', 'focus_today', 'total_leads', 'total_deals', 'revenue_summary', 'active_deals',
    'active_projects', 'overdue_tasks', 'target_progress', 'leads_pipeline', 'deal_funnel',
    'prospect_status', 'prospect_score', 'prospect_source', 'prospect_funnel',
    'conversion_funnel', 'service_distribution',
    'team_performance', 'ai_insights', 'recent_activity', 'revenue_risk',
  ],
  admin: [
    'module_summary', 'focus_today', 'total_leads', 'total_deals', 'revenue_summary', 'active_deals',
    'active_projects', 'overdue_tasks', 'target_progress', 'leads_pipeline', 'deal_funnel',
    'prospect_status', 'prospect_score', 'prospect_source', 'prospect_funnel',
    'conversion_funnel', 'service_distribution',
    'team_performance', 'ai_insights', 'recent_activity', 'revenue_risk',
  ],
  founder: [
    'module_summary', 'focus_today', 'total_leads', 'total_deals', 'revenue_summary', 'active_deals',
    'active_projects', 'overdue_tasks', 'target_progress', 'leads_pipeline', 'deal_funnel',
    'prospect_status', 'prospect_score', 'prospect_source', 'prospect_funnel',
    'conversion_funnel', 'service_distribution',
    'team_performance', 'ai_insights', 'recent_activity', 'revenue_risk',
  ],
  sales_manager: [
    'module_summary', 'focus_today', 'total_leads', 'total_deals', 'active_deals',
    'hot_prospects', 'overdue_tasks', 'target_progress', 'leads_pipeline', 'deal_funnel',
    'prospect_status', 'prospect_score', 'prospect_funnel',
    'team_performance', 'recent_activity',
  ],
  sales_executive: [
    'module_summary', 'focus_today', 'total_leads', 'total_deals', 'active_deals',
    'hot_prospects', 'overdue_tasks', 'target_progress', 'deal_funnel',
    'prospect_status', 'prospect_score', 'prospect_funnel',
    'my_tasks', 'my_incentive', 'ai_insights', 'recent_activity',
  ],
  delivery: [
    'module_summary', 'focus_today', 'active_projects', 'overdue_tasks', 'time_logged', 'utilization',
    'sla_alerts', 'project_status', 'my_tasks', 'recent_activity',
  ],
  lead_partner: [
    'module_summary', 'total_leads', 'leads_submitted', 'recent_activity',
  ],
  digital_marketing: [
    'module_summary', 'focus_today', 'total_leads', 'overdue_tasks',
    'target_progress', 'my_tasks', 'recent_activity',
  ],
  marketing_manager: [
    'module_summary', 'focus_today', 'total_leads', 'overdue_tasks',
    'target_progress', 'leads_pipeline', 'team_performance', 'my_tasks', 'recent_activity',
  ],
};

export function getDefaultLayout(role: AppRole | null): DashboardLayout {
  const allWidgets = getWidgetsForRole(role);
  const roleDefaults = role ? ROLE_DEFAULT_WIDGETS[role] : null;

  // Use role-specific ordering if available, otherwise fall back to all
  let orderedWidgets: WidgetConfig[];
  if (roleDefaults) {
    orderedWidgets = roleDefaults
      .map(id => allWidgets.find(w => w.id === id))
      .filter(Boolean) as WidgetConfig[];
  } else {
    orderedWidgets = allWidgets;
  }

  const positions: Record<string, { x: number; y: number; w: number; h: number }> = {};
  let y = 0;
  let x = 0;
  let rowMaxH = 0;

  orderedWidgets.forEach((w) => {
    if (x + w.defaultSize.w > 12) {
      x = 0;
      y += rowMaxH;
      rowMaxH = 0;
    }
    positions[w.id] = { x, y, w: w.defaultSize.w, h: w.defaultSize.h };
    x += w.defaultSize.w;
    rowMaxH = Math.max(rowMaxH, w.defaultSize.h);
    if (x >= 12) {
      x = 0;
      y += rowMaxH;
      rowMaxH = 0;
    }
  });

  return {
    id: 'default',
    name: 'Default',
    widgets: orderedWidgets.map(w => w.id),
    positions,
  };
}

// Version to detect stale layouts — increment to force reset
export const LAYOUT_VERSION = 11;
