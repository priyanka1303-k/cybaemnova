import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { startOfMonth, endOfMonth, subMonths, format, isAfter, isBefore } from 'date-fns';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  FileText, FileSignature, FileClock, FileCheck, FileX, Plus, ListTree, Loader2, Server, AlertTriangle,
} from 'lucide-react';
import { useAgreements } from '@/hooks/useAgreements';
import { AGREEMENT_TYPE_LABELS } from '@/lib/agreements/seedTemplates';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip as ReTooltip, CartesianGrid,
  PieChart, Pie, Cell, LineChart, Line,
} from 'recharts';

const STATUSES = ['draft', 'sent', 'viewed', 'signed', 'active', 'expired', 'terminated'] as const;
const COLORS = ['hsl(var(--primary))', 'hsl(var(--accent))', '#10b981', '#f59e0b', '#ef4444', '#6366f1', '#8b5cf6'];

const AgreementsDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { agreements, isLoading } = useAgreements();

  // Filters
  const [range, setRange] = useState<'this_month' | 'last_month' | 'last_3' | 'last_6' | 'all'>('this_month');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { from, to } = useMemo(() => {
    const now = new Date();
    if (range === 'this_month') return { from: startOfMonth(now), to: endOfMonth(now) };
    if (range === 'last_month') {
      const lm = subMonths(now, 1);
      return { from: startOfMonth(lm), to: endOfMonth(lm) };
    }
    if (range === 'last_3') return { from: subMonths(now, 3), to: now };
    if (range === 'last_6') return { from: subMonths(now, 6), to: now };
    return { from: new Date(2000, 0, 1), to: now };
  }, [range]);

  const filtered = useMemo(() => {
    return agreements.filter((a) => {
      const created = new Date(a.created_at);
      if (isBefore(created, from) || isAfter(created, to)) return false;
      if (typeFilter !== 'all' && a.agreement_type !== typeFilter) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      return true;
    });
  }, [agreements, from, to, typeFilter, statusFilter]);

  const kpis = useMemo(() => {
    const today = new Date();
    const in30 = new Date(); in30.setDate(today.getDate() + 30);
    const isAmcInfra = (t: string) => t?.startsWith('amc_');
    return {
      total: filtered.length,
      draft: filtered.filter((a) => a.status === 'draft').length,
      sent: filtered.filter((a) => ['sent', 'viewed'].includes(a.status)).length,
      signed: filtered.filter((a) => ['signed', 'active'].includes(a.status)).length,
      expired: filtered.filter(
        (a) => a.status === 'expired' || (a.end_date && new Date(a.end_date) < today),
      ).length,
      activeAmc: agreements.filter(a => isAmcInfra(a.agreement_type) && ['signed', 'active'].includes(a.status) && (!a.end_date || new Date(a.end_date) >= today)).length,
      expiringAmc: agreements.filter(a => isAmcInfra(a.agreement_type) && a.end_date && new Date(a.end_date) >= today && new Date(a.end_date) <= in30).length,
    };
  }, [filtered, agreements]);

  const byType = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((a) => {
      const label = AGREEMENT_TYPE_LABELS[a.agreement_type as keyof typeof AGREEMENT_TYPE_LABELS] || a.agreement_type;
      map.set(label, (map.get(label) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [filtered]);

  const byStatus = useMemo(() => {
    return STATUSES.map((s) => ({
      name: s.charAt(0).toUpperCase() + s.slice(1),
      value: filtered.filter((a) => a.status === s).length,
    })).filter((d) => d.value > 0);
  }, [filtered]);

  const trend = useMemo(() => {
    // Last 6 months trend (uses ALL agreements ignoring date filter for context)
    const months = Array.from({ length: 6 }, (_, i) => subMonths(new Date(), 5 - i));
    return months.map((m) => {
      const start = startOfMonth(m);
      const end = endOfMonth(m);
      const count = agreements.filter((a) => {
        const c = new Date(a.created_at);
        return c >= start && c <= end;
      }).length;
      return { month: format(m, 'MMM'), count };
    });
  }, [agreements]);

  const uniqueTypes = useMemo(
    () => Array.from(new Set(agreements.map((a) => a.agreement_type))),
    [agreements],
  );

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <FileSignature className="h-6 w-6 text-primary" />
              Agreements Dashboard
            </h1>
            <p className="text-sm text-muted-foreground">
              Legal & compliance overview — AMC, NDA, Project, Vendor, Partnership & Investor agreements.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/agreements/list')}>
              <ListTree className="h-4 w-4 mr-2" /> All Agreements
            </Button>
            <Button onClick={() => navigate('/agreements/list?new=1')}>
              <Plus className="h-4 w-4 mr-2" /> New Agreement
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4 flex flex-wrap gap-3 items-center">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Filters:</span>
            <Select value={range} onValueChange={(v) => setRange(v as any)}>
              <SelectTrigger className="w-40 h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="this_month">This Month</SelectItem>
                <SelectItem value="last_month">Last Month</SelectItem>
                <SelectItem value="last_3">Last 3 Months</SelectItem>
                <SelectItem value="last_6">Last 6 Months</SelectItem>
                <SelectItem value="all">All Time</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-44 h-9"><SelectValue placeholder="Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {uniqueTypes.map((t) => (
                  <SelectItem key={t} value={t}>
                    {AGREEMENT_TYPE_LABELS[t as keyof typeof AGREEMENT_TYPE_LABELS] || t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36 h-9"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Badge variant="outline" className="ml-auto">
              {filtered.length} record{filtered.length === 1 ? '' : 's'}
            </Badge>
          </CardContent>
        </Card>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: 'Total', value: kpis.total, icon: FileText, color: 'text-foreground', bg: 'bg-muted' },
            { label: 'Draft', value: kpis.draft, icon: FileClock, color: 'text-muted-foreground', bg: 'bg-muted/60' },
            { label: 'Sent', value: kpis.sent, icon: FileSignature, color: 'text-blue-600', bg: 'bg-blue-500/10' },
            { label: 'Signed', value: kpis.signed, icon: FileCheck, color: 'text-emerald-600', bg: 'bg-emerald-500/10' },
            { label: 'Expired', value: kpis.expired, icon: FileX, color: 'text-destructive', bg: 'bg-destructive/10' },
          ].map((k) => (
            <Card key={k.label}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">{k.label}</span>
                  <div className={`h-7 w-7 rounded-md flex items-center justify-center ${k.bg}`}>
                    <k.icon className={`h-3.5 w-3.5 ${k.color}`} />
                  </div>
                </div>
                <div className={`text-2xl font-bold ${k.color}`}>{k.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Infrastructure / AMC widgets */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/15 flex items-center justify-center">
                <Server className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">Active IT Infra / AMC Contracts</div>
                <div className="text-2xl font-bold mt-0.5">{kpis.activeAmc}</div>
                <div className="text-xs text-muted-foreground mt-0.5">Computer · Network · Server / Cloud · Infra</div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-amber-500/30 bg-amber-500/5">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-amber-500/15 flex items-center justify-center">
                <AlertTriangle className="h-6 w-6 text-amber-600" />
              </div>
              <div className="flex-1">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">AMC Expiring in Next 30 Days</div>
                <div className="text-2xl font-bold mt-0.5 text-amber-700 dark:text-amber-300">{kpis.expiringAmc}</div>
                <div className="text-xs text-muted-foreground mt-0.5">Trigger renewal outreach</div>
              </div>
            </CardContent>
          </Card>
        </div>
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">Monthly Trend (Last 6 Months)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} allowDecimals={false} />
                    <ReTooltip
                      contentStyle={{
                        background: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: 6,
                        fontSize: 12,
                      }}
                    />
                    <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Status Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                {byStatus.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-12">No data in range</p>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                      <Pie
                        data={byStatus}
                        cx="50%"
                        cy="50%"
                        outerRadius={85}
                        innerRadius={45}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {byStatus.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <ReTooltip
                        contentStyle={{
                          background: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: 6,
                          fontSize: 12,
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
                <div className="flex flex-wrap gap-2 mt-2 justify-center">
                  {byStatus.map((s, i) => (
                    <div key={s.name} className="flex items-center gap-1.5 text-xs">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                      <span className="text-muted-foreground">{s.name}</span>
                      <span className="font-medium">{s.value}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle className="text-base">Agreements by Type</CardTitle>
              </CardHeader>
              <CardContent>
                {byType.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-12">No data in range</p>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={byType} margin={{ left: 0, right: 12, top: 6, bottom: 6 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={11} angle={-15} textAnchor="end" height={70} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} allowDecimals={false} />
                      <ReTooltip
                        contentStyle={{
                          background: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: 6,
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="value" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default AgreementsDashboard;
