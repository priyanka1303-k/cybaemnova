import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { usePermissions } from '@/hooks/usePermissions';
import { useDashboardKPIs } from '@/hooks/useDashboardKPIs';
import { useDashboardFilter } from '@/contexts/DashboardFilterContext';
import { formatCurrency } from '@/lib/formatters';
import {
  Users, Briefcase, TrendingUp, TrendingDown, FolderKanban, ListTodo,
  Clock, AlertTriangle, CheckCircle2, Activity, UserSearch, ArrowUpRight,
  ArrowDownRight, Minus, Target,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── KPI Card ────────────────────────────────────────────────

interface KPICardProps {
  label: string;
  value: string | number;
  icon: React.ElementType;
  subtitle?: string;
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'destructive';
  badge?: { label: string; variant: 'default' | 'destructive' | 'secondary' | 'outline' };
  trend?: number; // percentage, positive = up
  progress?: number; // 0-100
}

const variantConfig = {
  default: {
    card: 'border-border/50 bg-card',
    icon: 'bg-muted/80 text-muted-foreground',
    glow: '',
  },
  primary: {
    card: 'border-primary/15 bg-gradient-to-br from-primary/[0.03] to-transparent',
    icon: 'bg-primary/10 text-primary',
    glow: 'shadow-[0_0_20px_-8px_hsl(var(--primary)/0.15)]',
  },
  success: {
    card: 'border-success/15 bg-gradient-to-br from-success/[0.03] to-transparent',
    icon: 'bg-success/10 text-success',
    glow: 'shadow-[0_0_20px_-8px_hsl(var(--success)/0.15)]',
  },
  warning: {
    card: 'border-warning/15 bg-gradient-to-br from-warning/[0.03] to-transparent',
    icon: 'bg-warning/10 text-warning',
    glow: '',
  },
  destructive: {
    card: 'border-destructive/15 bg-gradient-to-br from-destructive/[0.03] to-transparent',
    icon: 'bg-destructive/10 text-destructive',
    glow: '',
  },
};

const TrendIndicator: React.FC<{ value: number }> = ({ value }) => {
  if (value === 0) return (
    <span className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
      <Minus className="h-2.5 w-2.5" /> 0%
    </span>
  );
  const isUp = value > 0;
  return (
    <span className={cn(
      'inline-flex items-center gap-0.5 text-[10px] font-medium',
      isUp ? 'text-success' : 'text-destructive'
    )}>
      {isUp ? <ArrowUpRight className="h-2.5 w-2.5" /> : <ArrowDownRight className="h-2.5 w-2.5" />}
      {Math.abs(value)}%
    </span>
  );
};

const KPICard: React.FC<KPICardProps> = ({
  label, value, icon: Icon, subtitle, variant = 'default', badge, trend, progress,
}) => {
  const vc = variantConfig[variant];
  return (
    <Card className={cn('h-full transition-all hover:shadow-md', vc.card, vc.glow)}>
      <CardContent className="p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                {label}
              </p>
              {badge && (
                <Badge variant={badge.variant} className="text-[9px] h-3.5 px-1 leading-none shrink-0">
                  {badge.label}
                </Badge>
              )}
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <p className="text-2xl font-bold tracking-tight leading-none">{value}</p>
              {trend !== undefined && <TrendIndicator value={trend} />}
            </div>
            {subtitle && (
              <p className="text-[11px] text-muted-foreground mt-1.5 leading-tight">{subtitle}</p>
            )}
            {progress !== undefined && (
              <div className="mt-2">
                <Progress value={progress} className="h-1.5" />
                <p className="text-[10px] text-muted-foreground mt-0.5">{Math.round(progress)}% complete</p>
              </div>
            )}
          </div>
          <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center shrink-0', vc.icon)}>
            <Icon className="w-4 h-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// ─── Skeleton ────────────────────────────────────────────────

const KPISkeleton: React.FC = () => (
  <Card className="h-full border-border/40">
    <CardContent className="p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-2 flex-1">
          <Skeleton className="h-2.5 w-16" />
          <Skeleton className="h-7 w-12" />
          <Skeleton className="h-2.5 w-24" />
        </div>
        <Skeleton className="h-9 w-9 rounded-lg shrink-0" />
      </div>
    </CardContent>
  </Card>
);

// ─── Section Header ─────────────────────────────────────────

interface SectionProps {
  title: string;
  icon: React.ElementType;
  count?: number;
  children: React.ReactNode;
}

const KPISection: React.FC<SectionProps> = ({ title, icon: SIcon, count, children }) => (
  <div className="space-y-2">
    <div className="flex items-center gap-2">
      <SIcon className="h-3.5 w-3.5 text-muted-foreground" />
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{title}</h3>
      {count !== undefined && (
        <Badge variant="outline" className="text-[9px] h-4 px-1.5 ml-auto">{count} items</Badge>
      )}
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
      {children}
    </div>
  </div>
);

// ─── Main Component ─────────────────────────────────────────

const DashboardKPISection: React.FC = () => {
  const { kpis, isLoading } = useDashboardKPIs();
  const { canAccessModule, canSeeFinance, dataScope } = usePermissions();
  const { preset } = useDashboardFilter();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
        {Array.from({ length: 8 }).map((_, i) => <KPISkeleton key={i} />)}
      </div>
    );
  }

  if (!kpis) return null;

  const scopeLabel = dataScope === 'all' ? 'Organization' : dataScope === 'team' ? 'Team' : 'Personal';

  const hasSales = canAccessModule('leads') || canAccessModule('deals');
  const hasDeliveryAccess = canAccessModule('delivery');
  const hasTaskAccess = canAccessModule('tasks');
  const hasTime = hasTaskAccess || hasDeliveryAccess;

  const taskCompletionPct = kpis.totalTasks > 0
    ? Math.round((kpis.completedTasks / kpis.totalTasks) * 100)
    : 0;

  return (
    <div className="space-y-5">
      {/* Scope bar */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-muted/50 border border-border/40">
          <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
          <span className="text-[10px] font-medium text-muted-foreground">{scopeLabel} View</span>
        </div>
      </div>

      {/* Sales & Pipeline */}
      {hasSales && (
        <KPISection title="Sales & Pipeline" icon={TrendingUp}>
          {canAccessModule('leads') && (
            <KPICard
              label="Leads" value={kpis.totalLeads} icon={Users} variant="primary"
              subtitle={`${kpis.newLeads} new this period`}
              trend={kpis.leadsTrend}
              badge={kpis.newLeads > 0 ? { label: `${kpis.newLeads} new`, variant: 'default' } : undefined}
            />
          )}
          {canAccessModule('deals') && (
            <KPICard
              label="Deals" value={kpis.totalDeals} icon={Briefcase} variant="success"
              subtitle={`${kpis.activeDeals} in progress`}
              trend={kpis.dealsTrend}
            />
          )}
          {canAccessModule('deals') && canSeeFinance && (
            <KPICard
              label="Revenue" value={formatCurrency(kpis.totalRevenue)} icon={TrendingUp} variant="success"
              subtitle={`From ${kpis.totalDeals} deals`}
              trend={kpis.revenueTrend}
            />
          )}
          {canAccessModule('leads') && kpis.hotProspects > 0 && (
            <KPICard
              label="Hot Prospects" value={kpis.hotProspects} icon={UserSearch} variant="warning"
              subtitle="AI score ≥ 70"
            />
          )}
        </KPISection>
      )}

      {/* Delivery & Projects */}
      {hasDeliveryAccess && (
        <KPISection title="Delivery & Projects" icon={FolderKanban} count={kpis.totalProjects}>
          <KPICard
            label="Active" value={kpis.activeProjects} icon={FolderKanban} variant="primary"
            subtitle={`of ${kpis.totalProjects} total projects`}
          />
          {kpis.atRiskProjects > 0 && (
            <KPICard
              label="At Risk" value={kpis.atRiskProjects} icon={AlertTriangle} variant="destructive"
              subtitle="Delayed or at risk"
              badge={{ label: 'Action needed', variant: 'destructive' }}
            />
          )}
        </KPISection>
      )}

      {/* Tasks & Productivity */}
      {hasTaskAccess && (
        <KPISection title="Tasks & Productivity" icon={ListTodo} count={kpis.totalTasks}>
          <KPICard
            label="Tasks" value={kpis.totalTasks} icon={ListTodo} variant="default"
            subtitle={`${kpis.pendingTasks} pending`}
            trend={kpis.tasksTrend}
          />
          <KPICard
            label="Completed" value={kpis.completedTasks} icon={CheckCircle2} variant="success"
            progress={taskCompletionPct}
          />
          {kpis.overdueTasks > 0 && (
            <KPICard
              label="Overdue" value={kpis.overdueTasks} icon={AlertTriangle} variant="destructive"
              subtitle="Needs immediate action"
              badge={{ label: 'Urgent', variant: 'destructive' }}
            />
          )}
        </KPISection>
      )}

      {/* Time Tracking */}
      {hasTime && kpis.totalHoursLogged > 0 && (
        <KPISection title="Time Tracking" icon={Clock}>
          <KPICard
            label="Hours Logged" value={`${kpis.totalHoursLogged}h`} icon={Clock} variant="default"
            subtitle={`${kpis.billableHours}h billable`}
          />
          <KPICard
            label="Utilization" value={`${kpis.utilizationPercent}%`}
            icon={Activity}
            variant={kpis.utilizationPercent >= 70 ? 'success' : 'warning'}
            subtitle="Billable ratio"
            progress={kpis.utilizationPercent}
          />
        </KPISection>
      )}

      {/* Empty state */}
      {!hasSales && !hasDeliveryAccess && !hasTaskAccess && (
        <Card className="border-border/40">
          <CardContent className="py-10 text-center text-muted-foreground">
            <Target className="h-10 w-10 mx-auto mb-3 opacity-20" />
            <p className="text-sm font-medium">No modules available</p>
            <p className="text-xs mt-1">Contact your admin to get access to dashboard modules.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default DashboardKPISection;
