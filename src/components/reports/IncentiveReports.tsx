import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { Award, DollarSign, TrendingUp, Users, Star, Target } from 'lucide-react';

interface Props { filters: Record<string, string>; }

const commissions = [
  { rep: 'Arjun Mehta', revenue: 1240000, commission: 186000, rate: 15, deals: 18 },
  { rep: 'Priya Sharma', revenue: 980000, commission: 137200, rate: 14, deals: 14 },
  { rep: 'Rahul Singh', revenue: 870000, commission: 113100, rate: 13, deals: 12 },
  { rep: 'Neha Gupta', revenue: 720000, commission: 86400, rate: 12, deals: 10 },
  { rep: 'Amit Kumar', revenue: 540000, commission: 59400, rate: 11, deals: 8 },
];

const quarterlyData = [
  { quarter: 'Q1', payout: 620000, revenue: 9800000 },
  { quarter: 'Q2', payout: 740000, revenue: 11200000 },
  { quarter: 'Q3', payout: 680000, revenue: 10400000 },
  { quarter: 'Q4', payout: 820000, revenue: 13100000 },
];

const fmt = (n: number) => `₹${(n / 1000).toFixed(0)}K`;

const IncentiveReports: React.FC<Props> = ({ filters }) => (
  <div className="space-y-4">
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <KPICard label="Total Payout MTD" value="₹5.8L" change="+12%" positive icon={DollarSign} />
      <KPICard label="Quarterly Payout" value="₹8.2L" change="Q4" positive icon={Award} />
      <KPICard label="Avg Commission Rate" value="13%" change="Stable" positive icon={Target} />
      <KPICard label="Top Closer" value="Arjun M." change="₹1.86L earned" positive icon={Star} />
    </div>

    <ReportCard title="Commission Breakdown by Rep" subtitle="Revenue contribution and earnings">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Sales Rep</TableHead>
              <TableHead className="text-xs text-right">Revenue</TableHead>
              <TableHead className="text-xs text-right">Commission Rate</TableHead>
              <TableHead className="text-xs text-right">Payout</TableHead>
              <TableHead className="text-xs text-right">Deals</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {commissions.map((r, i) => (
              <TableRow key={r.rep}>
                <TableCell className="text-xs font-medium flex items-center gap-1.5">
                  {i === 0 && <Star className="h-3 w-3 text-amber-500" />} {r.rep}
                </TableCell>
                <TableCell className="text-xs text-right">{fmt(r.revenue)}</TableCell>
                <TableCell className="text-xs text-right">{r.rate}%</TableCell>
                <TableCell className="text-xs text-right font-semibold text-primary">{fmt(r.commission)}</TableCell>
                <TableCell className="text-xs text-right">{r.deals}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </ReportCard>

    <ReportCard title="Quarterly Incentive Summary" subtitle="Total payout vs revenue generated">
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={quarterlyData}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="quarter" tick={{ fontSize: 11 }} />
          <YAxis tickFormatter={v => `₹${(v/100000).toFixed(0)}L`} tick={{ fontSize: 11 }} />
          <Tooltip formatter={(v: number) => fmt(v)} />
          <Bar dataKey="payout" name="Incentive Payout" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ReportCard>

    <ReportCard title="Revenue Contribution & Incentive Correlation" subtitle="Higher revenue → higher incentive efficiency">
      <div className="space-y-3">
        {commissions.map(r => (
          <div key={r.rep}>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium">{r.rep}</span>
              <span className="text-primary">{fmt(r.commission)} from {fmt(r.revenue)}</span>
            </div>
            <Progress value={(r.revenue / 1240000) * 100} className="h-1.5" />
          </div>
        ))}
      </div>
    </ReportCard>
  </div>
);

export default IncentiveReports;
