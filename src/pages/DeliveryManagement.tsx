import React, { useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, FolderKanban, Layers, CalendarDays, CheckSquare, Zap, ClipboardList, Shield,
  Users, Activity, Timer, MessageSquare, FolderOpen, NotebookPen, BarChart3, TrendingUp, PieChart,
  AlertTriangle, Clock, CheckCircle2, Rocket, Headphones, MapPin, FileText, ArrowRight,
} from 'lucide-react';
import { useDeliveryRBAC } from '@/hooks/useDeliveryRBAC';
import { useDeliveryFilters } from '@/hooks/useDeliveryFilters';
import { useDeliveryDashboard } from '@/hooks/useDeliveryDashboard';

import DeliveryMgmtDashboard from '@/components/delivery-mgmt/DeliveryMgmtDashboard';
import EngineerDashboard from '@/components/delivery-mgmt/EngineerDashboard';
import TeamManagementTab from '@/components/delivery-mgmt/TeamManagementTab';
import WorkOrdersTab from '@/components/delivery-mgmt/WorkOrdersTab';
import ServiceRequestsTab from '@/components/delivery-mgmt/ServiceRequestsTab';
import DeploymentsTab from '@/components/delivery-mgmt/DeploymentsTab';
import FieldServiceTab from '@/components/delivery-mgmt/FieldServiceTab';
import SLAManagementTab from '@/components/delivery-mgmt/SLAManagementTab';

import DeliveryOverview from '@/components/delivery/DeliveryOverview';
import DeliverySprintView from '@/components/delivery/DeliverySprintView';
import DeliverySLATable from '@/components/delivery/DeliverySLATable';
import UtilizationReport from '@/components/delivery/UtilizationReport';
import DeliveryRiskView from '@/components/delivery/DeliveryRiskView';
import VelocityChart from '@/components/delivery/VelocityChart';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip as ReTooltip, ResponsiveContainer, PieChart as RePieChart,
  Pie, Cell, LineChart, Line, CartesianGrid, Legend,
} from 'recharts';

type Group = {
  label: string;
  icon: React.ElementType;
  items: { key: string; label: string; icon: React.ElementType }[];
};

const GROUPS: Group[] = [
  {
    label: 'Workspace',
    icon: FolderKanban,
    items: [
      { key: 'overview', label: 'Overview', icon: LayoutDashboard },
      { key: 'projects', label: 'Active Projects', icon: FolderKanban },
      { key: 'board', label: 'Kanban Board', icon: Layers },
      { key: 'calendar', label: 'Calendar', icon: CalendarDays },
    ],
  },
  {
    label: 'Execution',
    icon: CheckSquare,
    items: [
      { key: 'tasks', label: 'Tasks', icon: CheckSquare },
      { key: 'sprints', label: 'Milestones / Sprints', icon: Zap },
      { key: 'delivery', label: 'Delivery Tracking', icon: ClipboardList },
      { key: 'sla', label: 'SLA & Escalations', icon: Shield },
    ],
  },
  {
    label: 'Resources',
    icon: Users,
    items: [
      { key: 'utilization', label: 'Team Utilization', icon: Users },
      { key: 'workload', label: 'Workload', icon: Activity },
      { key: 'time', label: 'Time Tracking', icon: Timer },
    ],
  },
  {
    label: 'Collaboration',
    icon: MessageSquare,
    items: [
      { key: 'discussions', label: 'Discussions', icon: MessageSquare },
      { key: 'files', label: 'Files & Documentation', icon: FolderOpen },
      { key: 'notes', label: 'Shared Notes', icon: NotebookPen },
    ],
  },
  {
    label: 'Analytics',
    icon: PieChart,
    items: [
      { key: 'health', label: 'Project Health', icon: Activity },
      { key: 'delivery-reports', label: 'Delivery Reports', icon: BarChart3 },
      { key: 'productivity', label: 'Productivity', icon: TrendingUp },
    ],
  },
];

const DeliveryManagement: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { isEngineer, canManage } = useDeliveryRBAC();
  const view = params.get('view') || 'overview';

  const setView = (key: string) => {
    setParams({ view: key }, { replace: false });
  };

  // Engineer focused view (unchanged structure but cleaner)
  if (isEngineer) {
    return (
      <MainLayout allowedRoles={['admin', 'tenant_admin', 'founder', 'delivery', 'delivery_manager', 'operations_manager', 'operations_executive', 'project_manager', 'technical_engineer', 'support_itsm']}>
        <div className="mb-5">
          <h1 className="page-header">My Workspace</h1>
          <p className="page-subtitle">Your assigned work orders, visits, and tasks</p>
        </div>
        <EngineerDashboard />
      </MainLayout>
    );
  }

  return (
    <MainLayout allowedRoles={['admin', 'tenant_admin', 'founder', 'delivery', 'delivery_manager', 'operations_manager', 'operations_executive', 'project_manager', 'technical_engineer', 'support_itsm']}>
      <div className="flex gap-4 -mt-2">
        {/* Workflow nav */}
        <aside className="hidden md:block w-56 shrink-0">
          <div className="sticky top-2 bg-card border rounded-xl p-2">
            <ScrollArea className="max-h-[calc(100vh-140px)] pr-1">
              <div className="space-y-3">
                {GROUPS.map((g) => (
                  <div key={g.label}>
                    <div className="px-2 mb-1 flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                      <g.icon className="w-3 h-3" />
                      {g.label}
                    </div>
                    <div className="space-y-0.5">
                      {g.items.map((it) => {
                        const active = view === it.key;
                        return (
                          <button
                            key={it.key}
                            onClick={() => setView(it.key)}
                            className={cn(
                              'w-full flex items-center gap-2 px-2 py-1.5 text-xs rounded-md transition-colors text-left',
                              active
                                ? 'bg-primary/10 text-primary font-medium'
                                : 'text-foreground/70 hover:bg-muted hover:text-foreground',
                            )}
                          >
                            <it.icon className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{it.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1 min-w-0">
          {/* Mobile group selector */}
          <div className="md:hidden mb-3 -mx-1">
            <ScrollArea className="w-full">
              <div className="flex gap-1.5 px-1 pb-1">
                {GROUPS.flatMap(g => g.items).map(it => {
                  const active = view === it.key;
                  return (
                    <button
                      key={it.key}
                      onClick={() => setView(it.key)}
                      className={cn(
                        'flex items-center gap-1 px-2.5 py-1.5 text-[11px] rounded-full whitespace-nowrap border',
                        active ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground/70 border-border'
                      )}
                    >
                      <it.icon className="w-3 h-3" />
                      {it.label}
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </div>

          <ViewRenderer view={view} canManage={canManage} navigate={navigate} setView={setView} />
        </div>
      </div>
    </MainLayout>
  );
};

const ViewHeader: React.FC<{ title: string; subtitle?: string; actions?: React.ReactNode }> = ({ title, subtitle, actions }) => (
  <div className="mb-4 flex items-start justify-between gap-3">
    <div>
      <h1 className="page-header">{title}</h1>
      {subtitle && <p className="page-subtitle">{subtitle}</p>}
    </div>
    {actions}
  </div>
);

const ViewRenderer: React.FC<{ view: string; canManage: boolean; navigate: (to: string) => void; setView: (k: string) => void }> = ({ view, canManage, navigate, setView }) => {
  switch (view) {
    case 'overview':
      return <ProjectOverviewDashboard onNavigate={setView} />;
    case 'projects':
      return (
        <>
          <ViewHeader
            title="Active Projects"
            subtitle="All ongoing projects across the workspace"
            actions={<Button size="sm" onClick={() => navigate('/projects')}>Open Projects Page <ArrowRight className="w-3.5 h-3.5 ml-1" /></Button>}
          />
          <Card><CardContent className="p-4 text-sm text-muted-foreground">For the full project list with filters and creation, jump to the dedicated <a className="text-primary underline" href="/projects">Projects page</a>.</CardContent></Card>
        </>
      );
    case 'board':
      return (
        <>
          <ViewHeader title="Kanban Board" subtitle="Sprint board across active projects" />
          <DeliverySprintViewWithFilters />
        </>
      );
    case 'calendar':
      return (
        <>
          <ViewHeader title="Calendar" subtitle="Project deadlines, milestones and team availability" />
          <Placeholder icon={CalendarDays} title="Calendar view" description="Project calendar with milestones and due dates is coming soon. Use the Tasks page for date-based filtering today." onClick={() => navigate('/tasks')} cta="Open Tasks" />
        </>
      );
    case 'tasks':
      return (
        <>
          <ViewHeader title="Tasks" subtitle="All tasks with priority, assignees and status" actions={<Button size="sm" onClick={() => navigate('/tasks')}>Open Tasks <ArrowRight className="w-3.5 h-3.5 ml-1" /></Button>} />
          <Card><CardContent className="p-4 text-sm text-muted-foreground">Use the unified <a className="text-primary underline" href="/tasks">Tasks workspace</a> for kanban, list and detail views with dependencies.</CardContent></Card>
        </>
      );
    case 'sprints':
      return (
        <>
          <ViewHeader title="Milestones & Sprints" subtitle="Active sprints, milestones and velocity" />
          <DeliverySprintViewWithFilters />
          <div className="mt-4"><VelocityChart /></div>
        </>
      );
    case 'delivery':
      return (
        <>
          <ViewHeader title="Delivery Tracking" subtitle="Pending deliverables and delayed items" />
          <DeliveryMgmtDashboard />
        </>
      );
    case 'sla':
      return (
        <>
          <ViewHeader title="SLA & Escalations" subtitle="Live SLA timers, breach matrix and alerts" />
          <DeliverySLAWithFilters />
          {canManage && <div className="mt-4"><SLAManagementTab /></div>}
        </>
      );
    case 'utilization':
      return (
        <>
          <ViewHeader title="Team Utilization" subtitle="Workload, capacity and overload tracking" />
          <UtilizationReport />
        </>
      );
    case 'workload':
      return (
        <>
          <ViewHeader title="Workload Distribution" subtitle="Per-user assigned hours vs available capacity" />
          <UtilizationReport />
        </>
      );
    case 'time':
      return (
        <>
          <ViewHeader title="Time Tracking" subtitle="Approve and review timesheets" actions={<Button size="sm" onClick={() => navigate('/time-tracking')}>Master Tracker <ArrowRight className="w-3.5 h-3.5 ml-1" /></Button>} />
          <Card><CardContent className="p-4 text-sm text-muted-foreground">Open the dedicated <a className="text-primary underline" href="/time-tracking">Time Tracking</a> workspace for approvals and exports.</CardContent></Card>
        </>
      );
    case 'discussions':
      return (
        <>
          <ViewHeader title="Discussions" subtitle="Project conversations and team chat" />
          <Placeholder icon={MessageSquare} title="Project discussions" description="Threaded discussions for each project are coming soon." />
        </>
      );
    case 'files':
      return (
        <>
          <ViewHeader title="Files & Documentation" subtitle="Shared documents and project knowledge" actions={<Button size="sm" onClick={() => navigate('/documents')}>Open Documents <ArrowRight className="w-3.5 h-3.5 ml-1" /></Button>} />
          <Card><CardContent className="p-4 text-sm text-muted-foreground">All documentation, version history and sharing live in the <a className="text-primary underline" href="/documents">Documents</a> workspace.</CardContent></Card>
        </>
      );
    case 'notes':
      return (
        <>
          <ViewHeader title="Shared Notes" subtitle="Notes shared across projects and teams" actions={<Button size="sm" onClick={() => navigate('/notes/shared_with_me')}>Open Notes <ArrowRight className="w-3.5 h-3.5 ml-1" /></Button>} />
          <Card><CardContent className="p-4 text-sm text-muted-foreground">Manage shared notes from the <a className="text-primary underline" href="/notes/shared_with_me">Notes</a> workspace.</CardContent></Card>
        </>
      );
    case 'health':
      return (
        <>
          <ViewHeader title="Project Health" subtitle="Risk, momentum and health indicators" />
          <DeliveryRiskWithFilters />
        </>
      );
    case 'delivery-reports':
      return (
        <>
          <ViewHeader title="Delivery Reports" subtitle="Trends across deliveries, velocity and quality" />
          <VelocityChart />
        </>
      );
    case 'productivity':
      return (
        <>
          <ViewHeader title="Productivity" subtitle="Throughput and team productivity scores" />
          <UtilizationReport />
        </>
      );
    default:
      return <ProjectOverviewDashboard onNavigate={setView} />;
  }
};

/* ---------- Helper wrappers that need the filter hook ---------- */
const DeliverySprintViewWithFilters: React.FC = () => {
  const filterState = useDeliveryFilters();
  return <DeliverySprintView filters={filterState.filters} />;
};
const DeliverySLAWithFilters: React.FC = () => {
  const filterState = useDeliveryFilters();
  return <DeliverySLATable filters={filterState.filters} />;
};
const DeliveryRiskWithFilters: React.FC = () => {
  const filterState = useDeliveryFilters();
  return <DeliveryRiskView filters={filterState.filters} />;
};

/* ---------- Empty state helper ---------- */
const Placeholder: React.FC<{ icon: React.ElementType; title: string; description: string; onClick?: () => void; cta?: string }> = ({ icon: Icon, title, description, onClick, cta }) => (
  <Card>
    <CardContent className="p-10 flex flex-col items-center justify-center text-center">
      <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-3">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold mb-1">{title}</h3>
      <p className="text-xs text-muted-foreground max-w-md mb-4">{description}</p>
      {cta && onClick && <Button size="sm" variant="outline" onClick={onClick}>{cta}</Button>}
    </CardContent>
  </Card>
);

/* ---------- Project Overview Dashboard ---------- */
const ProjectOverviewDashboard: React.FC<{ onNavigate: (k: string) => void }> = ({ onNavigate }) => {
  const filterState = useDeliveryFilters();
  const { kpis: stats, isLoading } = useDeliveryDashboard(filterState.filters as any);

  const kpis = useMemo(() => ([
    { label: 'Active Projects', value: stats?.activeProjects ?? 0, icon: FolderKanban, color: 'text-primary', bg: 'bg-primary/10', click: () => onNavigate('projects') },
    { label: 'Delayed Projects', value: stats?.delayedProjects ?? 0, icon: AlertTriangle, color: 'text-destructive', bg: 'bg-destructive/10', click: () => onNavigate('health') },
    { label: 'Completed Tasks', value: (stats?.totalTasks ?? 0) - (stats?.overdueTasks ?? 0), icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-500/10', click: () => onNavigate('tasks') },
    { label: 'SLA Compliance', value: `${stats?.slaCompliancePercent ?? 0}%`, icon: Shield, color: 'text-amber-600', bg: 'bg-amber-500/10', click: () => onNavigate('sla') },
    { label: 'Team Utilization', value: `${stats?.teamUtilizationPercent ?? 0}%`, icon: Users, color: 'text-indigo-600', bg: 'bg-indigo-500/10', click: () => onNavigate('utilization') },
  ]), [stats, onNavigate]);

  const progressData = (stats?.statusDistribution || []).map((s: any) => ({ name: s.status, progress: s.count }));
  const workloadData = (stats?.statusDistribution || []).map((s: any) => ({ name: s.status, value: s.count }));
  const trendData = (stats?.upcomingDeadlines || []).map((d: any) => ({ period: d.project_name?.slice(0, 10) || '', delivered: 0, delayed: 1 }));

  const chartColors = ['hsl(var(--primary))', 'hsl(262, 83%, 58%)', 'hsl(199, 89%, 48%)', 'hsl(142, 71%, 45%)', 'hsl(38, 92%, 50%)'];

  return (
    <div>
      <ViewHeader title="Project Overview" subtitle="High-level health of all projects, teams and SLA performance" />

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-4">
        {kpis.map((k) => (
          <button
            key={k.label}
            onClick={k.click}
            className="text-left bg-card border rounded-xl p-3 hover:shadow-md hover:border-primary/30 transition-all"
          >
            <div className="flex items-center justify-between mb-2">
              <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', k.bg)}>
                <k.icon className={cn('w-4 h-4', k.color)} />
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/40" />
            </div>
            <div className="text-2xl font-bold leading-tight">{isLoading ? '—' : k.value}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">{k.label}</div>
          </button>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid lg:grid-cols-3 gap-3 mb-4">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Project Progress</CardTitle></CardHeader>
          <CardContent>
            {progressData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={progressData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <ReTooltip />
                  <Bar dataKey="progress" radius={[6, 6, 0, 0]}>
                    {progressData.map((_: any, i: number) => (
                      <Cell key={i} fill={chartColors[i % chartColors.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-xs text-muted-foreground py-12">No project progress data yet</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Workload Distribution</CardTitle></CardHeader>
          <CardContent>
            {workloadData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <RePieChart>
                  <Pie data={workloadData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
                    {workloadData.map((_: any, i: number) => (
                      <Cell key={i} fill={chartColors[i % chartColors.length]} />
                    ))}
                  </Pie>
                  <ReTooltip />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                </RePieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-xs text-muted-foreground py-12">No workload data yet</div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mb-4">
        <CardHeader className="pb-2"><CardTitle className="text-sm">Delivery Trend</CardTitle></CardHeader>
        <CardContent>
          {trendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="period" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <ReTooltip />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Line type="monotone" dataKey="delivered" stroke="hsl(142, 71%, 45%)" strokeWidth={2} />
                <Line type="monotone" dataKey="delayed" stroke="hsl(var(--destructive))" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center text-xs text-muted-foreground py-10">No delivery trend data yet</div>
          )}
        </CardContent>
      </Card>

      {/* Quick navigation row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {[
          { label: 'Open Tasks', icon: CheckSquare, key: 'tasks' },
          { label: 'Sprints', icon: Zap, key: 'sprints' },
          { label: 'SLA Tracking', icon: Shield, key: 'sla' },
          { label: 'Utilization', icon: Users, key: 'utilization' },
        ].map((q) => (
          <button
            key={q.key}
            onClick={() => onNavigate(q.key)}
            className="flex items-center gap-2 bg-card border rounded-lg px-3 py-2 hover:border-primary/40 transition-colors text-left"
          >
            <q.icon className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium">{q.label}</span>
            <ArrowRight className="w-3 h-3 ml-auto text-muted-foreground" />
          </button>
        ))}
      </div>
    </div>
  );
};

export default DeliveryManagement;
