import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { usePermissions } from '@/hooks/usePermissions';
import { useDashboardKPIs } from '@/hooks/useDashboardKPIs';
import { useDashboardFilter } from '@/contexts/DashboardFilterContext';
import { formatCurrency } from '@/lib/formatters';
import {
  Users, Briefcase, TrendingUp, FolderKanban, ListTodo, Clock,
  AlertTriangle, CheckCircle2, Activity, Target, UserSearch,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface KPICardProps {
  label: string;
  value: string | number;
  icon: React.ElementType;
  subtitle?: string;
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'destructive';
  badge?: { label: string; variant: 'default' | 'destructive' | 'secondary' | 'outline' };
}

const variantStyles = {
  default: { card: 'border-border/60', icon: 'bg-muted text-muted-foreground' },
  primary: { card: 'border-primary/20', icon: 'bg-primary/10 text-primary' },
  success: { card: 'border-success/20', icon: 'bg-success/10 text-success' },
  warning: { card: 'border-warning/20', icon: 'bg-warning/10 text-warning' },
  destructive: { card: 'border-destructive/20', icon: 'bg-destructive/10 text-destructive' },
};

const KPICard: React.FC<KPICardProps> = ({ label, value, icon: Icon, subtitle, variant = 'default', badge }) => (
  <Card className={cn('h-full', variantStyles[variant].card)}>
    <CardContent className="p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
          <p className="text-xl font-bold mt-0.5">{value}</p>
          {subtitle && <p className="text-[10px] text-muted-foreground mt-0.5">{subtitle}</p>}
          {badge && (
            <Badge variant={badge.variant} className="text-[10px] h-4 px-1.5 mt-1">{badge.label}</Badge>
          )}
        </div>
        <div className={cn('w-8 h-8 rounded-md flex items-center justify-center shrink-0', variantStyles[variant].icon)}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
    </CardContent>
  </Card>
);

const KPISkeleton: React.FC = () => (
  <Card className="h-full border-border/60">
    <CardContent className="p-3 space-y-2">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-6 w-16" />
      <Skeleton className="h-3 w-24" />
    </CardContent>
  </Card>
);

const DashboardKPISection: React.FC = () => {
  const { kpis, isLoading } = useDashboardKPIs();
  const { canAccessModule, canSeeFinance, dataScope } = usePermissions();
  const { preset } = useDashboardFilter();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {Array.from({ length: 6 }).map((_, i) => <KPISkeleton key={i} />)}
        </div>
      </div>
    );
  }

  if (!kpis) return null;

  const scopeLabel = dataScope === 'all' ? 'All Data' : dataScope === 'team' ? 'Team Data' : 'My Data';

  // Build sections based on access
  const salesCards: KPICardProps[] = [];
  const deliveryCards: KPICardProps[] = [];
  const taskCards: KPICardProps[] = [];
  const timeCards: KPICardProps[] = [];

  // Sales KPIs
  if (canAccessModule('leads')) {
    salesCards.push({
      label: 'Total Leads', value: kpis.totalLeads, icon: Users, variant: 'primary',
      subtitle: `${kpis.newLeads} new`,
      badge: kpis.newLeads > 0 ? { label: `${kpis.newLeads} new`, variant: 'default' } : undefined,
    });
    if (kpis.hotProspects > 0) {
      salesCards.push({
        label: 'Hot Prospects', value: kpis.hotProspects, icon: UserSearch, variant: 'warning',
        subtitle: 'Score ≥ 70',
      });
    }
  }

  if (canAccessModule('deals')) {
    salesCards.push({
      label: 'Total Deals', value: kpis.totalDeals, icon: Briefcase, variant: 'success',
      subtitle: `${kpis.activeDeals} active`,
    });
    if (canSeeFinance) {
      salesCards.push({
        label: 'Revenue', value: formatCurrency(kpis.totalRevenue), icon: TrendingUp, variant: 'success',
        subtitle: `${kpis.totalDeals} deals`,
      });
    }
  }

  // Delivery KPIs
  if (canAccessModule('delivery')) {
    deliveryCards.push({
      label: 'Active Projects', value: kpis.activeProjects, icon: FolderKanban, variant: 'primary',
      subtitle: `${kpis.totalProjects} total`,
    });
    if (kpis.atRiskProjects > 0) {
      deliveryCards.push({
        label: 'At Risk', value: kpis.atRiskProjects, icon: AlertTriangle, variant: 'destructive',
        subtitle: 'Projects needing attention',
      });
    }
  }

  // Task KPIs
  if (canAccessModule('tasks')) {
    taskCards.push({
      label: 'Total Tasks', value: kpis.totalTasks, icon: ListTodo, variant: 'default',
      subtitle: `${kpis.pendingTasks} pending`,
    });
    taskCards.push({
      label: 'Completed', value: kpis.completedTasks, icon: CheckCircle2, variant: 'success',
      subtitle: kpis.totalTasks > 0 ? `${Math.round((kpis.completedTasks / kpis.totalTasks) * 100)}% done` : '0% done',
    });
    if (kpis.overdueTasks > 0) {
      taskCards.push({
        label: 'Overdue', value: kpis.overdueTasks, icon: AlertTriangle, variant: 'destructive',
        subtitle: 'Needs immediate action',
        badge: { label: 'Urgent', variant: 'destructive' },
      });
    }
  }

  // Time KPIs
  if (canAccessModule('tasks') || canAccessModule('delivery')) {
    timeCards.push({
      label: 'Hours Logged', value: `${kpis.totalHoursLogged}h`, icon: Clock, variant: 'default',
      subtitle: `${kpis.billableHours}h billable`,
    });
    if (kpis.totalHoursLogged > 0) {
      timeCards.push({
        label: 'Utilization', value: `${kpis.utilizationPercent}%`, icon: Activity, variant: kpis.utilizationPercent >= 70 ? 'success' : 'warning',
        subtitle: 'Billable ratio',
      });
    }
  }

  const sections = [
    { title: 'Sales & Pipeline', cards: salesCards, module: 'leads' },
    { title: 'Delivery & Projects', cards: deliveryCards, module: 'delivery' },
    { title: 'Tasks & Productivity', cards: taskCards, module: 'tasks' },
    { title: 'Time Tracking', cards: timeCards, module: 'tasks' },
  ].filter(s => s.cards.length > 0);

  return (
    <div className="space-y-4">
      {/* Scope indicator */}
      <div className="flex items-center gap-2">
        <Badge variant="secondary" className="text-[10px] h-5">{scopeLabel}</Badge>
        <Badge variant="outline" className="text-[10px] h-5">
          {preset === 'today' ? 'Today' : preset === 'current_month' ? 'This Month' : preset === 'last_month' ? 'Last Month' : 'Custom Range'}
        </Badge>
      </div>

      {sections.map(section => (
        <div key={section.title}>
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{section.title}</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
            {section.cards.map(card => (
              <KPICard key={card.label} {...card} />
            ))}
          </div>
        </div>
      ))}

      {sections.length === 0 && (
        <Card className="border-border/60">
          <CardContent className="py-8 text-center text-muted-foreground">
            <Target className="h-8 w-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No modules available for your role</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default DashboardKPISection;
