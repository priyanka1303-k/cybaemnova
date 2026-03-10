import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { isManagerRole } from '@/types/crm';
import { useLeads } from '@/hooks/useLeads';
import { useClosures } from '@/hooks/useClosures';
import { useProspects } from '@/hooks/useProspects';
import { useTasks } from '@/hooks/useTasks';
import { useProjects } from '@/hooks/useProjects';
import { useTimeEntries } from '@/hooks/useTimeEntries';
import { useMyPerformance } from '@/hooks/usePerformance';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/lib/formatters';
import {
  Users, Briefcase, UserSearch, ListTodo, Target, FolderKanban,
  Clock, Gift, ArrowRight, TrendingUp, AlertCircle, CheckCircle2,
  LayoutDashboard,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ModuleCardProps {
  icon: React.ElementType;
  label: string;
  count: number;
  subtitle: string;
  color: string;
  bgColor: string;
  path: string;
  badge?: { label: string; variant: 'default' | 'destructive' | 'secondary' | 'outline' };
  progress?: number;
}

const ModuleCard: React.FC<ModuleCardProps> = ({
  icon: Icon, label, count, subtitle, color, bgColor, path, badge, progress,
}) => {
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate(path)}
      className="flex items-start gap-3 p-3 rounded-lg border border-border/50 bg-card hover:bg-accent/50 hover:border-primary/20 transition-all text-left w-full group"
    >
      <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center shrink-0', bgColor)}>
        <Icon className={cn('h-4.5 w-4.5', color)} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold truncate">{label}</p>
          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
        </div>
        <p className="text-xl font-bold mt-0.5 leading-tight">{count}</p>
        <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{subtitle}</p>
        {badge && (
          <Badge variant={badge.variant} className="text-[10px] h-4 px-1.5 mt-1">
            {badge.label}
          </Badge>
        )}
        {progress !== undefined && (
          <div className="mt-1.5">
            <Progress value={progress} className="h-1.5" />
            <p className="text-[10px] text-muted-foreground mt-0.5">{Math.round(progress)}% achieved</p>
          </div>
        )}
      </div>
    </button>
  );
};

const ModuleSummaryWidget: React.FC = () => {
  const { user, role } = useAuth();
  const isManager = isManagerRole(role);
  const today = new Date().toISOString().split('T')[0];

  // Data hooks — RLS handles role-based filtering
  const { leads } = useLeads();
  const { closures } = useClosures();
  const { prospects } = useProspects();
  const { tasks } = useTasks();
  const { projects } = useProjects();
  const { stats: timeStats } = useTimeEntries({ userId: user?.id, dateFrom: today, dateTo: today });
  const { myPerformance } = useMyPerformance();

  const { data: incentives } = useQuery({
    queryKey: ['dashboard_incentives', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase
        .from('incentive_calculations')
        .select('total_incentive, status')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);
      return data || [];
    },
    enabled: !!user?.id,
  });

  // Computed stats
  const newLeads = leads.filter(l => l.call_status === 'new').length;
  const activeDeals = closures.filter(c => c.payment_status !== 'paid').length;
  const totalRevenue = closures.reduce((sum, c) => sum + (c.amount || 0), 0);
  const hotProspects = prospects.filter(p => (p as any).score >= 70).length;
  const pendingTasks = tasks.filter(t => t.status === 'open' || t.status === 'in_progress').length;
  const overdueTasks = tasks.filter(t => t.status === 'overdue' || (t.status !== 'done' && t.status !== 'cancelled' && t.due_date && new Date(t.due_date) < new Date())).length;
  const activeProjects = projects.filter(p => p.status === 'active').length;
  const totalIncentive = incentives?.reduce((sum, i) => sum + (i.total_incentive || 0), 0) || 0;
  const pendingIncentives = incentives?.filter(i => i.status === 'pending').length || 0;

  const dailyTarget = myPerformance?.dealsToday || 0;
  const targetPercent = dailyTarget > 0 ? Math.min((dailyTarget / 3) * 100, 100) : 0;

  // Define which modules are visible per role
  const showLeads = ['admin', 'tenant_admin', 'founder', 'sales_manager', 'sales_executive', 'lead_partner'].includes(role || '');
  const showDeals = ['admin', 'tenant_admin', 'founder', 'sales_manager', 'sales_executive', 'accounts'].includes(role || '');
  const showProspects = ['admin', 'tenant_admin', 'founder', 'sales_manager', 'sales_executive'].includes(role || '');
  const showTasks = true; // all roles
  const showTargets = ['admin', 'tenant_admin', 'founder', 'sales_manager', 'sales_executive'].includes(role || '');
  const showProjects = ['admin', 'tenant_admin', 'founder', 'delivery', 'delivery_manager', 'project_manager'].includes(role || '');
  const showTime = ['admin', 'tenant_admin', 'founder', 'delivery', 'delivery_manager', 'project_manager'].includes(role || '');
  const showIncentives = ['admin', 'tenant_admin', 'founder', 'sales_manager', 'sales_executive', 'accounts'].includes(role || '');

  const modules: ModuleCardProps[] = [];

  if (showLeads) {
    modules.push({
      icon: Users, label: 'Leads', count: leads.length,
      subtitle: isManager ? `${newLeads} new · Team total` : `${newLeads} new`,
      color: 'text-primary', bgColor: 'bg-primary/10', path: '/leads',
      badge: newLeads > 0 ? { label: `${newLeads} new`, variant: 'default' } : undefined,
    });
  }

  if (showDeals) {
    modules.push({
      icon: Briefcase, label: 'Deals', count: closures.length,
      subtitle: isManager ? `${activeDeals} active · ${formatCurrency(totalRevenue)}` : `${activeDeals} active`,
      color: 'text-success', bgColor: 'bg-success/10', path: '/closures',
      badge: activeDeals > 0 ? { label: `${activeDeals} active`, variant: 'secondary' } : undefined,
    });
  }

  if (showProspects) {
    modules.push({
      icon: UserSearch, label: 'Prospects', count: prospects.length,
      subtitle: hotProspects > 0 ? `${hotProspects} hot prospects` : 'Pipeline prospects',
      color: 'text-orange-500', bgColor: 'bg-orange-500/10', path: '/prospects',
      badge: hotProspects > 0 ? { label: `${hotProspects} hot`, variant: 'destructive' } : undefined,
    });
  }

  if (showTasks) {
    modules.push({
      icon: ListTodo, label: 'Tasks', count: tasks.length,
      subtitle: overdueTasks > 0 ? `${pendingTasks} pending · ${overdueTasks} overdue` : `${pendingTasks} pending`,
      color: 'text-blue-500', bgColor: 'bg-blue-500/10', path: '/tasks',
      badge: overdueTasks > 0 ? { label: `${overdueTasks} overdue`, variant: 'destructive' } : undefined,
    });
  }

  if (showTargets) {
    modules.push({
      icon: Target, label: 'Targets', count: dailyTarget,
      subtitle: 'Deals closed today',
      color: 'text-violet-500', bgColor: 'bg-violet-500/10', path: '/incentives',
      progress: targetPercent,
    });
  }

  if (showProjects) {
    modules.push({
      icon: FolderKanban, label: 'Projects', count: projects.length,
      subtitle: `${activeProjects} active projects`,
      color: 'text-amber-500', bgColor: 'bg-amber-500/10', path: '/projects',
      badge: activeProjects > 0 ? { label: `${activeProjects} active`, variant: 'secondary' } : undefined,
    });
  }

  if (showTime) {
    modules.push({
      icon: Clock, label: 'Time Tracker', count: parseFloat(String(timeStats.totalHours)) || 0,
      subtitle: `${timeStats.billableHours}h billable today`,
      color: 'text-cyan-500', bgColor: 'bg-cyan-500/10', path: '/projects',
    });
  }

  if (showIncentives) {
    modules.push({
      icon: Gift, label: 'Incentives', count: incentives?.length || 0,
      subtitle: totalIncentive > 0 ? `Earned ${formatCurrency(totalIncentive)}` : 'No incentives yet',
      color: 'text-emerald-500', bgColor: 'bg-emerald-500/10', path: '/incentives',
      badge: pendingIncentives > 0 ? { label: `${pendingIncentives} pending`, variant: 'outline' } : undefined,
    });
  }

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2.5 px-3 pb-1">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <LayoutDashboard className="h-3.5 w-3.5" />
            My Overview
          </CardTitle>
          <Badge variant="outline" className="text-[10px] h-4 px-1.5">
            {isManager ? 'Team View' : 'My Data'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {modules.map((mod) => (
            <ModuleCard key={mod.label} {...mod} />
          ))}
        </div>
        {modules.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <LayoutDashboard className="h-8 w-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No modules available for your role</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ModuleSummaryWidget;
