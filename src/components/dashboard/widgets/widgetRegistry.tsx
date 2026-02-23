import React, { lazy, Suspense } from 'react';
import { AppRole } from '@/types/crm';
import {
  IndianRupee, Target, Users, Clock, AlertTriangle, TrendingUp,
  Briefcase, Zap, Activity, Shield, ListTodo, History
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

export interface WidgetConfig {
  id: string;
  title: string;
  icon: React.ElementType;
  component: React.LazyExoticComponent<React.ComponentType>;
  defaultSize: { w: number; h: number };
  minSize: { w: number; h: number };
  allowedRoles: AppRole[];
  category: 'sales' | 'delivery' | 'finance' | 'productivity' | 'ai';
}

export const WIDGET_REGISTRY: WidgetConfig[] = [
  {
    id: 'focus_today',
    title: 'Focus Today',
    icon: Zap,
    component: FocusTodayWidgetWrapper,
    defaultSize: { w: 12, h: 5 },
    minSize: { w: 6, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'sales_executive', 'delivery', 'founder'],
    category: 'productivity',
  },
  {
    id: 'revenue_summary',
    title: 'Revenue Summary',
    icon: IndianRupee,
    component: RevenueSummaryWidget,
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 2 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive'],
    category: 'finance',
  },
  {
    id: 'active_deals',
    title: 'Active Deals',
    icon: Target,
    component: ActiveDealsWidget,
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 2 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive'],
    category: 'sales',
  },
  {
    id: 'hot_prospects',
    title: 'Hot Prospects',
    icon: TrendingUp,
    component: HotProspectsWidget,
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 2 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive'],
    category: 'sales',
  },
  {
    id: 'overdue_tasks',
    title: 'Overdue Tasks',
    icon: AlertTriangle,
    component: OverdueTasksWidget,
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 2 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive', 'delivery'],
    category: 'productivity',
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
    id: 'my_tasks',
    title: 'My Tasks',
    icon: ListTodo,
    component: MyTasksWidget,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive', 'delivery'],
    category: 'productivity',
  },
  {
    id: 'revenue_risk',
    title: 'Revenue Risk',
    icon: AlertTriangle,
    component: RevenueRiskWidgetWrapper,
    defaultSize: { w: 12, h: 5 },
    minSize: { w: 6, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder'],
    category: 'finance',
  },
  {
    id: 'team_performance',
    title: 'Team Performance',
    icon: Users,
    component: TeamPerformanceWidget,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder'],
    category: 'productivity',
  },
  {
    id: 'ai_insights',
    title: 'AI Insights',
    icon: Zap,
    component: AIInsightsWidgetWrapper,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder'],
    category: 'ai',
  },
  {
    id: 'recent_activity',
    title: 'Recent Activity',
    icon: History,
    component: RecentActivityWidget,
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 4, h: 3 },
    allowedRoles: ['admin', 'tenant_admin', 'founder', 'sales_executive', 'delivery'],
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

export function getDefaultLayout(role: AppRole | null): DashboardLayout {
  const widgets = getWidgetsForRole(role);
  const positions: Record<string, { x: number; y: number; w: number; h: number }> = {};
  let y = 0;
  let x = 0;
  let rowMaxH = 0;

  widgets.forEach((w) => {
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
    widgets: widgets.map(w => w.id),
    positions,
  };
}

// Version to detect stale layouts
export const LAYOUT_VERSION = 5;
