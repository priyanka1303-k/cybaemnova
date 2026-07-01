import React from 'react';
import { Card } from '@/components/ui/card';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';

interface DailyRow {
  metric_date: string;
  spend: number;
  clicks: number;
  conversions: number;
  revenue: number;
  impressions: number;
  device?: string | null;
  location?: string | null;
  hour_of_day?: number | null;
}

interface Campaign {
  id: string;
  name: string;
  status: string;
  daily_budget: number | null;
  monthly_budget: number | null;
}

const ChartCard: React.FC<React.PropsWithChildren<{ title: string; hint?: string }>> = ({ title, hint, children }) => (
  <Card className="p-4 rounded-xl border border-border/60 shadow-sm">
    <div className="flex items-baseline justify-between mb-3">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {hint && <span className="text-[11px] text-muted-foreground">{hint}</span>}
    </div>
    <div className="h-[220px]">
      <ResponsiveContainer width="100%" height="100%">
        {children as any}
      </ResponsiveContainer>
    </div>
  </Card>
);

const COLORS = ['#4285F4', '#34A853', '#FBBC04', '#EA4335', '#9333EA', '#0891B2', '#DB2777'];

const groupBy = <T,>(arr: T[], keyFn: (r: T) => string) => {
  const map = new Map<string, T[]>();
  arr.forEach((r) => {
    const k = keyFn(r);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(r);
  });
  return map;
};

const AdsCharts: React.FC<{ daily: DailyRow[]; campaigns: Campaign[] }> = ({ daily, campaigns }) => {
  // Daily spend
  const bySpendDate = Array.from(groupBy(daily, (r) => r.metric_date).entries())
    .map(([date, rows]) => ({
      date: date.slice(5),
      spend: rows.reduce((s, r) => s + Number(r.spend || 0), 0),
      revenue: rows.reduce((s, r) => s + Number(r.revenue || 0), 0),
      clicks: rows.reduce((s, r) => s + Number(r.clicks || 0), 0),
      conversions: rows.reduce((s, r) => s + Number(r.conversions || 0), 0),
    }));

  // Campaign performance
  const byDevice = Array.from(groupBy(daily.filter((r) => r.device), (r) => r.device || 'Unknown').entries())
    .map(([name, rows]) => ({ name, value: rows.reduce((s, r) => s + Number(r.clicks || 0), 0) }));

  const byLocation = Array.from(groupBy(daily.filter((r) => r.location), (r) => r.location || 'Unknown').entries())
    .slice(0, 6)
    .map(([name, rows]) => ({ name, spend: rows.reduce((s, r) => s + Number(r.spend || 0), 0) }));

  const byHour = Array.from({ length: 24 }, (_, h) => ({
    hour: `${h}h`,
    clicks: daily.filter((r) => r.hour_of_day === h).reduce((s, r) => s + Number(r.clicks || 0), 0),
  }));

  const budgetUsage = campaigns
    .filter((c) => c.monthly_budget)
    .slice(0, 6)
    .map((c) => {
      const spent = daily.filter((r: any) => r.campaign_id === c.id).reduce((s, r) => s + Number(r.spend || 0), 0);
      return { name: c.name.slice(0, 14), used: spent, budget: Number(c.monthly_budget) };
    });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <ChartCard title="Daily Spend" hint="Last 30 days">
        <AreaChart data={bySpendDate}>
          <defs>
            <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4285F4" stopOpacity={0.4} />
              <stop offset="100%" stopColor="#4285F4" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Area type="monotone" dataKey="spend" stroke="#4285F4" fill="url(#spendGrad)" strokeWidth={2} />
        </AreaChart>
      </ChartCard>

      <ChartCard title="Revenue Trend" hint="Last 30 days">
        <LineChart data={bySpendDate}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Line type="monotone" dataKey="revenue" stroke="#34A853" strokeWidth={2} dot={false} />
        </LineChart>
      </ChartCard>

      <ChartCard title="Clicks vs Conversions">
        <BarChart data={bySpendDate}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="clicks" fill="#4285F4" radius={[4, 4, 0, 0]} />
          <Bar dataKey="conversions" fill="#EA4335" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartCard>

      <ChartCard title="Device Performance">
        {byDevice.length > 0 ? (
          <PieChart>
            <Pie data={byDevice} dataKey="value" nameKey="name" outerRadius={80} label={{ fontSize: 11 }}>
              {byDevice.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Pie>
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 11 }} />
          </PieChart>
        ) : (
          <div className="flex items-center justify-center h-full text-sm text-muted-foreground">No device data yet</div>
        )}
      </ChartCard>

      <ChartCard title="Top Locations" hint="By spend">
        <BarChart data={byLocation} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis type="number" tick={{ fontSize: 11 }} />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={80} />
          <Tooltip />
          <Bar dataKey="spend" fill="#9333EA" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ChartCard>

      <ChartCard title="Hourly Performance" hint="Clicks by hour">
        <BarChart data={byHour}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="hour" tick={{ fontSize: 10 }} interval={2} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Bar dataKey="clicks" fill="#0891B2" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ChartCard>

      <ChartCard title="Campaign Performance" hint="Spend by campaign">
        <BarChart data={campaigns.slice(0, 8).map((c) => ({
          name: c.name.slice(0, 12),
          spend: daily.filter((r: any) => r.campaign_id === c.id).reduce((s, r) => s + Number(r.spend || 0), 0),
        }))}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="name" tick={{ fontSize: 10 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Bar dataKey="spend" fill="#4285F4" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartCard>

      <ChartCard title="Budget Usage" hint="Monthly budget vs spend">
        {budgetUsage.length > 0 ? (
          <BarChart data={budgetUsage}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="name" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="budget" fill="#E5E7EB" radius={[4, 4, 0, 0]} />
            <Bar dataKey="used" fill="#FBBC04" radius={[4, 4, 0, 0]} />
          </BarChart>
        ) : (
          <div className="flex items-center justify-center h-full text-sm text-muted-foreground">Set a monthly budget on a campaign to see usage</div>
        )}
      </ChartCard>
    </div>
  );
};

export default AdsCharts;
