import React from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { Globe, Activity, AlertTriangle, Database, Server, HardDrive } from 'lucide-react';

interface Props { filters: Record<string, string>; }

const apiUsage = [
  { day: 'Mon', calls: 24800 },
  { day: 'Tue', calls: 31200 },
  { day: 'Wed', calls: 28900 },
  { day: 'Thu', calls: 34100 },
  { day: 'Fri', calls: 29400 },
  { day: 'Sat', calls: 18200 },
  { day: 'Sun', calls: 12100 },
];

const topConsumers = [
  { tenant: 'TechCorp Solutions', calls: 48200, errors: 12, limit: 50000 },
  { tenant: 'FinanceHub Ltd', calls: 32100, errors: 4, limit: 40000 },
  { tenant: 'GlobalIT Services', calls: 28900, errors: 8, limit: 30000 },
  { tenant: 'MegaTech', calls: 21400, errors: 2, limit: 25000 },
  { tenant: 'RetailGroup', calls: 18700, errors: 19, limit: 20000 },
];

const systemHealth = [
  { service: 'API Gateway', uptime: 99.7, status: 'Healthy' },
  { service: 'Database', uptime: 99.9, status: 'Healthy' },
  { service: 'Auth Service', uptime: 99.8, status: 'Healthy' },
  { service: 'AI Engine', uptime: 98.2, status: 'Degraded' },
  { service: 'Email Service', uptime: 97.4, status: 'Warning' },
  { service: 'File Storage', uptime: 99.6, status: 'Healthy' },
];

const SystemReports: React.FC<Props> = ({ filters }) => (
  <div className="space-y-4">
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <KPICard label="API Uptime" value="99.7%" change="This month" positive icon={Activity} />
      <KPICard label="Total API Calls" value="178K" change="+12% WoW" positive icon={Globe} />
      <KPICard label="Error Rate" value="0.8%" change="-0.2%" positive icon={AlertTriangle} />
      <KPICard label="Rate Limit Breaches" value="7" change="3 tenants" positive={false} icon={AlertTriangle} />
    </div>

    {/* API Usage Trend */}
    <ReportCard title="API Usage Trend" subtitle="Daily API calls across all tenants">
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={apiUsage}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="day" tick={{ fontSize: 11 }} />
          <YAxis tickFormatter={v => `${(v/1000).toFixed(0)}K`} tick={{ fontSize: 11 }} />
          <Tooltip formatter={(v: number) => `${v.toLocaleString()} calls`} />
          <Bar dataKey="calls" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} name="API Calls" />
        </BarChart>
      </ResponsiveContainer>
    </ReportCard>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Top Consumers */}
      <ReportCard title="Top API Consumers" subtitle="Calls and error rates by tenant">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Tenant</TableHead>
                <TableHead className="text-xs text-right">Calls</TableHead>
                <TableHead className="text-xs text-right">Errors</TableHead>
                <TableHead className="text-xs text-right">Usage</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topConsumers.map(t => (
                <TableRow key={t.tenant}>
                  <TableCell className="text-xs font-medium">{t.tenant}</TableCell>
                  <TableCell className="text-xs text-right">{(t.calls/1000).toFixed(1)}K</TableCell>
                  <TableCell className="text-xs text-right text-destructive">{t.errors}</TableCell>
                  <TableCell className="text-xs text-right">
                    <Badge variant={(t.calls / t.limit) > 0.9 ? 'destructive' : 'secondary'} className="text-[10px]">
                      {Math.round((t.calls / t.limit) * 100)}%
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </ReportCard>

      {/* System Health */}
      <ReportCard title="System Health Monitoring" subtitle="Service uptime and status">
        <div className="space-y-2.5">
          {systemHealth.map(s => (
            <div key={s.service} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`h-2 w-2 rounded-full ${s.status === 'Healthy' ? 'bg-emerald-500' : s.status === 'Degraded' ? 'bg-amber-500' : 'bg-orange-500'}`} />
                <span className="text-xs">{s.service}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{s.uptime}%</span>
                <Badge variant={s.status === 'Healthy' ? 'default' : 'secondary'} className="text-[10px]">{s.status}</Badge>
              </div>
            </div>
          ))}
        </div>
      </ReportCard>
    </div>

    {/* Storage per Tenant */}
    <ReportCard title="Storage Usage per Tenant" subtitle="Top storage consumers">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { tenant: 'TechCorp', used: 4.2, total: 10 },
          { tenant: 'FinanceHub', used: 3.1, total: 10 },
          { tenant: 'GlobalIT', used: 2.8, total: 10 },
          { tenant: 'MegaTech', used: 1.9, total: 5 },
        ].map(s => (
          <div key={s.tenant} className="p-3 rounded-lg border bg-muted/30 text-center">
            <HardDrive className="h-4 w-4 mx-auto mb-1 text-muted-foreground" />
            <div className="text-sm font-bold">{s.used} GB</div>
            <div className="text-[10px] text-muted-foreground">{s.tenant}</div>
            <div className="text-[10px] text-muted-foreground">{Math.round((s.used/s.total)*100)}% of {s.total}GB</div>
          </div>
        ))}
      </div>
    </ReportCard>
  </div>
);

export default SystemReports;
