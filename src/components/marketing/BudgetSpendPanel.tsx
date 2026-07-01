import React, { useMemo, useState } from 'react';
import { useMarketingCampaigns, CAMPAIGN_CHANNELS } from '@/hooks/useMarketingCampaigns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
  PieChart, Pie, Cell,
} from 'recharts';
import { AlertTriangle, Download, IndianRupee, TrendingUp, Wallet, PiggyBank, Target } from 'lucide-react';

const fmt = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0);

const CHANNEL_COLORS = ['#2563eb', '#7c3aed', '#0891b2', '#f59e0b', '#10b981', '#ef4444', '#ec4899', '#6366f1', '#14b8a6', '#f97316', '#64748b'];

const BudgetSpendPanel: React.FC = () => {
  const { data: campaigns = [], isLoading } = useMarketingCampaigns();
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return campaigns.filter((c: any) => {
      if (channelFilter !== 'all' && c.channel !== channelFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (search && !c.campaign_name?.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [campaigns, channelFilter, statusFilter, search]);

  const totals = useMemo(() => {
    const budget = filtered.reduce((s: number, c: any) => s + (Number(c.budget) || 0), 0);
    const spent = filtered.reduce((s: number, c: any) => s + (Number(c.spent) || 0), 0);
    const leads = filtered.reduce((s: number, c: any) => s + (Number(c.leads_generated) || 0), 0);
    const remaining = budget - spent;
    const utilization = budget > 0 ? (spent / budget) * 100 : 0;
    const cpl = leads > 0 ? spent / leads : 0;
    return { budget, spent, remaining, utilization, cpl, leads };
  }, [filtered]);

  const byChannel = useMemo(() => {
    const map = new Map<string, { channel: string; budget: number; spent: number }>();
    for (const c of filtered as any[]) {
      const key = c.channel || 'other';
      const row = map.get(key) || { channel: key, budget: 0, spent: 0 };
      row.budget += Number(c.budget) || 0;
      row.spent += Number(c.spent) || 0;
      map.set(key, row);
    }
    return Array.from(map.values()).map((r) => ({
      ...r,
      label: CAMPAIGN_CHANNELS.find((x) => x.value === r.channel)?.label || r.channel,
      remaining: Math.max(0, r.budget - r.spent),
    }));
  }, [filtered]);

  const alerts = useMemo(() => {
    return (filtered as any[])
      .map((c) => {
        const util = c.budget > 0 ? (c.spent / c.budget) * 100 : 0;
        return { ...c, utilization: util };
      })
      .filter((c) => c.utilization >= 80)
      .sort((a, b) => b.utilization - a.utilization);
  }, [filtered]);

  const exportCsv = () => {
    const rows = [
      ['Campaign', 'Channel', 'Status', 'Budget', 'Spent', 'Remaining', 'Utilization %', 'Leads', 'CPL'],
      ...filtered.map((c: any) => {
        const util = c.budget > 0 ? ((c.spent / c.budget) * 100).toFixed(1) : '0';
        const cpl = c.leads_generated > 0 ? (c.spent / c.leads_generated).toFixed(0) : '0';
        return [c.campaign_name, c.channel, c.status, c.budget, c.spent, (c.budget - c.spent), util, c.leads_generated, cpl];
      }),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `budget-spend-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpi = [
    { label: 'Total Budget', value: fmt(totals.budget), icon: Wallet, tone: 'bg-blue-50 text-blue-600' },
    { label: 'Total Spent', value: fmt(totals.spent), icon: TrendingUp, tone: 'bg-purple-50 text-purple-600' },
    { label: 'Remaining', value: fmt(totals.remaining), icon: PiggyBank, tone: totals.remaining < 0 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600' },
    { label: 'Utilization', value: `${totals.utilization.toFixed(1)}%`, icon: Target, tone: 'bg-amber-50 text-amber-600' },
    { label: 'Avg CPL', value: fmt(totals.cpl), icon: IndianRupee, tone: 'bg-cyan-50 text-cyan-600' },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Budget & Spend</h1>
          <p className="text-sm text-muted-foreground">Track marketing budget allocation, spend and ROI across channels.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-4 w-4 mr-2" /> Export CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="rounded-xl">
        <CardContent className="p-3 flex flex-wrap gap-2 items-center">
          <Input placeholder="Search campaign..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 max-w-xs" />
          <Select value={channelFilter} onValueChange={setChannelFilter}>
            <SelectTrigger className="h-9 w-[180px]"><SelectValue placeholder="Channel" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Channels</SelectItem>
              {CAMPAIGN_CHANNELS.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="paused">Paused</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <div className="ml-auto text-xs text-muted-foreground">
            {filtered.length} campaign{filtered.length === 1 ? '' : 's'}
          </div>
        </CardContent>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {kpi.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label} className="rounded-xl shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{k.label}</span>
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${k.tone}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className="text-[22px] font-semibold mt-2">{k.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Utilization bar */}
      <Card className="rounded-xl">
        <CardContent className="p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Overall Budget Utilization</span>
            <span className="text-muted-foreground">{fmt(totals.spent)} of {fmt(totals.budget)}</span>
          </div>
          <Progress value={Math.min(100, totals.utilization)} className="h-2" />
          {totals.utilization >= 100 && (
            <p className="text-xs text-red-600 flex items-center gap-1"><AlertTriangle className="h-3 w-3" />Budget exceeded</p>
          )}
        </CardContent>
      </Card>

      {/* Charts + Table Tabs */}
      <Tabs defaultValue="channel" className="w-full">
        <TabsList>
          <TabsTrigger value="channel">By Channel</TabsTrigger>
          <TabsTrigger value="campaign">By Campaign</TabsTrigger>
          <TabsTrigger value="alerts">Alerts {alerts.length > 0 && <Badge variant="destructive" className="ml-2 h-4 px-1.5 text-[10px]">{alerts.length}</Badge>}</TabsTrigger>
        </TabsList>

        <TabsContent value="channel" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-2 rounded-xl">
              <CardHeader className="pb-2"><CardTitle className="text-sm">Budget vs Spent by Channel</CardTitle></CardHeader>
              <CardContent className="h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byChannel}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v: any) => fmt(Number(v))} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="budget" fill="#93c5fd" name="Budget" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="spent" fill="#2563eb" name="Spent" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card className="rounded-xl">
              <CardHeader className="pb-2"><CardTitle className="text-sm">Spend Distribution</CardTitle></CardHeader>
              <CardContent className="h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={byChannel.filter((c) => c.spent > 0)} dataKey="spent" nameKey="label" outerRadius={90} innerRadius={50}>
                      {byChannel.map((_, i) => <Cell key={i} fill={CHANNEL_COLORS[i % CHANNEL_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: any) => fmt(Number(v))} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="campaign" className="mt-4">
          <Card className="rounded-xl">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Campaign</TableHead>
                    <TableHead>Channel</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Budget</TableHead>
                    <TableHead className="text-right">Spent</TableHead>
                    <TableHead className="w-[180px]">Utilization</TableHead>
                    <TableHead className="text-right">Leads</TableHead>
                    <TableHead className="text-right">CPL</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading && (
                    <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
                  )}
                  {!isLoading && filtered.length === 0 && (
                    <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No campaigns match filters</TableCell></TableRow>
                  )}
                  {filtered.map((c: any) => {
                    const util = c.budget > 0 ? (c.spent / c.budget) * 100 : 0;
                    const cpl = c.leads_generated > 0 ? c.spent / c.leads_generated : 0;
                    const over = util > 100;
                    return (
                      <TableRow key={c.id}>
                        <TableCell className="font-medium">{c.campaign_name}</TableCell>
                        <TableCell className="text-xs">{CAMPAIGN_CHANNELS.find((x) => x.value === c.channel)?.label || c.channel}</TableCell>
                        <TableCell><Badge variant="outline" className="capitalize">{c.status}</Badge></TableCell>
                        <TableCell className="text-right tabular-nums">{fmt(c.budget)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmt(c.spent)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress value={Math.min(100, util)} className={`h-1.5 flex-1 ${over ? '[&>div]:bg-red-500' : util >= 80 ? '[&>div]:bg-amber-500' : ''}`} />
                            <span className={`text-xs tabular-nums ${over ? 'text-red-600' : ''}`}>{util.toFixed(0)}%</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{c.leads_generated || 0}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmt(cpl)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="alerts" className="mt-4">
          <Card className="rounded-xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" /> Campaigns at or above 80% budget
              </CardTitle>
            </CardHeader>
            <CardContent>
              {alerts.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">No budget alerts. All campaigns are within safe limits.</p>
              ) : (
                <div className="space-y-3">
                  {alerts.map((c) => {
                    const over = c.utilization > 100;
                    return (
                      <div key={c.id} className={`p-3 rounded-lg border ${over ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'}`}>
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <div className="font-medium text-sm">{c.campaign_name}</div>
                            <div className="text-xs text-muted-foreground">
                              {CAMPAIGN_CHANNELS.find((x) => x.value === c.channel)?.label} · {fmt(c.spent)} of {fmt(c.budget)}
                            </div>
                          </div>
                          <Badge variant={over ? 'destructive' : 'outline'}>
                            {over ? 'Over Budget' : `${c.utilization.toFixed(0)}% used`}
                          </Badge>
                        </div>
                        <Progress value={Math.min(100, c.utilization)} className={`h-1.5 ${over ? '[&>div]:bg-red-500' : '[&>div]:bg-amber-500'}`} />
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default BudgetSpendPanel;
