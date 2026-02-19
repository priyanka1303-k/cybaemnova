import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { Heart, Star, AlertTriangle, RefreshCw, TrendingUp, Users } from 'lucide-react';

interface Props { filters: Record<string, string>; }

const healthDistribution = [
  { label: 'Healthy (80–100)', count: 34, pct: 52 },
  { label: 'Good (60–79)', count: 18, pct: 28 },
  { label: 'At Risk (40–59)', count: 8, pct: 12 },
  { label: 'Critical (<40)', count: 5, pct: 8 },
];

const npsData = [
  { month: 'Sep', score: 61 },
  { month: 'Oct', score: 58 },
  { month: 'Nov', score: 64 },
  { month: 'Dec', score: 67 },
  { month: 'Jan', score: 65 },
  { month: 'Feb', score: 67 },
];

const renewals = [
  { client: 'TechCorp Solutions', amount: 4800000, due: '28 Feb', status: 'At Risk' },
  { client: 'GlobalIT Services', amount: 2400000, due: '05 Mar', status: 'On Track' },
  { client: 'FinanceHub Ltd', amount: 1800000, due: '12 Mar', status: 'On Track' },
  { client: 'RetailGroup Pvt', amount: 1200000, due: '18 Mar', status: 'Likely' },
  { client: 'StartupXYZ', amount: 720000, due: '25 Mar', status: 'At Risk' },
];

const fmt = (n: number) => `₹${(n / 100000).toFixed(1)}L`;

const CustomerSuccessReports: React.FC<Props> = ({ filters }) => (
  <div className="space-y-4">
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <KPICard label="Avg Health Score" value="72/100" change="+4 this month" positive icon={Heart} />
      <KPICard label="NPS Score" value="67" change="+3 pts" positive icon={Star} />
      <KPICard label="At-Risk Accounts" value="13" change="↑2 this week" positive={false} icon={AlertTriangle} />
      <KPICard label="Renewals Due (30d)" value="₹18L" change="5 accounts" positive icon={RefreshCw} />
    </div>

    {/* NPS Trend */}
    <ReportCard title="NPS Score Trend" subtitle="Monthly Net Promoter Score">
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={npsData}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="month" tick={{ fontSize: 11 }} />
          <YAxis domain={[40, 80]} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 4 }} name="NPS" />
        </LineChart>
      </ResponsiveContainer>
    </ReportCard>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Health Distribution */}
      <ReportCard title="Client Health Score Distribution" subtitle="All active accounts">
        <div className="space-y-3">
          {healthDistribution.map(h => (
            <div key={h.label}>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium">{h.label}</span>
                <span className="text-muted-foreground">{h.count} clients ({h.pct}%)</span>
              </div>
              <Progress value={h.pct} className="h-2" />
            </div>
          ))}
        </div>
      </ReportCard>

      {/* Expansion Opportunities */}
      <ReportCard title="Expansion Opportunity Report" subtitle="Upsell & cross-sell signals">
        {[
          { client: 'Acme Corp', opportunity: 'Upgrade to Enterprise plan', value: 2400000 },
          { client: 'MegaTech', opportunity: 'Add 3 more FTEs', value: 1800000 },
          { client: 'HealthTech', opportunity: 'QA Automation suite', value: 1200000 },
          { client: 'EduTech Portal', opportunity: 'DevOps acceleration', value: 900000 },
        ].map(e => (
          <div key={e.client} className="flex items-center justify-between py-2 border-b last:border-0">
            <div>
              <div className="text-xs font-medium">{e.client}</div>
              <div className="text-[10px] text-muted-foreground">{e.opportunity}</div>
            </div>
            <Badge variant="secondary" className="text-[10px]">{fmt(e.value)}</Badge>
          </div>
        ))}
      </ReportCard>
    </div>

    {/* Renewals */}
    <ReportCard title="Upcoming Renewal List" subtitle="Next 30 days renewals requiring attention">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Client</TableHead>
              <TableHead className="text-xs text-right">Value</TableHead>
              <TableHead className="text-xs">Due Date</TableHead>
              <TableHead className="text-xs">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {renewals.map(r => (
              <TableRow key={r.client}>
                <TableCell className="text-xs font-medium">{r.client}</TableCell>
                <TableCell className="text-xs text-right text-primary font-semibold">{fmt(r.amount)}</TableCell>
                <TableCell className="text-xs">{r.due}</TableCell>
                <TableCell>
                  <Badge variant={r.status === 'At Risk' ? 'destructive' : r.status === 'On Track' ? 'default' : 'secondary'} className="text-[10px]">
                    {r.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </ReportCard>
  </div>
);

export default CustomerSuccessReports;
