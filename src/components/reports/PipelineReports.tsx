import React from 'react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { BarChart3, TrendingUp, Clock, Target, Zap, Globe } from 'lucide-react';

interface Props { filters: Record<string, string>; }

const forecastData = [
  { month: 'Mar', weighted: 4200000, best: 5100000, worst: 3400000 },
  { month: 'Apr', weighted: 4800000, best: 5900000, worst: 3800000 },
  { month: 'May', weighted: 5200000, best: 6400000, worst: 4100000 },
];

const stageDropoff = [
  { stage: 'Lead → Qualified', dropoff: 50, kept: 620 },
  { stage: 'Qualified → Proposal', dropoff: 25, kept: 310 },
  { stage: 'Proposal → Negotiation', dropoff: 12, kept: 155 },
  { stage: 'Negotiation → Won', dropoff: 7.5, kept: 93 },
];

const velocityData = [
  { week: 'W1', deals: 14, velocity: 18 },
  { week: 'W2', deals: 22, velocity: 24 },
  { week: 'W3', deals: 18, velocity: 20 },
  { week: 'W4', deals: 28, velocity: 31 },
  { week: 'W5', deals: 24, velocity: 26 },
  { week: 'W6', deals: 32, velocity: 38 },
];

const territories = [
  { territory: 'India - North', pipeline: 8200000, deals: 34, winRate: 64 },
  { territory: 'India - South', pipeline: 6800000, deals: 28, winRate: 71 },
  { territory: 'UK', pipeline: 5400000, deals: 18, winRate: 78 },
  { territory: 'UAE', pipeline: 3900000, deals: 14, winRate: 69 },
  { territory: 'Singapore', pipeline: 2100000, deals: 9, winRate: 56 },
];

const fmt = (n: number) => `₹${(n / 100000).toFixed(1)}L`;

const PipelineReports: React.FC<Props> = ({ filters }) => (
  <div className="space-y-4">
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <KPICard label="Pipeline Value" value="₹2.1Cr" change="+15%" positive icon={BarChart3} />
      <KPICard label="Weighted Forecast" value="₹1.4Cr" change="3-month" positive icon={Target} />
      <KPICard label="Forecast Accuracy" value="79%" change="+2%" positive icon={TrendingUp} />
      <KPICard label="Avg Sales Cycle" value="22 days" change="-3 days" positive icon={Clock} />
    </div>

    {/* Weighted Forecast */}
    <ReportCard title="Revenue Forecast — Next 3 Months" subtitle="Weighted, Best-Case, Worst-Case">
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={forecastData}>
          <defs>
            <linearGradient id="fw" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
              <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="month" tick={{ fontSize: 11 }} />
          <YAxis tickFormatter={v => `₹${(v/100000).toFixed(0)}L`} tick={{ fontSize: 11 }} />
          <Tooltip formatter={(v: number) => fmt(v)} />
          <Area type="monotone" dataKey="best" stroke="hsl(var(--chart-2))" fill="transparent" strokeDasharray="4 2" strokeWidth={1.5} name="Best Case" />
          <Area type="monotone" dataKey="weighted" stroke="hsl(var(--primary))" fill="url(#fw)" strokeWidth={2.5} name="Weighted" />
          <Area type="monotone" dataKey="worst" stroke="hsl(var(--destructive))" fill="transparent" strokeDasharray="4 2" strokeWidth={1.5} name="Worst Case" />
        </AreaChart>
      </ResponsiveContainer>
    </ReportCard>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Stage Drop-off */}
      <ReportCard title="Stage Drop-off Analysis" subtitle="Conversion between each pipeline stage">
        <div className="space-y-3">
          {stageDropoff.map(s => (
            <div key={s.stage}>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium">{s.stage}</span>
                <span className="text-muted-foreground">Kept: {s.kept} ({s.dropoff}%)</span>
              </div>
              <Progress value={s.dropoff} className="h-2" />
            </div>
          ))}
        </div>
      </ReportCard>

      {/* Sales Velocity */}
      <ReportCard title="Sales Velocity" subtitle="Deals closed per week">
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={velocityData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="week" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Line type="monotone" dataKey="deals" name="Deals" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="velocity" name="Velocity Score" stroke="hsl(var(--chart-2))" strokeWidth={2} strokeDasharray="4 2" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </ReportCard>
    </div>

    {/* Territory Performance */}
    <ReportCard title="Territory Performance" subtitle="Pipeline and win rates by region" badge="Geo View">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Territory</TableHead>
              <TableHead className="text-xs text-right">Pipeline</TableHead>
              <TableHead className="text-xs text-right">Active Deals</TableHead>
              <TableHead className="text-xs text-right">Win Rate</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {territories.map(t => (
              <TableRow key={t.territory}>
                <TableCell className="text-xs font-medium flex items-center gap-1">
                  <Globe className="h-3 w-3 text-muted-foreground" /> {t.territory}
                </TableCell>
                <TableCell className="text-xs text-right text-primary font-semibold">{fmt(t.pipeline)}</TableCell>
                <TableCell className="text-xs text-right">{t.deals}</TableCell>
                <TableCell className="text-xs text-right">
                  <Badge variant={t.winRate >= 70 ? 'default' : 'secondary'} className="text-[10px]">{t.winRate}%</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </ReportCard>
  </div>
);

export default PipelineReports;
