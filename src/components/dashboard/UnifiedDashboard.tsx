import React, { lazy, Suspense, useState, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { usePermissions } from '@/hooks/usePermissions';
import { useDashboardKPIs } from '@/hooks/useDashboardKPIs';
import { useDashboardFilter } from '@/contexts/DashboardFilterContext';
import { formatCurrency } from '@/lib/formatters';
import { CardSkeleton } from '@/components/common/TableSkeleton';
import { Settings2, ExternalLink } from 'lucide-react';
import {
  Users, Briefcase, TrendingUp, FolderKanban, ListTodo, Clock,
  AlertTriangle, CheckCircle2, Activity, UserSearch, ArrowUpRight,
  ArrowDownRight, Minus, Target, Zap, GitBranch, Filter, Shield,
  History, Gift, Send, MapPin,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';
import { DashboardCustomizePanel } from './DashboardCustomizePanel';
import { useAuth } from '@/contexts/AuthContext';
import {
  WIDGET_REGISTRY,
  getWidgetsForRole,
  type WidgetConfig,
  type DashboardLayout,
} from './widgets/widgetRegistry';

// Lazy-load detail widgets (the chart/table ones only)
const LeadsPipelineWidget = lazy(() => import('./widgets/LeadsPipelineWidget'));
const DealFunnelWidget = lazy(() => import('./widgets/DealFunnelWidget'));
const MyTasksWidget = lazy(() => import('./widgets/MyTasksWidget'));
const RecentActivityWidget = lazy(() => import('./widgets/RecentActivityWidget'));
const TeamPerformanceWidget = lazy(() => import('./widgets/TeamPerformanceWidget'));
const AIInsightsWidgetWrapper = lazy(() => import('./widgets/AIInsightsWidgetWrapper'));
const SlaAlertsWidgetWrapper = lazy(() => import('./widgets/SlaAlertsWidgetWrapper'));
const ProjectStatusWidget = lazy(() => import('./widgets/ProjectStatusWidget'));
const FocusTodayWidgetWrapper = lazy(() => import('./widgets/FocusTodayWidgetWrapper'));
const TargetProgressWidget = lazy(() => import('./widgets/TargetProgressWidget'));
const RevenueRiskWidgetWrapper = lazy(() => import('./widgets/RevenueRiskWidgetWrapper'));
const LeadsSubmittedWidget = lazy(() => import('./widgets/LeadsSubmittedWidget'));
const ProspectStatusWidget2 = lazy(() => import('./widgets/ProspectStatusWidget'));
const ProspectScoreWidget = lazy(() => import('./widgets/ProspectScoreWidget'));
const ProspectSourceWidget = lazy(() => import('./widgets/ProspectSourceWidget'));
const ProspectFunnelWidget = lazy(() => import('./widgets/ProspectFunnelWidget'));
const ConversionFunnelWidget = lazy(() => import('./widgets/ConversionFunnelWidget'));
const ServiceDistributionWidget = lazy(() => import('./widgets/ServiceDistributionWidget'));
const RevenueBreakdownWidget = lazy(() => import('./widgets/RevenueBreakdownWidget'));
const LeadDiscoveryWidget = lazy(() => import('./widgets/LeadDiscoveryWidget'));
const TodayVisitsWidget = lazy(() => import('./widgets/TodayVisitsWidget'));

const WidgetFallback = () => <CardSkeleton count={1} />;

// ─── KPI Card ────────────────────────────────────────────────

// NOVA pastel-chip palette: neutral white card surfaces, vibrant tinted icon chips.
const variantConfig = {
  default: { card: 'border-border/60', icon: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  primary: { card: 'border-border/60', icon: 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400' },
  success: { card: 'border-border/60', icon: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400' },
  warning: { card: 'border-border/60', icon: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400' },
  destructive: { card: 'border-border/60', icon: 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400' },
};

const TrendIndicator: React.FC<{ value: number }> = ({ value }) => {
  if (value === 0) return <span className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground"><Minus className="h-2.5 w-2.5" />0%</span>;
  const isUp = value > 0;
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-[10px] font-medium', isUp ? 'text-success' : 'text-destructive')}>
      {isUp ? <ArrowUpRight className="h-2.5 w-2.5" /> : <ArrowDownRight className="h-2.5 w-2.5" />}
      {Math.abs(value)}%
    </span>
  );
};

interface KPICardProps {
  label: string;
  value: string | number;
  icon: React.ElementType;
  subtitle?: string;
  variant?: keyof typeof variantConfig;
  trend?: number;
  progress?: number;
  onClick?: () => void;
}

const KPICard: React.FC<KPICardProps> = ({ label, value, icon: Icon, subtitle, variant = 'default', trend, progress, onClick }) => {
  const vc = variantConfig[variant];
  return (
    <Card
      className={cn(
        'rounded-xl shadow-[0_1px_2px_0_hsl(240_10%_4%/0.04)] transition-all hover:shadow-md cursor-default',
        vc.card,
        onClick && 'cursor-pointer hover:-translate-y-0.5'
      )}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium text-muted-foreground truncate">{label}</p>
            <div className="flex items-baseline gap-2 mt-1.5">
              <p className="text-[22px] font-semibold tracking-tight leading-none">{value}</p>
              {trend !== undefined && <TrendIndicator value={trend} />}
            </div>
            {subtitle && <p className="text-[11px] text-muted-foreground mt-1.5 leading-tight">{subtitle}</p>}
            {progress !== undefined && (
              <div className="mt-2.5">
                <Progress value={progress} className="h-1.5" />
                <p className="text-[10px] text-muted-foreground mt-0.5">{Math.round(progress)}%</p>
              </div>
            )}
          </div>
          <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', vc.icon)}>
            <Icon className="w-[18px] h-[18px]" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

const KPISkeleton = () => (
  <Card className="border-border/40">
    <CardContent className="p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-2 flex-1">
          <Skeleton className="h-2.5 w-16" />
          <Skeleton className="h-7 w-14" />
          <Skeleton className="h-2.5 w-20" />
        </div>
        <Skeleton className="h-9 w-9 rounded-lg shrink-0" />
      </div>
    </CardContent>
  </Card>
);

// ─── Detail Widget Wrapper ───────────────────────────────────

interface DetailWidgetProps {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
  span?: 'half' | 'full';
  path?: string;
}

const DetailWidget: React.FC<DetailWidgetProps> = ({ title, icon: WIcon, children, span = 'half', path }) => {
  const navigate = useNavigate();
  return (
    <Card className={cn('rounded-xl border-border/60 shadow-[0_1px_2px_0_hsl(240_10%_4%/0.04)]', span === 'full' ? 'col-span-full' : 'col-span-1')}>
      <CardHeader className="py-3 px-4 pb-0">
        <CardTitle className="text-[13px] font-semibold tracking-tight flex items-center justify-between">
          <span className="flex items-center gap-2 text-foreground">
            <WIcon className="h-4 w-4 text-muted-foreground" />
            {title}
          </span>
          {path && (
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => navigate(path)}>
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4 pt-3">
        {children}
      </CardContent>
    </Card>
  );
};

// ─── Section Visibility Storage ──────────────────────────────

const SECTIONS_KEY = 'futura_it_dash_sections';

interface SectionConfig {
  id: string;
  visible: boolean;
}

function loadSectionVisibility(userId: string): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(`${SECTIONS_KEY}_${userId}`);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

function saveSectionVisibility(userId: string, config: Record<string, boolean>) {
  localStorage.setItem(`${SECTIONS_KEY}_${userId}`, JSON.stringify(config));
}

// ─── Main Unified Dashboard ─────────────────────────────────

export const UnifiedDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const userId = user?.id || 'anon';
  const { kpis, isLoading } = useDashboardKPIs();
  const { canAccessModule, canSeeFinance, dataScope } = usePermissions();
  const { preset } = useDashboardFilter();

  const [sectionVis, setSectionVis] = useState(() => loadSectionVisibility(userId));

  const isSectionVisible = useCallback((id: string) => sectionVis[id] !== false, [sectionVis]);

  const toggleSection = useCallback((id: string, visible: boolean) => {
    setSectionVis(prev => {
      const next = { ...prev, [id]: visible };
      saveSectionVisibility(userId, next);
      return next;
    });
  }, [userId]);

  // Access checks
  const hasLeads = canAccessModule('leads');
  const hasDeals = canAccessModule('deals');
  const hasDelivery = canAccessModule('delivery');
  const hasTasks = canAccessModule('tasks');
  const hasTime = hasTasks || hasDelivery;
  const showFinance = canSeeFinance;

  const scopeLabel = dataScope === 'all' ? 'Organization' : dataScope === 'team' ? 'Team' : 'Personal';

  const taskCompletionPct = kpis && kpis.totalTasks > 0
    ? Math.round((kpis.completedTasks / kpis.totalTasks) * 100) : 0;

  // Customize panel using existing infrastructure
  const availableWidgets = useMemo(() => getWidgetsForRole(role), [role]);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  // Define detail sections to show
  const detailSections = useMemo(() => {
    const sections: { id: string; title: string; icon: React.ElementType; component: React.LazyExoticComponent<React.ComponentType>; span: 'half' | 'full'; path?: string; module: string }[] = [];

    // Today's field visits — always available so users can quickly Check In/Out
    sections.push({ id: 'today_visits', title: "Today's Visits", icon: MapPin, component: TodayVisitsWidget, span: 'half', path: '/visit-management', module: 'dashboard' });

    if (hasLeads) {
      sections.push({ id: 'focus_today', title: 'Focus Today', icon: Zap, component: FocusTodayWidgetWrapper, span: 'full', module: 'leads' });
      sections.push({ id: 'leads_pipeline', title: 'Pipeline by Stage', icon: GitBranch, component: LeadsPipelineWidget, span: 'half', path: '/leads', module: 'leads' });
    }
    if (hasDeals) {
      sections.push({ id: 'deal_funnel', title: 'Deal Funnel', icon: Filter, component: DealFunnelWidget, span: 'half', path: '/closures', module: 'deals' });
    }
    if (hasTasks) {
      sections.push({ id: 'my_tasks', title: 'My Tasks', icon: ListTodo, component: MyTasksWidget, span: 'half', path: '/tasks', module: 'tasks' });
    }
    if (hasDelivery) {
      sections.push({ id: 'project_status', title: 'Project Status', icon: FolderKanban, component: ProjectStatusWidget, span: 'half', path: '/projects', module: 'delivery' });
      sections.push({ id: 'sla_alerts', title: 'SLA Alerts', icon: Shield, component: SlaAlertsWidgetWrapper, span: 'half', module: 'delivery' });
    }
    if (hasDeals && showFinance) {
      sections.push({ id: 'revenue_risk', title: 'Revenue Risk', icon: AlertTriangle, component: RevenueRiskWidgetWrapper, span: 'full', module: 'deals' });
    }
    if (hasLeads || hasDeals) {
      sections.push({ id: 'team_performance', title: 'Team Performance', icon: Users, component: TeamPerformanceWidget, span: 'half', module: 'leads' });
      sections.push({ id: 'target_progress', title: 'Target Progress', icon: Target, component: TargetProgressWidget, span: 'half', path: '/incentives', module: 'leads' });
    }
    // Prospect widgets
    if (hasLeads) {
      sections.push({ id: 'prospect_status', title: 'Prospect Status', icon: UserSearch, component: ProspectStatusWidget2, span: 'half', path: '/prospects', module: 'leads' });
      sections.push({ id: 'prospect_score', title: 'Hot / Warm / Cold', icon: UserSearch, component: ProspectScoreWidget, span: 'half', path: '/prospects', module: 'leads' });
      sections.push({ id: 'prospect_source', title: 'Prospects by Source', icon: UserSearch, component: ProspectSourceWidget, span: 'half', path: '/prospects', module: 'leads' });
      sections.push({ id: 'prospect_funnel', title: 'Prospect Conversion Funnel', icon: UserSearch, component: ProspectFunnelWidget, span: 'full', path: '/prospects', module: 'leads' });
      sections.push({ id: 'conversion_funnel', title: 'Prospect → Lead → Deal', icon: UserSearch, component: ConversionFunnelWidget, span: 'half', path: '/prospects', module: 'leads' });
      sections.push({ id: 'service_distribution', title: 'Service-wise Opportunities', icon: UserSearch, component: ServiceDistributionWidget, span: 'half', path: '/prospects', module: 'leads' });
    }

    if (hasDeals && showFinance) {
      sections.push({ id: 'revenue_breakdown', title: 'Revenue Breakdown', icon: TrendingUp, component: RevenueBreakdownWidget, span: 'half', path: '/closures', module: 'deals' });
    }

    sections.push({ id: 'ai_insights', title: 'AI Insights', icon: Zap, component: AIInsightsWidgetWrapper, span: 'half', module: 'dashboard' });
    sections.push({ id: 'recent_activity', title: 'Recent Activity', icon: History, component: RecentActivityWidget, span: 'half', module: 'dashboard' });

    if (role === 'lead_partner') {
      sections.push({ id: 'leads_submitted', title: 'My Leads Summary', icon: Send, component: LeadsSubmittedWidget, span: 'full', module: 'leads' });
    }

    return sections;
  }, [hasLeads, hasDeals, hasDelivery, hasTasks, showFinance, role]);

  return (
    <div className="space-y-5">
      {/* ── Scope & Controls Bar ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-muted/50 border border-border/40">
            <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
            <span className="text-[10px] font-medium text-muted-foreground">{scopeLabel} View</span>
          </div>
        </div>
        <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={() => setCustomizeOpen(true)}>
          <Settings2 className="h-3 w-3" />
          Customize
        </Button>
      </div>

      {/* ── KPI Cards Strip ── */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2.5">
          {Array.from({ length: 6 }).map((_, i) => <KPISkeleton key={i} />)}
        </div>
      ) : kpis ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2.5">
          {hasLeads && (
            <KPICard
              label="Leads" value={kpis.totalLeads} icon={Users} variant="primary"
              subtitle={`${kpis.newLeads} new`} trend={kpis.leadsTrend}
              onClick={() => navigate('/leads')}
            />
          )}
          {hasDeals && (
            <KPICard
              label="Deals" value={kpis.totalDeals} icon={Briefcase} variant="success"
              subtitle={`${kpis.activeDeals} active`} trend={kpis.dealsTrend}
              onClick={() => navigate('/closures')}
            />
          )}
          {hasDeals && showFinance && (
            <KPICard
              label="Revenue" value={formatCurrency(kpis.totalRevenue)} icon={TrendingUp} variant="success"
              trend={kpis.revenueTrend}
            />
          )}
          {hasLeads && kpis.hotProspects > 0 && (
            <KPICard
              label="Hot Prospects" value={kpis.hotProspects} icon={UserSearch} variant="warning"
              subtitle="Score ≥ 70" onClick={() => navigate('/prospects')}
            />
          )}
          {hasDelivery && (
            <KPICard
              label="Projects" value={kpis.activeProjects} icon={FolderKanban} variant="primary"
              subtitle={`${kpis.totalProjects} total · ${kpis.atRiskProjects} at risk`}
              onClick={() => navigate('/projects')}
            />
          )}
          {hasTasks && (
            <KPICard
              label="Tasks" value={kpis.totalTasks} icon={ListTodo} variant="default"
              subtitle={`${kpis.pendingTasks} pending`} trend={kpis.tasksTrend}
              onClick={() => navigate('/tasks')}
            />
          )}
          {hasTasks && (
            <KPICard
              label="Completed" value={kpis.completedTasks} icon={CheckCircle2} variant="success"
              progress={taskCompletionPct}
            />
          )}
          {hasTasks && kpis.overdueTasks > 0 && (
            <KPICard
              label="Overdue" value={kpis.overdueTasks} icon={AlertTriangle} variant="destructive"
              subtitle="Needs action"
            />
          )}
          {hasTime && kpis.totalHoursLogged > 0 && (
            <KPICard
              label="Hours" value={`${kpis.totalHoursLogged}h`} icon={Clock} variant="default"
              subtitle={`${kpis.billableHours}h billable`}
            />
          )}
          {hasTime && kpis.totalHoursLogged > 0 && (
            <KPICard
              label="Utilization" value={`${kpis.utilizationPercent}%`} icon={Activity}
              variant={kpis.utilizationPercent >= 70 ? 'success' : 'warning'}
              progress={kpis.utilizationPercent}
            />
          )}
        </div>
      ) : null}

      {/* ── Lead Discovery Widget ── */}
      {hasLeads && (
        <Suspense fallback={<WidgetFallback />}>
          <LeadDiscoveryWidget />
        </Suspense>
      )}

      {/* ── Detail Widgets Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {detailSections
          .filter(s => isSectionVisible(s.id))
          .map(section => {
            const Component = section.component;
            return (
              <div key={section.id} className={section.span === 'full' ? 'col-span-full' : ''}>
                <Suspense fallback={<WidgetFallback />}>
                  <Component />
                </Suspense>
              </div>
            );
          })}
      </div>

      {/* Empty state */}
      {!hasLeads && !hasDeals && !hasDelivery && !hasTasks && (
        <Card className="border-border/40">
          <CardContent className="py-10 text-center text-muted-foreground">
            <Target className="h-10 w-10 mx-auto mb-3 opacity-20" />
            <p className="text-sm font-medium">No modules available</p>
            <p className="text-xs mt-1">Contact your admin to get access.</p>
          </CardContent>
        </Card>
      )}

      {/* Customize panel — reuse existing */}
      <DashboardCustomizePanel
        open={customizeOpen}
        onOpenChange={setCustomizeOpen}
        availableWidgets={availableWidgets}
        activeWidgets={detailSections.filter(s => isSectionVisible(s.id)).map(s => s.id)}
        onToggleWidget={(id, enabled) => toggleSection(id, enabled)}
        savedViews={[]}
        onSaveView={() => {}}
        onDeleteView={() => {}}
        onReset={() => {
          setSectionVis({});
          saveSectionVisibility(userId, {});
        }}
      />
    </div>
  );
};
