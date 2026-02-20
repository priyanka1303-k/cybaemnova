import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend 
} from 'recharts';
import { 
  TrendingUp, TrendingDown, DollarSign, Users, Target, Award,
  Briefcase, BarChart3, Star, Building2, UserCheck, Activity
} from 'lucide-react';
import ReportCard from './ReportCard';
import KPICard from './KPICard';


interface Props { filters: Record<string, string>; }

const revenueData = [
  { month: 'Aug', revenue: 2800000, target: 3000000 },
  { month: 'Sep', revenue: 3100000, target: 3000000 },
  { month: 'Oct', revenue: 2700000, target: 3200000 },
  { month: 'Nov', revenue: 3500000, target: 3200000 },
  { month: 'Dec', revenue: 3900000, target: 3500000 },
  { month: 'Jan', revenue: 4100000, target: 3800000 },
  { month: 'Feb', revenue: 3800000, target: 4000000 },
];

const funnelData = [
  { stage: 'Leads', count: 1240, rate: 100 },
  { stage: 'Qualified', count: 620, rate: 50 },
  { stage: 'Proposal', count: 310, rate: 25 },
  { stage: 'Negotiation', count: 155, rate: 12.5 },
  { stage: 'Closed Won', count: 93, rate: 7.5 },
];

const winLossData = [
  { name: 'Won', value: 65, color: 'hsl(var(--chart-2))' },
  { name: 'Lost', value: 35, color: 'hsl(var(--destructive))' },
];

const topReps = [
  { name: 'Arjun Mehta', revenue: 1240000, deals: 18, rate: 72 },
  { name: 'Priya Sharma', revenue: 980000, deals: 14, rate: 68 },
  { name: 'Rahul Singh', revenue: 870000, deals: 12, rate: 61 },
  { name: 'Neha Gupta', revenue: 720000, deals: 10, rate: 58 },
];

const topIndustries = [
  { name: 'DevOps', revenue: 2100000, pct: 32 },
  { name: 'FinTech', revenue: 1800000, pct: 27 },
  { name: 'Healthcare IT', revenue: 1200000, pct: 18 },
  { name: 'E-commerce', revenue: 900000, pct: 14 },
  { name: 'Others', revenue: 600000, pct: 9 },
];

const fmt = (n: number) => `₹${(n / 100000).toFixed(1)}L`;

const FUNNEL_COLORS = [
  'hsl(var(--primary))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--warning))',
  'hsl(var(--success))',
];

const ExecutiveReports: React.FC<Props> = ({ filters }) => {
  return (
    <div className="space-y-5">
      {/* KPI Rows */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KPICard label="Revenue MTD" value="₹38.1L" change="+18%" positive icon={DollarSign} />
        <KPICard label="Weighted Pipeline" value="₹2.1Cr" change="+12%" positive icon={BarChart3} />
        <KPICard label="Closed Won" value="93 deals" change="+8%" positive icon={Target} />
        <KPICard label="Active Projects" value="24" change="+3" positive icon={Briefcase} />
        <KPICard label="Team Utilization" value="87%" change="-3%" positive={false} icon={Users} />
        <KPICard label="MRR" value="₹4.8L" change="+8.3%" positive icon={Activity} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KPICard label="Churn Rate" value="3.2%" change="-0.4%" positive icon={TrendingDown} />
        <KPICard label="NPS Score" value="67" change="+4" positive icon={Star} />
        <KPICard label="Incentive Payout" value="₹8.2L" change="QTD" positive icon={Award} />
        <KPICard label="Top Rep Revenue" value="₹12.4L" change="Arjun M." positive icon={UserCheck} />
        <KPICard label="Top Industry" value="DevOps" change="32% share" positive icon={Building2} />
        <KPICard label="Top Client" value="TechCorp" change="₹3.4L LTV" positive icon={Users} />
      </div>

      {/* Revenue Trend */}
      <ReportCard title="Revenue Growth Trend" subtitle="Monthly actual vs target performance" badge="Live">
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={revenueData}>
            <defs>
              <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.25} />
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="tgt" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--muted-foreground))" stopOpacity={0.1} />
                <stop offset="95%" stopColor="hsl(var(--muted-foreground))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={v => `₹${(v/100000).toFixed(0)}L`} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
              formatter={(v: number) => fmt(v)}
            />
            <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fill="url(#rev)" strokeWidth={2.5} name="Revenue" dot={{ r: 3, fill: 'hsl(var(--primary))' }} />
            <Line type="monotone" dataKey="target" stroke="hsl(var(--muted-foreground))" strokeDasharray="5 4" strokeWidth={1.5} name="Target" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </ReportCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Funnel */}
        <ReportCard title="Sales Funnel Conversion" subtitle="Lead-to-close conversion rates">
          <div className="space-y-3">
            {funnelData.map((stage, i) => (
              <div key={stage.stage}>
                <div className="flex justify-between text-xs mb-1.5">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full" style={{ background: FUNNEL_COLORS[i] }} />
                    <span className="font-medium">{stage.stage}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">{stage.count}</span>
                    <span className="text-muted-foreground">({stage.rate}%)</span>
                  </div>
                </div>
                <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${stage.rate}%`, background: FUNNEL_COLORS[i] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </ReportCard>

        {/* Win/Loss */}
        <ReportCard title="Deal Win Rate" subtitle="Won vs Lost this month">
          <div className="flex items-center gap-4">
            <div className="relative">
              <ResponsiveContainer width={150} height={150}>
                <PieChart>
                  <Pie data={winLossData} cx="50%" cy="50%" innerRadius={42} outerRadius={66} dataKey="value" paddingAngle={3}>
                    {winLossData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `${v}%`} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-xl font-bold text-foreground">65%</div>
                  <div className="text-[10px] text-muted-foreground">Win Rate</div>
                </div>
              </div>
            </div>
            <div className="flex-1 space-y-3">
              {winLossData.map(d => (
                <div key={d.name} className="flex items-center justify-between p-2 rounded-lg bg-muted/40">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-sm" style={{ background: d.color }} />
                    <span className="text-xs font-medium">{d.name}</span>
                  </div>
                  <span className="text-sm font-bold">{d.value}%</span>
                </div>
              ))}
              <div className="text-[11px] text-muted-foreground pt-1 border-t border-border/50">
                Based on <span className="font-semibold text-foreground">93</span> closed deals this month
              </div>
            </div>
          </div>
        </ReportCard>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Top Sales Reps */}
        <ReportCard title="Top Sales Performers" subtitle="Revenue leaders this month">
          <div className="space-y-3.5">
            {topReps.map((rep, i) => (
              <div key={rep.name} className="flex items-center gap-3 group">
                <div className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white ${
                  i === 0 ? 'bg-yellow-500' : i === 1 ? 'bg-slate-400' : i === 2 ? 'bg-amber-600' : 'bg-muted-foreground'
                }`}>
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-semibold truncate">{rep.name}</span>
                    <span className="text-primary font-bold ml-2">{fmt(rep.revenue)}</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary to-primary/70 transition-all duration-500"
                      style={{ width: `${rep.rate}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">{rep.deals} deals · {rep.rate}% close rate</div>
                </div>
              </div>
            ))}
          </div>
        </ReportCard>

        {/* Top Industries */}
        <ReportCard title="Revenue by Industry" subtitle="Top performing market segments">
          <div className="space-y-3">
            {topIndustries.map((ind, i) => (
              <div key={ind.name}>
                <div className="flex justify-between text-xs mb-1.5">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full" style={{ background: FUNNEL_COLORS[i] }} />
                    <span className="font-medium">{ind.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">{fmt(ind.revenue)}</span>
                    <span className="text-muted-foreground text-[10px]">{ind.pct}%</span>
                  </div>
                </div>
                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${ind.pct}%`, background: FUNNEL_COLORS[i] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </ReportCard>
      </div>

      {/* Forecast vs Actual */}
      <ReportCard title="Forecast vs Actual" subtitle="Monthly accuracy tracking" badge="7 months">
        <ResponsiveContainer width="100%" height={210}>
          <BarChart data={revenueData} barGap={4}>
            <defs>
              <linearGradient id="barActual" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={1} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.6} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={v => `₹${(v/100000).toFixed(0)}L`} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
              formatter={(v: number) => fmt(v)}
            />
            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
            <Bar dataKey="revenue" name="Actual" fill="url(#barActual)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="target" name="Forecast" fill="hsl(var(--muted-foreground))" opacity={0.25} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ReportCard>
    </div>
  );
};

export default ExecutiveReports;
