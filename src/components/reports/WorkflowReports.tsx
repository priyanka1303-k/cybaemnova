import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { Workflow, CheckCircle2, XCircle, Zap, Activity, Loader2 } from 'lucide-react';
import { useReportData } from '@/hooks/useReportData';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface Props { filters: Record<string, string>; }

const WorkflowReports: React.FC<Props> = ({ filters }) => {
  const { automationsSummary, isLoading } = useReportData(filters);

  // Fetch real automations list
  const { data: automationsList } = useQuery({
    queryKey: ['report-automations-list'],
    queryFn: async () => {
      const { data } = await supabase
        .from('automations')
        .select('id, name, trigger_type, is_active, execution_count, success_rate, last_executed_at')
        .order('execution_count', { ascending: false })
        .limit(10);
      return data ?? [];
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

  const as = automationsSummary as any;
  const totalAutomations = as.total_automations ?? 0;
  const activeAutomations = as.active_automations ?? 0;
  const totalExecutions = as.total_executions ?? 0;
  const avgSuccessRate = as.avg_success_rate ?? 0;
  const automations = automationsList ?? [];

  // Chart: executions per automation (top 6)
  const execChartData = automations
    .filter(a => (a.execution_count ?? 0) > 0)
    .slice(0, 6)
    .map(a => ({
      name: a.name?.substring(0, 20) + (a.name && a.name.length > 20 ? '…' : ''),
      executions: a.execution_count ?? 0,
      successRate: a.success_rate ?? 0,
    }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KPICard label="Total Automations" value={String(totalAutomations)} icon={Workflow} />
        <KPICard label="Active Automations" value={String(activeAutomations)} positive={activeAutomations > 0} icon={Zap} />
        <KPICard label="Total Executions" value={String(totalExecutions)} positive icon={Activity} />
        <KPICard label="Avg Success Rate" value={avgSuccessRate > 0 ? `${avgSuccessRate}%` : 'N/A'} positive={avgSuccessRate >= 80} icon={CheckCircle2} />
      </div>

      {/* Execution Chart */}
      {execChartData.length > 0 && (
        <ReportCard title="Automation Execution Count" subtitle="Top automations by executions" badge="Live">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={execChartData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} strokeOpacity={0.5} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} width={130} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="executions" name="Executions" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ReportCard>
      )}

      {/* Automation Table */}
      <ReportCard title="Automation Performance" subtitle="All automations with execution stats" badge="Live">
        {automations.length === 0 ? (
          <div className="flex items-center justify-center h-16 text-muted-foreground text-sm">
            No automations configured yet
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Automation</TableHead>
                  <TableHead className="text-xs hidden md:table-cell">Trigger</TableHead>
                  <TableHead className="text-xs text-right">Executions</TableHead>
                  <TableHead className="text-xs text-right">Success %</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {automations.map(a => {
                  const rate = a.success_rate ?? 0;
                  const failing = rate > 0 && rate < 70;
                  return (
                    <TableRow key={a.id}>
                      <TableCell className="text-xs font-medium max-w-[160px] truncate">{a.name}</TableCell>
                      <TableCell className="text-xs text-muted-foreground hidden md:table-cell capitalize">{(a.trigger_type ?? 'manual').replace(/_/g, ' ')}</TableCell>
                      <TableCell className="text-xs text-right">{a.execution_count ?? 0}</TableCell>
                      <TableCell className="text-xs text-right">
                        {rate > 0 ? (
                          <span className={rate >= 90 ? 'text-success font-semibold' : rate >= 70 ? 'text-amber-600' : 'text-destructive'}>
                            {rate}%
                          </span>
                        ) : '—'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={!a.is_active ? 'secondary' : failing ? 'destructive' : 'default'} className="text-[10px]">
                          {!a.is_active ? 'Inactive' : failing ? 'Needs Review' : 'Active'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </ReportCard>

      {/* Summary cards */}
      <ReportCard title="Automation Overview" subtitle="Key workflow health metrics">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { count: activeAutomations, label: 'Active Workflows', sub: `of ${totalAutomations} total` },
            { count: totalExecutions, label: 'Total Executions', sub: 'All time' },
            { count: avgSuccessRate > 0 ? `${avgSuccessRate}%` : '—', label: 'Avg Success Rate', sub: 'Across all automations' },
          ].map(s => (
            <div key={s.label} className="text-center p-3 rounded-lg bg-muted/50 border">
              <div className="text-2xl font-bold text-primary">{s.count}</div>
              <div className="text-xs font-semibold mt-0.5">{s.label}</div>
              <div className="text-[10px] text-muted-foreground">{s.sub}</div>
            </div>
          ))}
        </div>
      </ReportCard>
    </div>
  );
};

export default WorkflowReports;
