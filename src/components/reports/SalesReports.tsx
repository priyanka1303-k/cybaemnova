import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { Users, TrendingUp, PhoneCall, Mail, Calendar, Clock, AlertCircle, Target } from 'lucide-react';

interface Props { filters: Record<string, string>; }

const leadsBySource = [
  { source: 'LinkedIn', count: 312, conversion: 38 },
  { source: 'Website', count: 241, conversion: 22 },
  { source: 'Referral', count: 189, conversion: 51 },
  { source: 'Cold Email', count: 158, conversion: 14 },
  { source: 'Events', count: 98, conversion: 29 },
  { source: 'WhatsApp', count: 74, conversion: 33 },
];

const leadsByIntent = [
  { name: 'HOT', value: 87, color: 'hsl(var(--destructive))' },
  { name: 'WARM', value: 243, color: 'hsl(var(--chart-4))' },
  { name: 'COLD', value: 412, color: 'hsl(var(--muted-foreground))' },
];

const dealsByStage = [
  { stage: 'Prospecting', value: 45, amount: 8500000 },
  { stage: 'Qualification', value: 32, amount: 6200000 },
  { stage: 'Proposal', value: 24, amount: 5100000 },
  { stage: 'Negotiation', value: 18, amount: 4300000 },
  { stage: 'Closed Won', value: 93, amount: 18700000 },
  { stage: 'Closed Lost', value: 38, amount: 7200000 },
];

const repActivity = [
  { name: 'Arjun M.', calls: 94, emails: 142, meetings: 18, conversion: 72 },
  { name: 'Priya S.', calls: 78, emails: 118, meetings: 14, conversion: 68 },
  { name: 'Rahul S.', calls: 65, emails: 96, meetings: 11, conversion: 61 },
  { name: 'Neha G.', calls: 58, emails: 82, meetings: 9, conversion: 58 },
  { name: 'Amit K.', calls: 49, emails: 74, meetings: 7, conversion: 44 },
];

const lostReasons = [
  { reason: 'Price Too High', count: 14, pct: 37 },
  { reason: 'Competitor Chosen', count: 10, pct: 26 },
  { reason: 'No Budget', count: 7, pct: 18 },
  { reason: 'Not Interested', count: 5, pct: 13 },
  { reason: 'Other', count: 2, pct: 6 },
];

const fmt = (n: number) => `₹${(n / 100000).toFixed(1)}L`;

const SalesReports: React.FC<Props> = ({ filters }) => {
  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KPICard label="Total Leads" value="1,072" change="+142" positive icon={Users} />
        <KPICard label="Lead Conversion" value="34%" change="+4.2%" positive icon={TrendingUp} />
        <KPICard label="Avg Response Time" value="2.4h" change="-0.8h" positive icon={Clock} />
        <KPICard label="Avg Deal Size" value="₹4.2L" change="+8%" positive icon={Target} />
      </div>

      {/* Leads by Source */}
      <ReportCard title="Leads by Source" subtitle="Volume and conversion rate per channel">
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={leadsBySource} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11 }} />
            <YAxis dataKey="source" type="category" tick={{ fontSize: 11 }} width={80} />
            <Tooltip />
            <Bar dataKey="count" name="Leads" fill="hsl(var(--primary))" radius={[0, 3, 3, 0]} />
            <Bar dataKey="conversion" name="Conv. %" fill="hsl(var(--chart-2))" opacity={0.7} radius={[0, 3, 3, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ReportCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Lead Intent */}
        <ReportCard title="Leads by Intent Level" subtitle="HOT / WARM / COLD distribution">
          <div className="flex items-center gap-4">
            <ResponsiveContainer width={150} height={150}>
              <PieChart>
                <Pie data={leadsByIntent} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value">
                  {leadsByIntent.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-3">
              {leadsByIntent.map(d => (
                <div key={d.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
                    <span className="text-xs text-muted-foreground">{d.name}</span>
                  </div>
                  <span className="text-sm font-bold">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </ReportCard>

        {/* Deal Win Lost Reason */}
        <ReportCard title="Lost Reason Analysis" subtitle="Why deals were lost">
          <div className="space-y-2.5">
            {lostReasons.map(r => (
              <div key={r.reason}>
                <div className="flex justify-between text-xs mb-1">
                  <span>{r.reason}</span>
                  <span className="text-muted-foreground">{r.count} deals · {r.pct}%</span>
                </div>
                <Progress value={r.pct} className="h-1.5" />
              </div>
            ))}
          </div>
        </ReportCard>
      </div>

      {/* Deals by Stage */}
      <ReportCard title="Deals by Stage" subtitle="Pipeline distribution">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Stage</TableHead>
                <TableHead className="text-xs text-right">Deals</TableHead>
                <TableHead className="text-xs text-right">Pipeline Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dealsByStage.map(d => (
                <TableRow key={d.stage}>
                  <TableCell className="text-xs font-medium">{d.stage}</TableCell>
                  <TableCell className="text-xs text-right">{d.value}</TableCell>
                  <TableCell className="text-xs text-right font-semibold text-primary">{fmt(d.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </ReportCard>

      {/* Sales Rep Activity */}
      <ReportCard title="Sales Rep Activity Report" subtitle="Calls, Emails, Meetings & Conversion this month">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Rep</TableHead>
                <TableHead className="text-xs text-right"><PhoneCall className="h-3 w-3 inline mr-1" />Calls</TableHead>
                <TableHead className="text-xs text-right"><Mail className="h-3 w-3 inline mr-1" />Emails</TableHead>
                <TableHead className="text-xs text-right"><Calendar className="h-3 w-3 inline mr-1" />Meetings</TableHead>
                <TableHead className="text-xs text-right">Conv. %</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {repActivity.map(r => (
                <TableRow key={r.name}>
                  <TableCell className="text-xs font-medium">{r.name}</TableCell>
                  <TableCell className="text-xs text-right">{r.calls}</TableCell>
                  <TableCell className="text-xs text-right">{r.emails}</TableCell>
                  <TableCell className="text-xs text-right">{r.meetings}</TableCell>
                  <TableCell className="text-xs text-right">
                    <Badge variant={r.conversion >= 65 ? 'default' : 'secondary'} className="text-[10px]">{r.conversion}%</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </ReportCard>

      {/* Lead Aging */}
      <ReportCard title="Lead Aging Report" subtitle="Leads by days since creation">
        <div className="grid grid-cols-4 gap-3">
          {[{ label: '0–7 days', count: 312, color: 'bg-emerald-500' },
            { label: '8–14 days', count: 198, color: 'bg-amber-500' },
            { label: '15–30 days', count: 142, color: 'bg-orange-500' },
            { label: '30+ days', count: 86, color: 'bg-destructive' }].map(a => (
            <div key={a.label} className="text-center p-3 rounded-lg bg-muted/50">
              <div className={`h-2 w-full rounded-full ${a.color} mb-2`} />
              <div className="text-lg font-bold">{a.count}</div>
              <div className="text-[10px] text-muted-foreground">{a.label}</div>
            </div>
          ))}
        </div>
      </ReportCard>
    </div>
  );
};

export default SalesReports;
