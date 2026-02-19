import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { FolderKanban, Clock, DollarSign, CheckCircle2, AlertTriangle, Users } from 'lucide-react';

interface Props { filters: Record<string, string>; }

const projectStatus = [
  { name: 'On Track', value: 14, color: 'bg-emerald-500' },
  { name: 'At Risk', value: 5, color: 'bg-amber-500' },
  { name: 'Delayed', value: 3, color: 'bg-orange-500' },
  { name: 'Completed', value: 22, color: 'bg-blue-500' },
  { name: 'On Hold', value: 2, color: 'bg-muted-foreground' },
];

const projectProfitability = [
  { project: 'DevOps Pipeline Automation', budget: 2400000, actual: 2100000, margin: 88 },
  { project: 'Cloud Migration - TechCorp', budget: 3600000, actual: 3900000, margin: -8 },
  { project: 'AI Analytics Portal', budget: 1800000, actual: 1650000, margin: 92 },
  { project: 'Staff Aug - FinanceHub', budget: 1200000, actual: 1240000, margin: -3 },
  { project: 'QA Automation - EduTech', budget: 900000, actual: 820000, margin: 91 },
];

const tasksByUser = [
  { user: 'Dev Team A', total: 48, done: 38, overdue: 4, rate: 79 },
  { user: 'Dev Team B', total: 42, done: 35, overdue: 2, rate: 83 },
  { user: 'QA Team', total: 31, done: 24, overdue: 5, rate: 77 },
  { user: 'DevOps', total: 18, done: 16, overdue: 0, rate: 89 },
];

const utilizationData = [
  { week: 'W1', utilization: 82 },
  { week: 'W2', utilization: 88 },
  { week: 'W3', utilization: 91 },
  { week: 'W4', utilization: 94 },
  { week: 'W5', utilization: 87 },
  { week: 'W6', utilization: 89 },
];

const fmt = (n: number) => `₹${(n / 100000).toFixed(1)}L`;

const ProjectReports: React.FC<Props> = ({ filters }) => (
  <div className="space-y-4">
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <KPICard label="Active Projects" value="24" change="+3 this month" positive icon={FolderKanban} />
      <KPICard label="SLA Compliance" value="87%" change="Target: 90%" positive={false} icon={CheckCircle2} />
      <KPICard label="Team Utilization" value="89%" change="+5%" positive icon={Users} />
      <KPICard label="Avg Delivery Score" value="8.4/10" change="+0.3" positive icon={CheckCircle2} />
    </div>

    {/* Project Status Distribution */}
    <ReportCard title="Projects by Status" subtitle="Current project health distribution">
      <div className="grid grid-cols-5 gap-3">
        {projectStatus.map(s => (
          <div key={s.name} className="text-center p-3 rounded-lg bg-muted/50">
            <div className={`h-2 w-full rounded-full ${s.color} mb-2`} />
            <div className="text-xl font-bold">{s.value}</div>
            <div className="text-[10px] text-muted-foreground">{s.name}</div>
          </div>
        ))}
      </div>
    </ReportCard>

    {/* Team Utilization Trend */}
    <ReportCard title="Team Utilization %" subtitle="Weekly utilization trend">
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={utilizationData}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="week" tick={{ fontSize: 11 }} />
          <YAxis domain={[70, 100]} tick={{ fontSize: 11 }} tickFormatter={v => `${v}%`} />
          <Tooltip formatter={(v) => `${v}%`} />
          <Line type="monotone" dataKey="utilization" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 3 }} name="Utilization" />
        </LineChart>
      </ResponsiveContainer>
    </ReportCard>

    {/* Project Profitability */}
    <ReportCard title="Project Profitability Report" subtitle="Budget vs Actual Cost">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Project</TableHead>
              <TableHead className="text-xs text-right">Budget</TableHead>
              <TableHead className="text-xs text-right">Actual</TableHead>
              <TableHead className="text-xs text-right">Margin</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projectProfitability.map(p => (
              <TableRow key={p.project}>
                <TableCell className="text-xs font-medium">{p.project}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{fmt(p.budget)}</TableCell>
                <TableCell className="text-xs text-right">{fmt(p.actual)}</TableCell>
                <TableCell className="text-xs text-right">
                  <Badge variant={p.margin > 0 ? 'default' : 'destructive'} className="text-[10px]">
                    {p.margin > 0 ? '+' : ''}{p.margin}%
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </ReportCard>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Task Completion */}
      <ReportCard title="Task Completion by Team" subtitle="Done vs overdue tasks">
        <div className="space-y-3">
          {tasksByUser.map(t => (
            <div key={t.user}>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium">{t.user}</span>
                <span className="text-muted-foreground">{t.done}/{t.total} · {t.overdue} overdue</span>
              </div>
              <Progress value={t.rate} className="h-1.5" />
            </div>
          ))}
        </div>
      </ReportCard>

      {/* SLA Compliance */}
      <ReportCard title="SLA Compliance %" subtitle="Per project type">
        {[
          { type: 'Development Projects', sla: 91 },
          { type: 'Staff Augmentation', sla: 94 },
          { type: 'QA & Testing', sla: 88 },
          { type: 'DevOps / Cloud', sla: 79 },
          { type: 'Consulting', sla: 96 },
        ].map(s => (
          <div key={s.type} className="mb-2.5">
            <div className="flex justify-between text-xs mb-1">
              <span>{s.type}</span>
              <span className={s.sla >= 90 ? 'text-emerald-600' : 'text-amber-600'}>{s.sla}%</span>
            </div>
            <Progress value={s.sla} className="h-1.5" />
          </div>
        ))}
      </ReportCard>
    </div>
  </div>
);

export default ProjectReports;
