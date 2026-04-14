import React, { useState, useMemo } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format, startOfMonth, endOfMonth, startOfDay, endOfDay, subDays } from 'date-fns';
import {
  UserSearch, Flame, TrendingUp, GitBranch, Users, Download, CalendarIcon,
  CheckCircle, PhoneOff, Clock, XCircle, FileText, BarChart3,
} from 'lucide-react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip as ReTooltip,
  ResponsiveContainer,
} from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { PROSPECT_STATUS_LABELS, type ProspectStatus } from '@/hooks/useProspects';
import { ProspectTagBadge, ProspectTagList, TAG_CATEGORIES, PROSPECT_PRESET_TAGS } from '@/components/prospects/ProspectTagSystem';
import ProspectTagWidget from '@/components/dashboard/widgets/ProspectTagWidget';
import { useToast } from '@/hooks/use-toast';
import { DateRange } from 'react-day-picker';

const CHART_COLORS = [
  'hsl(var(--chart-1, 220 70% 50%))',
  'hsl(var(--chart-2, 160 60% 45%))',
  'hsl(var(--chart-3, 30 80% 55%))',
  'hsl(var(--chart-4, 280 65% 60%))',
  'hsl(var(--chart-5, 340 75% 55%))',
  'hsl(var(--primary))',
  'hsl(var(--destructive))',
  'hsl(var(--muted-foreground))',
];

const STATUS_GROUPS: { key: string; label: string; icon: React.ElementType; statuses: ProspectStatus[]; color: string }[] = [
  { key: 'new', label: 'New', icon: Users, statuses: ['not_called'], color: 'bg-muted text-muted-foreground' },
  { key: 'contacted', label: 'Contacted', icon: CheckCircle, statuses: ['call_attempted', 'connected', 'contacted', 'mail_sent', 'not_reachable'], color: 'bg-blue-500/15 text-blue-700 dark:text-blue-400' },
  { key: 'qualified', label: 'Qualified', icon: Flame, statuses: ['interested', 'requirement_received'], color: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' },
  { key: 'followup', label: 'Follow-up', icon: Clock, statuses: ['follow_up_required', 'callback_scheduled', 'nurturing'], color: 'bg-amber-500/15 text-amber-700 dark:text-amber-400' },
  { key: 'advanced', label: 'Advanced', icon: FileText, statuses: ['meeting_scheduled', 'proposal_sent'], color: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-400' },
  { key: 'not_interested', label: 'Not Interested', icon: XCircle, statuses: ['not_interested', 'do_not_call'], color: 'bg-red-500/15 text-red-700 dark:text-red-400' },
  { key: 'converted', label: 'Converted', icon: TrendingUp, statuses: ['converted_to_lead'], color: 'bg-purple-500/15 text-purple-700 dark:text-purple-400' },
];

type DatePreset = 'today' | 'week' | 'month' | 'all' | 'custom';

const ProspectReport: React.FC = () => {
  const { user, role } = useAuth();
  const { tenant } = useTenant();
  const { toast } = useToast();
  const tenantId = tenant?.id;

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');
  const [userFilter, setUserFilter] = useState('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [customRange, setCustomRange] = useState<DateRange | undefined>();
  const [viewTab, setViewTab] = useState<'summary' | 'qualified' | 'userwise'>('summary');

  const isManager = ['admin', 'tenant_admin', 'founder', 'branch_manager', 'sales_manager'].includes(role || '');

  // Fetch all prospects for report
  const { data: prospects = [], isLoading } = useQuery({
    queryKey: ['prospect-status-report', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('prospects')
        .select('id, business_name, contact_person, mobile, email, status, source, ai_score, tags, assigned_sales_executive_id, created_at, updated_at, is_converted, deleted_at, created_by_user_id')
        .eq('tenant_id', tenantId!)
        .is('deleted_at', null);
      if (error) throw error;
      return data || [];
    },
    enabled: !!user && !!tenantId,
  });

  // Fetch profiles for user names
  const userIds = useMemo(() => {
    const ids = new Set<string>();
    prospects.forEach(p => {
      if (p.assigned_sales_executive_id) ids.add(p.assigned_sales_executive_id);
    });
    return Array.from(ids);
  }, [prospects]);

  const { data: profiles = [] } = useQuery({
    queryKey: ['report-profiles', userIds],
    queryFn: async () => {
      if (userIds.length === 0) return [];
      const { data } = await supabase.from('profiles').select('id, full_name').in('id', userIds);
      return data || [];
    },
    enabled: userIds.length > 0,
  });

  const profileMap = useMemo(() => new Map(profiles.map(p => [p.id, p.full_name])), [profiles]);

  // Date filter logic
  const dateRange = useMemo(() => {
    const now = new Date();
    switch (datePreset) {
      case 'today': return { from: startOfDay(now), to: endOfDay(now) };
      case 'week': return { from: startOfDay(subDays(now, 7)), to: endOfDay(now) };
      case 'month': return { from: startOfMonth(now), to: endOfMonth(now) };
      case 'custom': return customRange ? { from: customRange.from, to: customRange.to } : null;
      default: return null;
    }
  }, [datePreset, customRange]);

  // Filtered prospects
  const filtered = useMemo(() => {
    return prospects.filter(p => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (tagFilter !== 'all' && !(p.tags || []).includes(tagFilter)) return false;
      if (userFilter !== 'all') {
        if (userFilter === '_unassigned' && p.assigned_sales_executive_id) return false;
        if (userFilter !== '_unassigned' && p.assigned_sales_executive_id !== userFilter) return false;
      }
      if (dateRange?.from) {
        const d = new Date(p.created_at);
        if (d < dateRange.from) return false;
        if (dateRange.to && d > dateRange.to) return false;
      }
      return true;
    });
  }, [prospects, statusFilter, tagFilter, userFilter, dateRange]);

  // Status counts from filtered
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(p => { counts[p.status] = (counts[p.status] || 0) + 1; });
    return counts;
  }, [filtered]);

  // Group counts
  const groupCounts = useMemo(() => {
    return STATUS_GROUPS.map(g => ({
      ...g,
      count: g.statuses.reduce((s, st) => s + (statusCounts[st] || 0), 0),
    }));
  }, [statusCounts]);

  // Qualified prospects
  const qualifiedProspects = useMemo(() =>
    filtered.filter(p => ['interested', 'requirement_received', 'meeting_scheduled', 'proposal_sent'].includes(p.status)),
  [filtered]);

  // User-wise stats
  const userWiseData = useMemo(() => {
    const map: Record<string, { name: string; total: number; qualified: number; converted: number; followup: number; invalid: number }> = {};
    filtered.forEach(p => {
      const uid = p.assigned_sales_executive_id || '_unassigned';
      const name = uid === '_unassigned' ? 'Unassigned' : (profileMap.get(uid) || 'Unknown');
      if (!map[uid]) map[uid] = { name, total: 0, qualified: 0, converted: 0, followup: 0, invalid: 0 };
      map[uid].total++;
      if (['interested', 'requirement_received'].includes(p.status)) map[uid].qualified++;
      if (p.status === 'converted_to_lead') map[uid].converted++;
      if (['follow_up_required', 'callback_scheduled', 'nurturing'].includes(p.status)) map[uid].followup++;
      if (['not_interested', 'do_not_call'].includes(p.status)) map[uid].invalid++;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [filtered, profileMap]);

  // CSV export
  const exportCSV = () => {
    const rows = viewTab === 'userwise'
      ? [['User', 'Total', 'Qualified', 'Converted', 'Follow-up', 'Not Interested'],
         ...userWiseData.map(u => [u.name, u.total, u.qualified, u.converted, u.followup, u.invalid])]
      : [['Business', 'Contact', 'Status', 'AI Score', 'Tags', 'Assigned To', 'Created', 'Updated'],
         ...(viewTab === 'qualified' ? qualifiedProspects : filtered).map(p => [
           p.business_name,
           p.contact_person || '',
           PROSPECT_STATUS_LABELS[p.status as ProspectStatus] || p.status,
           p.ai_score ?? '',
           (p.tags || []).join('; '),
           profileMap.get(p.assigned_sales_executive_id || '') || 'Unassigned',
           format(new Date(p.created_at), 'yyyy-MM-dd'),
           format(new Date(p.updated_at), 'yyyy-MM-dd'),
         ])];

    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prospect-${viewTab}-report-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Report exported as CSV' });
  };

  // Status pie chart data
  const pieData = useMemo(() =>
    groupCounts.filter(g => g.count > 0).map(g => ({ name: g.label, value: g.count })),
  [groupCounts]);

  const conversionRate = filtered.length > 0
    ? Math.round((filtered.filter(p => p.status === 'converted_to_lead').length / filtered.length) * 100)
    : 0;

  if (isLoading) {
    return (
      <MainLayout>
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)}
          </div>
          <Skeleton className="h-96 rounded-lg" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              Prospect Status Report
            </h1>
            <p className="text-xs text-muted-foreground">
              Analyze prospect pipeline by status, tags, and user performance
              {filtered.length > 0 && <span className="ml-1">· {filtered.length} prospects</span>}
            </p>
          </div>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={exportCSV}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>

        {/* Filters */}
        <Card className="border-border/60">
          <CardContent className="p-3">
            <div className="flex flex-wrap gap-2 items-center">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px] h-8 text-xs">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {Object.entries(PROSPECT_STATUS_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={tagFilter} onValueChange={setTagFilter}>
                <SelectTrigger className="w-[160px] h-8 text-xs">
                  <SelectValue placeholder="All Tags" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tags</SelectItem>
                  {TAG_CATEGORIES.map(cat => (
                    <React.Fragment key={cat.key}>
                      <SelectItem value={`__h_${cat.key}`} disabled className="text-[10px] font-semibold uppercase">
                        {cat.icon} {cat.label}
                      </SelectItem>
                      {PROSPECT_PRESET_TAGS.filter(t => t.category === cat.key).map(t => (
                        <SelectItem key={t.label} value={t.label} className="pl-6">{t.emoji} {t.label}</SelectItem>
                      ))}
                    </React.Fragment>
                  ))}
                </SelectContent>
              </Select>

              {isManager && (
                <Select value={userFilter} onValueChange={setUserFilter}>
                  <SelectTrigger className="w-[160px] h-8 text-xs">
                    <SelectValue placeholder="All Users" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Users</SelectItem>
                    <SelectItem value="_unassigned">Unassigned</SelectItem>
                    {profiles.map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              <Select value={datePreset} onValueChange={(v) => setDatePreset(v as DatePreset)}>
                <SelectTrigger className="w-[130px] h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="week">Last 7 Days</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                  <SelectItem value="custom">Custom Range</SelectItem>
                </SelectContent>
              </Select>

              {datePreset === 'custom' && (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
                      <CalendarIcon className="h-3 w-3" />
                      {customRange?.from ? format(customRange.from, 'MMM d') : 'From'} - {customRange?.to ? format(customRange.to, 'MMM d') : 'To'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="range"
                      selected={customRange}
                      onSelect={setCustomRange}
                      numberOfMonths={2}
                      className="p-3 pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
              )}

              {(statusFilter !== 'all' || tagFilter !== 'all' || userFilter !== 'all' || datePreset !== 'all') && (
                <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => {
                  setStatusFilter('all'); setTagFilter('all'); setUserFilter('all'); setDatePreset('all');
                }}>
                  Clear Filters
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Status Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {groupCounts.map(g => (
            <Card key={g.key} className="border-border/60 cursor-pointer hover:shadow-sm transition-shadow"
              onClick={() => setStatusFilter(g.statuses[0])}>
              <CardContent className="p-3 text-center">
                <g.icon className="h-4 w-4 mx-auto mb-1 text-muted-foreground" />
                <p className="text-lg font-bold">{g.count}</p>
                <p className="text-[10px] text-muted-foreground">{g.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KPICard icon={Users} label="Total Prospects" value={filtered.length} color="primary" />
          <KPICard icon={Flame} label="Qualified Leads" value={qualifiedProspects.length} color="emerald-600" />
          <KPICard icon={TrendingUp} label="Conversion Rate" value={`${conversionRate}%`} color="purple-600" />
          <KPICard icon={PhoneOff} label="Invalid/Rejected"
            value={filtered.filter(p => ['not_interested', 'do_not_call'].includes(p.status)).length}
            color="destructive" />
        </div>

        {/* View Tabs */}
        <Tabs value={viewTab} onValueChange={(v) => setViewTab(v as typeof viewTab)}>
          <TabsList>
            <TabsTrigger value="summary" className="text-xs">📊 Summary</TabsTrigger>
            <TabsTrigger value="qualified" className="text-xs">✅ Qualified Leads</TabsTrigger>
            {isManager && <TabsTrigger value="userwise" className="text-xs">👥 User-wise</TabsTrigger>}
          </TabsList>
        </Tabs>

        {/* Tab Content */}
        {viewTab === 'summary' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Status Distribution Pie */}
            <Card className="border-border/60">
              <CardHeader className="py-3 px-4 pb-1">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <UserSearch className="h-4 w-4 text-muted-foreground" />
                  Status Distribution
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                {pieData.length === 0 ? <EmptyState /> : (
                  <div className="flex items-center gap-4">
                    <ResponsiveContainer width="50%" height={220}>
                      <PieChart>
                        <Pie data={pieData} dataKey="value" cx="50%" cy="50%" outerRadius={80} strokeWidth={2}>
                          {pieData.map((_, idx) => <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />)}
                        </Pie>
                        <ReTooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="space-y-1.5 flex-1">
                      {pieData.map((d, idx) => (
                        <div key={d.name} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                            <span className="truncate">{d.name}</span>
                          </div>
                          <span className="font-bold">{d.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Conversion Funnel */}
            <Card className="border-border/60">
              <CardHeader className="py-3 px-4 pb-1">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-muted-foreground" />
                  Conversion Funnel
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                {filtered.length === 0 ? <EmptyState /> : (
                  <FunnelView prospects={filtered} conversionRate={conversionRate} />
                )}
              </CardContent>
            </Card>

            {/* Tag Distribution */}
            <ProspectTagWidget />

            {/* User Performance Bar (managers only) */}
            {isManager && userWiseData.length > 0 && (
              <Card className="border-border/60">
                <CardHeader className="py-3 px-4 pb-1">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    User Performance
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={userWiseData.slice(0, 8)} layout="vertical" margin={{ left: 10 }}>
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={90} />
                      <ReTooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                      <Bar dataKey="qualified" fill="hsl(var(--chart-2, 160 60% 45%))" name="Qualified" stackId="a" radius={0} />
                      <Bar dataKey="converted" fill="hsl(var(--chart-4, 280 65% 60%))" name="Converted" stackId="a" radius={0} />
                      <Bar dataKey="followup" fill="hsl(var(--chart-3, 30 80% 55%))" name="Follow-up" stackId="a" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {viewTab === 'qualified' && (
          <Card className="border-border/60">
            <CardHeader className="py-3 px-4 pb-1">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Flame className="h-4 w-4 text-emerald-600" />
                Qualified Leads
                <Badge variant="secondary" className="ml-auto text-xs">{qualifiedProspects.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {qualifiedProspects.length === 0 ? (
                <div className="py-12 text-center">
                  <CheckCircle className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No qualified prospects found for current filters.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="text-xs">
                        <TableHead>Business</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>AI Score</TableHead>
                        <TableHead>Tags</TableHead>
                        <TableHead>Assigned To</TableHead>
                        <TableHead>Last Updated</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {qualifiedProspects.map(p => (
                        <TableRow key={p.id} className="text-xs">
                          <TableCell className="font-medium">{p.business_name}</TableCell>
                          <TableCell>{p.contact_person || '—'}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-[10px]">
                              {PROSPECT_STATUS_LABELS[p.status as ProspectStatus] || p.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {p.ai_score != null ? (
                              <Badge variant={p.ai_score >= 70 ? 'default' : 'secondary'} className="text-[10px]">
                                {p.ai_score}
                              </Badge>
                            ) : '—'}
                          </TableCell>
                          <TableCell>
                            <ProspectTagList tags={p.tags} max={3} />
                          </TableCell>
                          <TableCell>{profileMap.get(p.assigned_sales_executive_id || '') || 'Unassigned'}</TableCell>
                          <TableCell className="text-muted-foreground whitespace-nowrap">
                            {format(new Date(p.updated_at), 'dd MMM yyyy')}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {viewTab === 'userwise' && isManager && (
          <Card className="border-border/60">
            <CardHeader className="py-3 px-4 pb-1">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                User-wise Performance
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="text-xs">
                      <TableHead>User</TableHead>
                      <TableHead className="text-center">Total</TableHead>
                      <TableHead className="text-center">Qualified</TableHead>
                      <TableHead className="text-center">Converted</TableHead>
                      <TableHead className="text-center">Follow-up</TableHead>
                      <TableHead className="text-center">Not Interested</TableHead>
                      <TableHead className="text-center">Conv. Rate</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {userWiseData.map(u => (
                      <TableRow key={u.name} className="text-xs">
                        <TableCell className="font-medium">{u.name}</TableCell>
                        <TableCell className="text-center font-bold">{u.total}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-700 border-emerald-300">{u.qualified}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className="text-[10px] bg-purple-500/10 text-purple-700 border-purple-300">{u.converted}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-700 border-amber-300">{u.followup}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className="text-[10px] bg-red-500/10 text-red-700 border-red-300">{u.invalid}</Badge>
                        </TableCell>
                        <TableCell className="text-center font-bold">
                          {u.total > 0 ? Math.round((u.converted / u.total) * 100) : 0}%
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  );
};

function KPICard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: string | number; color: string }) {
  return (
    <Card className="border-border/60">
      <CardContent className="p-4 flex items-center gap-3">
        <div className={cn('p-2 rounded-lg', `bg-${color}/10`)}>
          <Icon className={cn('h-5 w-5', `text-${color}`)} />
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
          <p className="text-xl font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function FunnelView({ prospects, conversionRate }: { prospects: typeof Array.prototype; conversionRate: number }) {
  const total = (prospects as any[]).length;
  const stages = [
    { name: 'Total', value: total, fill: 'hsl(var(--muted-foreground))' },
    { name: 'Contacted', value: (prospects as any[]).filter((p: any) => p.status !== 'not_called').length, fill: 'hsl(var(--primary))' },
    { name: 'Qualified', value: (prospects as any[]).filter((p: any) => ['interested', 'requirement_received', 'meeting_scheduled', 'proposal_sent', 'converted_to_lead'].includes(p.status)).length, fill: 'hsl(var(--chart-2, 160 60% 45%))' },
    { name: 'Advanced', value: (prospects as any[]).filter((p: any) => ['meeting_scheduled', 'proposal_sent', 'converted_to_lead'].includes(p.status)).length, fill: 'hsl(var(--chart-4, 280 65% 60%))' },
    { name: 'Converted', value: (prospects as any[]).filter((p: any) => p.status === 'converted_to_lead').length, fill: 'hsl(var(--chart-5, 340 75% 55%))' },
  ];

  return (
    <div className="space-y-2">
      {stages.map((stage, idx) => {
        const widthPct = total > 0 ? Math.max((stage.value / total) * 100, 5) : 0;
        const dropoff = idx > 0 && stages[idx - 1].value > 0
          ? Math.round(((stages[idx - 1].value - stage.value) / stages[idx - 1].value) * 100)
          : 0;
        return (
          <div key={stage.name}>
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-xs">{stage.name}</span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold">{stage.value}</span>
                {idx > 0 && dropoff > 0 && (
                  <Badge variant="outline" className="text-[9px] h-4 px-1 text-destructive border-destructive/30">-{dropoff}%</Badge>
                )}
              </div>
            </div>
            <div className="h-5 rounded bg-muted/20 overflow-hidden">
              <div className="h-full rounded transition-all" style={{ width: `${widthPct}%`, backgroundColor: stage.fill }} />
            </div>
          </div>
        );
      })}
      <div className="text-center pt-2 border-t border-border/50">
        <span className="text-sm font-bold">{conversionRate}%</span>
        <span className="text-xs text-muted-foreground ml-1">overall conversion</span>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <UserSearch className="h-8 w-8 text-muted-foreground/30 mb-2" />
      <p className="text-xs text-muted-foreground">No data available</p>
    </div>
  );
}

export default ProspectReport;
