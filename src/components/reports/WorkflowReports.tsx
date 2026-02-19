import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { Workflow, CheckCircle2, XCircle, Zap, AlertTriangle, Activity } from 'lucide-react';

interface Props { filters: Record<string, string>; }

const executionData = [
  { day: 'Mon', success: 48, failed: 3 },
  { day: 'Tue', success: 62, failed: 5 },
  { day: 'Wed', success: 54, failed: 2 },
  { day: 'Thu', success: 71, failed: 8 },
  { day: 'Fri', success: 58, failed: 4 },
  { day: 'Sat', success: 22, failed: 1 },
  { day: 'Sun', success: 14, failed: 0 },
];

const topWorkflows = [
  { name: 'HOT Lead Alert', trigger: 'Lead score > 80', executions: 142, successRate: 98, failing: false },
  { name: 'Deal Stagnation Alert', trigger: 'No activity 7d', executions: 89, successRate: 94, failing: false },
  { name: 'SLA Breach Notify', trigger: 'Project overdue', executions: 67, successRate: 78, failing: true },
  { name: 'Welcome Sequence', trigger: 'New client added', executions: 54, successRate: 100, failing: false },
  { name: 'Renewal Reminder', trigger: '30d before renewal', executions: 38, successRate: 87, failing: true },
];

const WorkflowReports: React.FC<Props> = ({ filters }) => (
  <div className="space-y-4">
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <KPICard label="Total Executions" value="329" change="Last 7 days" positive icon={Activity} />
      <KPICard label="Success Rate" value="91.5%" change="+1.2%" positive icon={CheckCircle2} />
      <KPICard label="Failed Workflows" value="23" change="3 critical" positive={false} icon={XCircle} />
      <KPICard label="Active Workflows" value="14" change="+2 this month" positive icon={Zap} />
    </div>

    {/* Execution Chart */}
    <ReportCard title="Workflow Execution History" subtitle="Success vs failure by day">
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={executionData}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="day" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Bar dataKey="success" name="Success" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} stackId="a" />
          <Bar dataKey="failed" name="Failed" fill="hsl(var(--destructive))" radius={[3, 3, 0, 0]} stackId="a" />
        </BarChart>
      </ResponsiveContainer>
    </ReportCard>

    {/* Workflow Performance Table */}
    <ReportCard title="Workflow Performance" subtitle="Execution count and success rate per workflow">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Workflow</TableHead>
              <TableHead className="text-xs hidden md:table-cell">Trigger</TableHead>
              <TableHead className="text-xs text-right">Executions</TableHead>
              <TableHead className="text-xs text-right">Success</TableHead>
              <TableHead className="text-xs">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {topWorkflows.map(w => (
              <TableRow key={w.name}>
                <TableCell className="text-xs font-medium">{w.name}</TableCell>
                <TableCell className="text-xs text-muted-foreground hidden md:table-cell">{w.trigger}</TableCell>
                <TableCell className="text-xs text-right">{w.executions}</TableCell>
                <TableCell className="text-xs text-right">
                  <span className={w.successRate >= 90 ? 'text-emerald-600' : 'text-amber-600'}>{w.successRate}%</span>
                </TableCell>
                <TableCell>
                  <Badge variant={w.failing ? 'destructive' : 'default'} className="text-[10px]">
                    {w.failing ? 'Needs Review' : 'Healthy'}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </ReportCard>

    {/* SLA Breach & Escalation */}
    <ReportCard title="SLA Breach & Escalation Log" subtitle="Workflows triggered by SLA violations">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { count: 8, label: 'SLA Breach Triggers', sub: 'Projects past deadline' },
          { count: 12, label: 'No Activity Alerts', sub: 'Deals idle >7 days' },
          { count: 4, label: 'Escalations Sent', sub: 'Manager notifications' },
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

export default WorkflowReports;
