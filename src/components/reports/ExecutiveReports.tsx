import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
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

const ExecutiveReports: React.FC<Props> = ({ filters }) => {
  return (
    <div className="space-y-4">
      {/* KPI Row */}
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
      <ReportCard title="Revenue Growth Trend (Monthly)" subtitle="Actual vs Target">
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={revenueData}>
            <defs>
              <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.15} />
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis tickFormatter={v => `₹${(v/100000).toFixed(0)}L`} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v: number) => fmt(v)} />
            <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fill="url(#rev)" strokeWidth={2} name="Revenue" />
            <Line type="monotone" dataKey="target" stroke="hsl(var(--muted-foreground))" strokeDasharray="4 4" strokeWidth={1.5} name="Target" />
          </AreaChart>
        </ResponsiveContainer>
      </ReportCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Funnel */}
        <ReportCard title="Sales Funnel Conversion" subtitle="Lead to Close rates">
          <div className="space-y-2.5">
            {funnelData.map((stage, i) => (
              <div key={stage.stage}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-foreground font-medium">{stage.stage}</span>
                  <span className="text-muted-foreground">{stage.count} ({stage.rate}%)</span>
                </div>
                <Progress value={stage.rate} className="h-2" />
              </div>
            ))}
          </div>
        </ReportCard>

        {/* Win/Loss + Top Industry */}
        <ReportCard title="Deal Win Rate" subtitle="Won vs Lost">
          <div className="flex items-center gap-4">
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie data={winLossData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value">
                  {winLossData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => `${v}%`} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-3">
              {winLossData.map(d => (
                <div key={d.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
                    <span className="text-xs text-muted-foreground">{d.name}</span>
                  </div>
                  <span className="text-sm font-bold">{d.value}%</span>
                </div>
              ))}
              <div className="text-xs text-muted-foreground pt-1 border-t">
                Based on 93 closed deals this month
              </div>
            </div>
          </div>
        </ReportCard>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Top Sales Reps */}
        <ReportCard title="Top Performing Sales Reps" subtitle="By revenue this month">
          <div className="space-y-3">
            {topReps.map((rep, i) => (
              <div key={rep.name} className="flex items-center gap-3">
                <div className="flex-shrink-0 w-5 text-xs text-muted-foreground font-bold">#{i + 1}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium truncate">{rep.name}</span>
                    <span className="text-primary font-semibold">{fmt(rep.revenue)}</span>
                  </div>
                  <Progress value={rep.rate} className="h-1.5" />
                  <div className="text-[10px] text-muted-foreground mt-0.5">{rep.deals} deals · {rep.rate}% close rate</div>
                </div>
              </div>
            ))}
          </div>
        </ReportCard>

        {/* Top Industries */}
        <ReportCard title="Revenue by Industry" subtitle="Top performing segments">
          <div className="space-y-3">
            {topIndustries.map(ind => (
              <div key={ind.name}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium">{ind.name}</span>
                  <span className="text-muted-foreground">{fmt(ind.revenue)} · {ind.pct}%</span>
                </div>
                <Progress value={ind.pct} className="h-1.5" />
              </div>
            ))}
          </div>
        </ReportCard>
      </div>

      {/* Forecast vs Actual */}
      <ReportCard title="Forecast vs Actual" subtitle="Monthly accuracy tracking">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={revenueData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis tickFormatter={v => `₹${(v/100000).toFixed(0)}L`} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v: number) => fmt(v)} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="revenue" name="Actual" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
            <Bar dataKey="target" name="Forecast" fill="hsl(var(--muted-foreground))" opacity={0.4} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ReportCard>
    </div>
  );
};

export default ExecutiveReports;
