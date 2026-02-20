import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { FolderKanban, CheckCircle2, Users, AlertTriangle, Loader2, Clock } from 'lucide-react';
import { useReportData } from '@/hooks/useReportData';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface Props { filters: Record<string, string>; }

const ProjectReports: React.FC<Props> = ({ filters }) => {
  const { projectsSummary, tasksSummary, isLoading } = useReportData(filters);

  // Fetch real projects list
  const { data: projectsList } = useQuery({
    queryKey: ['report-projects-list'],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from('projects')
        .select('id, name, status, budget, actual_cost, start_date, end_date, client_id')
        .or('is_deleted.is.null,is_deleted.eq.false')
        .order('created_at', { ascending: false })
        .limit(10);
      return (data ?? []) as any[];
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-muted-foreground text-sm">Loading live data…</span>
      </div>
    );
  }

  const ps = projectsSummary as any;
  const ts = tasksSummary as any;
  const projects = projectsList ?? [];

  const totalProjects = ps.total_projects ?? 0;
  const activeProjects = ps.active_projects ?? 0;
  const completedProjects = ps.completed_projects ?? 0;
  const atRiskProjects = ps.at_risk_projects ?? 0;

  const totalTasks = ts.total_tasks ?? 0;
  const completedTasks = ts.completed_tasks ?? 0;
  const overdueTasks = ts.overdue_tasks ?? 0;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const statusData = [
    { name: 'Active', value: activeProjects, color: 'bg-primary' },
    { name: 'Completed', value: completedProjects, color: 'bg-success' },
    { name: 'At Risk', value: atRiskProjects, color: 'bg-amber-500' },
    { name: 'On Hold', value: ps.on_hold_projects ?? 0, color: 'bg-muted-foreground' },
    { name: 'Cancelled', value: ps.cancelled_projects ?? 0, color: 'bg-destructive' },
  ];

  const getStatusVariant = (status: string) => {
    if (status === 'completed') return 'default';
    if (status === 'at_risk') return 'destructive';
    if (status === 'on_hold') return 'secondary';
    if (status === 'cancelled') return 'destructive';
    return 'secondary';
  };

  const fmtCurrency = (n: number) => n ? `₹${(n / 100000).toFixed(1)}L` : '—';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KPICard label="Total Projects" value={String(totalProjects)} icon={FolderKanban} />
        <KPICard label="Active Projects" value={String(activeProjects)} positive icon={FolderKanban} />
        <KPICard label="Tasks Done" value={`${completionRate}%`} positive={completionRate >= 70} icon={CheckCircle2} />
        <KPICard label="Overdue Tasks" value={String(overdueTasks)} positive={overdueTasks === 0} icon={AlertTriangle} />
      </div>

      {/* Project Status Distribution */}
      <ReportCard title="Projects by Status" subtitle="Current project health distribution" badge="Live">
        {totalProjects === 0 ? (
          <div className="flex items-center justify-center h-20 text-muted-foreground text-sm">No projects found</div>
        ) : (
          <div className="grid grid-cols-5 gap-3">
            {statusData.map(s => (
              <div key={s.name} className="text-center p-3 rounded-lg bg-muted/50">
                <div className={`h-2 w-full rounded-full ${s.color} mb-2`} />
                <div className="text-xl font-bold">{s.value}</div>
                <div className="text-[10px] text-muted-foreground">{s.name}</div>
              </div>
            ))}
          </div>
        )}
      </ReportCard>

      {/* Task Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ReportCard title="Task Completion Summary" subtitle="Live tasks across all projects">
          <div className="space-y-3">
            {[
              { label: 'Completed', count: completedTasks, pct: completionRate, color: 'bg-success' },
              { label: 'In Progress', count: ts.in_progress_tasks ?? 0, pct: totalTasks > 0 ? Math.round(((ts.in_progress_tasks ?? 0) / totalTasks) * 100) : 0, color: 'bg-primary' },
              { label: 'Overdue', count: overdueTasks, pct: totalTasks > 0 ? Math.round((overdueTasks / totalTasks) * 100) : 0, color: 'bg-destructive' },
            ].map(t => (
              <div key={t.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium">{t.label}</span>
                  <span className="text-muted-foreground">{t.count} tasks ({t.pct}%)</span>
                </div>
                <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${t.color}`} style={{ width: `${t.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 text-xs text-muted-foreground">
            Total: <span className="font-semibold text-foreground">{totalTasks}</span> tasks across all projects
          </div>
        </ReportCard>

        {/* Status chart */}
        <ReportCard title="Project Pipeline" subtitle="Count by project status">
          {totalProjects === 0 ? (
            <div className="flex items-center justify-center h-24 text-muted-foreground text-sm">No data available</div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={statusData.filter(s => s.value > 0)}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="value" name="Projects" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ReportCard>
      </div>

      {/* Projects Table */}
      <ReportCard title="Projects Overview" subtitle="Recent projects with budget and status" badge="Live">
        {projects.length === 0 ? (
          <div className="flex items-center justify-center h-16 text-muted-foreground text-sm">No projects found</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Project</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs text-right">Budget</TableHead>
                  <TableHead className="text-xs text-right">Actual Cost</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map(p => {
                  const margin = p.budget && p.actual_cost
                    ? Math.round(((p.budget - p.actual_cost) / p.budget) * 100)
                    : null;
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="text-xs font-medium max-w-[180px] truncate">{p.name}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusVariant(p.status ?? '')} className="text-[10px] capitalize">
                          {(p.status ?? 'active').replace(/_/g, ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-right text-muted-foreground">{fmtCurrency(p.budget ?? 0)}</TableCell>
                      <TableCell className="text-xs text-right">
                        {p.actual_cost ? (
                          <span className={margin !== null && margin >= 0 ? 'text-success font-semibold' : 'text-destructive font-semibold'}>
                            {fmtCurrency(p.actual_cost)}
                            {margin !== null && <span className="ml-1 text-[10px]">({margin > 0 ? '+' : ''}{margin}%)</span>}
                          </span>
                        ) : '—'}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </ReportCard>
    </div>
  );
};

export default ProjectReports;
