import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { Users, TrendingUp, TrendingDown, CalendarIcon, ArrowDown, ArrowRight, Sparkles, Filter, Activity, PieChart as PieIcon, Target } from 'lucide-react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line, Legend,
  AreaChart, Area,
} from 'recharts';
import { type ProspectStatus } from '@/hooks/useProspects';
import { format, startOfDay, endOfDay, startOfMonth, endOfMonth, subMonths,
  startOfQuarter, endOfQuarter, subQuarters, startOfYear, eachDayOfInterval,
  eachMonthOfInterval, isSameDay, isSameMonth } from 'date-fns';
import {
  LEAD_BUCKETS, STATUS_TO_BUCKET, BUCKET_TO_STATUSES, QUALIFIED_STATUSES,
  CONTACTED_STATUSES, NEW_STATUSES, INTERESTED_STATUSES, CONVERTED_STATUSES,
  isConverted, type LeadBucket,
} from './ProspectDashboardConstants';
import ProspectDrillDownSheet from './ProspectDrillDownSheet';

const MANAGER_ROLES = ['admin', 'tenant_admin', 'founder', 'branch_manager', 'sales_manager', 'delivery_manager', 'operations_manager', 'super_admin'];

type DateFilter = 'today' | 'this_week' | 'this_month' | 'last_month' | 'this_quarter' | 'last_quarter' | 'this_year' | 'all' | 'custom';

const DATE_FILTER_LABELS: Record<DateFilter, string> = {
  today: 'Today',
  this_week: 'This Week',
  this_month: 'This Month',
  last_month: 'Last Month',
  this_quarter: 'This Quarter',
  last_quarter: 'Last Quarter',
  this_year: 'This Year',
  all: 'All Time',
  custom: 'Custom Range',
};

function getDateRange(filter: DateFilter, customFrom?: Date, customTo?: Date): { from: Date; to: Date } | null {
  const now = new Date();
  switch (filter) {
    case 'today': return { from: startOfDay(now), to: endOfDay(now) };
    case 'this_week': {
      const day = now.getDay();
      const diff = (day + 6) % 7;
      const from = new Date(now); from.setDate(now.getDate() - diff);
      return { from: startOfDay(from), to: endOfDay(now) };
    }
    case 'this_month': return { from: startOfMonth(now), to: endOfDay(now) };
    case 'last_month': {
      const prev = subMonths(now, 1);
      return { from: startOfMonth(prev), to: endOfMonth(prev) };
    }
    case 'this_quarter': return { from: startOfQuarter(now), to: endOfDay(now) };
    case 'last_quarter': {
      const prev = subQuarters(now, 1);
      return { from: startOfQuarter(prev), to: endOfQuarter(prev) };
    }
    case 'this_year': return { from: startOfYear(now), to: endOfDay(now) };
    case 'custom':
      if (customFrom && customTo) return { from: startOfDay(customFrom), to: endOfDay(customTo) };
      return null;
    default: return null;
  }
}

interface ProspectHubDashboardProps {
  onFilterClick?: (statusTab: string) => void;
}

const ProspectHubDashboard: React.FC<ProspectHubDashboardProps> = () => {
  const { user, role } = useAuth();
  const { tenantId } = useTenantFilter();
  const isManager = MANAGER_ROLES.includes(role || '');

  const [dateFilter, setDateFilter] = useState<DateFilter>('this_month');
  const [scopeFilter, setScopeFilter] = useState<'my' | 'all'>(isManager ? 'all' : 'my');
  const [userFilter, setUserFilter] = useState<string>('all');
  const [customFrom, setCustomFrom] = useState<Date | undefined>();
  const [customTo, setCustomTo] = useState<Date | undefined>();
  const [calOpen, setCalOpen] = useState(false);
  const [drillBucket, setDrillBucket] = useState<LeadBucket | null>(null);

  const effectiveRange = useMemo(
    () => getDateRange(dateFilter, customFrom, customTo),
    [dateFilter, customFrom, customTo],
  );

  // ---- Main query (full unfiltered dataset for charts) ----
  const { data, isLoading } = useQuery({
    queryKey: ['prospect-hub-dashboard-v2', tenantId, user?.id, scopeFilter, role],
    enabled: !!tenantId && !!user,
    refetchInterval: 30000,
    queryFn: async () => {
      let junctionIds: string[] = [];
      if (scopeFilter === 'my' && user?.id) {
        const { data: assignments } = await supabase
          .from('prospect_assignments').select('prospect_id').eq('user_id', user.id);
        junctionIds = (assignments || []).map(a => a.prospect_id);
      }

      let q = supabase
        .from('prospects')
        .select('id, business_name, contact_person, mobile, status, ai_score, is_converted, assigned_to, created_by_user_id, created_at, updated_at')
        .eq('tenant_id', tenantId!)
        .is('deleted_at', null);

      if (scopeFilter === 'my' && user?.id) {
        if (junctionIds.length > 0) {
          q = q.or(`assigned_to.eq.${user.id},created_by_user_id.eq.${user.id},id.in.(${junctionIds.join(',')})`);
        } else {
          q = q.or(`assigned_to.eq.${user.id},created_by_user_id.eq.${user.id}`);
        }
      }

      const { data: rows, error } = await q.order('created_at', { ascending: false });
      if (error) throw error;
      const prospects = rows || [];

      const userIds = [...new Set(prospects.map(p => p.assigned_to).filter(Boolean))] as string[];
      const profileMap = new Map<string, string>();
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles').select('id, full_name').in('id', userIds);
        (profiles || []).forEach(p => profileMap.set(p.id, p.full_name || 'Unknown'));
      }

      return { prospects, profileMap };
    },
  });

  const allProspects = useMemo(() => data?.prospects || [], [data?.prospects]);
  const profileMap = data?.profileMap || new Map<string, string>();

  // Apply date + user filter client-side
  const prospects = useMemo(() => {
    return allProspects.filter(p => {
      if (effectiveRange) {
        const d = new Date(p.created_at);
        if (d < effectiveRange.from || d > effectiveRange.to) return false;
      }
      if (userFilter !== 'all' && p.assigned_to !== userFilter) return false;
      return true;
    });
  }, [allProspects, effectiveRange, userFilter]);

  // Previous period for % change
  const prevRangeProspects = useMemo(() => {
    if (!effectiveRange) return [];
    const span = effectiveRange.to.getTime() - effectiveRange.from.getTime();
    const prevFrom = new Date(effectiveRange.from.getTime() - span - 1);
    const prevTo = new Date(effectiveRange.from.getTime() - 1);
    return allProspects.filter(p => {
      const d = new Date(p.created_at);
      if (d < prevFrom || d > prevTo) return false;
      if (userFilter !== 'all' && p.assigned_to !== userFilter) return false;
      return true;
    });
  }, [allProspects, effectiveRange, userFilter]);

  // ---- Bucket counts (current period) ----
  const counts = useMemo(() => {
    const c: Record<LeadBucket, number> = { new: 0, contacted: 0, interested: 0, qualified: 0, not_qualified: 0, converted: 0 };
    prospects.forEach(p => {
      const status = p.status as ProspectStatus;
      // Inclusive Qualified rule
      if (QUALIFIED_STATUSES.includes(status) || isConverted(p)) c.qualified++;
      const bucket = STATUS_TO_BUCKET[status];
      if (bucket && bucket !== 'qualified') c[bucket]++;
    });
    return c;
  }, [prospects]);

  const prevCounts = useMemo(() => {
    const c: Record<LeadBucket, number> = { new: 0, contacted: 0, interested: 0, qualified: 0, not_qualified: 0, converted: 0 };
    prevRangeProspects.forEach(p => {
      const status = p.status as ProspectStatus;
      if (QUALIFIED_STATUSES.includes(status) || isConverted(p)) c.qualified++;
      const bucket = STATUS_TO_BUCKET[status];
      if (bucket && bucket !== 'qualified') c[bucket]++;
    });
    return c;
  }, [prevRangeProspects]);

  const total = prospects.length;
  const prevTotal = prevRangeProspects.length;
  const totalDelta = prevTotal > 0 ? Math.round(((total - prevTotal) / prevTotal) * 100) : null;

  // Helper: drill list for bucket
  const drillProspects = useMemo(() => {
    if (!drillBucket) return [];
    if (drillBucket === 'qualified') {
      return prospects.filter(p => QUALIFIED_STATUSES.includes(p.status as ProspectStatus) || isConverted(p));
    }
    const allowed = BUCKET_TO_STATUSES[drillBucket];
    return prospects.filter(p => allowed.includes(p.status as ProspectStatus));
  }, [drillBucket, prospects]);

  // ---- Funnel stages (cumulative supersets → monotonically decreasing) ----
  const funnelStages = useMemo(() => {
    const POST_CONTACT = [
      ...CONTACTED_STATUSES, ...INTERESTED_STATUSES,
      'meeting_scheduled', 'proposal_sent',
      ...QUALIFIED_STATUSES, ...CONVERTED_STATUSES,
    ];
    const POST_INTEREST = [
      ...INTERESTED_STATUSES,
      'meeting_scheduled', 'proposal_sent',
      ...QUALIFIED_STATUSES, ...CONVERTED_STATUSES,
    ];
    const POST_QUALIFIED = [...QUALIFIED_STATUSES, ...CONVERTED_STATUSES];

    const reachedContacted = prospects.filter(p => POST_CONTACT.includes(p.status as ProspectStatus)).length;
    const reachedInterested = prospects.filter(p => POST_INTEREST.includes(p.status as ProspectStatus)).length;
    const reachedQualified = prospects.filter(p => POST_QUALIFIED.includes(p.status as ProspectStatus) || isConverted(p)).length;
    const convertedCount = prospects.filter(isConverted).length;

    const stages = [
      { key: 'total',      label: 'All Prospects', count: total,             bucket: 'new' as LeadBucket,        color: 'hsl(220, 9%, 60%)' },
      { key: 'contacted',  label: 'Contacted',     count: reachedContacted,  bucket: 'contacted' as LeadBucket,  color: 'hsl(217, 91%, 60%)' },
      { key: 'interested', label: 'Interested',    count: reachedInterested, bucket: 'interested' as LeadBucket, color: 'hsl(38, 92%, 55%)' },
      { key: 'qualified',  label: 'Qualified',     count: reachedQualified,  bucket: 'qualified' as LeadBucket,  color: 'hsl(142, 71%, 45%)' },
      { key: 'converted',  label: 'Converted',     count: convertedCount,    bucket: 'converted' as LeadBucket,  color: 'hsl(142, 80%, 30%)' },
    ];
    return stages.map((s, i) => {
      const prev = i === 0 ? null : stages[i - 1].count;
      const conversionPct = prev && prev > 0 ? Math.round((s.count / prev) * 100) : null;
      return { ...s, conversionPct };
    });
  }, [prospects, total]);

  // Trend chart
  const trendData = useMemo(() => {
    if (!effectiveRange) {
      // group by month for last 12 months from allProspects
      const now = new Date();
      const months = eachMonthOfInterval({ start: subMonths(now, 11), end: now });
      return months.map(m => {
        const monthly = allProspects.filter(p => isSameMonth(new Date(p.created_at), m));
        return {
          label: format(m, 'MMM'),
          total: monthly.length,
          qualified: monthly.filter(p => QUALIFIED_STATUSES.includes(p.status as ProspectStatus) || isConverted(p)).length,
          converted: monthly.filter(isConverted).length,
        };
      });
    }
    const { from, to } = effectiveRange;
    const diffDays = Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 31) {
      const days = eachDayOfInterval({ start: from, end: to });
      return days.map(day => {
        const daily = prospects.filter(p => isSameDay(new Date(p.created_at), day));
        return {
          label: format(day, 'dd MMM'),
          total: daily.length,
          qualified: daily.filter(p => QUALIFIED_STATUSES.includes(p.status as ProspectStatus) || isConverted(p)).length,
          converted: daily.filter(isConverted).length,
        };
      });
    }
    const months = eachMonthOfInterval({ start: from, end: to });
    return months.map(month => {
      const monthly = prospects.filter(p => isSameMonth(new Date(p.created_at), month));
      return {
        label: format(month, 'MMM yyyy'),
        total: monthly.length,
        qualified: monthly.filter(p => QUALIFIED_STATUSES.includes(p.status as ProspectStatus) || isConverted(p)).length,
        converted: monthly.filter(isConverted).length,
      };
    });
  }, [prospects, allProspects, effectiveRange]);

  // Status distribution pie
  const statusPie = useMemo(() => {
    return LEAD_BUCKETS
      .filter(b => counts[b.key] > 0)
      .map(b => ({ name: `${b.icon} ${b.label}`, value: counts[b.key], color: b.key }));
  }, [counts]);

  const PIE_COLORS: Record<LeadBucket, string> = {
    new: 'hsl(220, 9%, 60%)',
    contacted: 'hsl(217, 91%, 60%)',
    interested: 'hsl(38, 92%, 55%)',
    qualified: 'hsl(142, 71%, 45%)',
    not_qualified: 'hsl(0, 84%, 60%)',
    converted: 'hsl(142, 80%, 30%)',
  };

  // 14-day sparkline series per bucket (for KPI card tails)
  const sparkSeries = useMemo(() => {
    const now = new Date();
    const start = new Date(now); start.setDate(now.getDate() - 13);
    const days = eachDayOfInterval({ start, end: now });
    const series: Record<string, { d: number }[]> = { total: [], new: [], contacted: [], qualified: [], not_qualified: [], converted: [] };
    days.forEach(day => {
      const daily = allProspects.filter(p => isSameDay(new Date(p.created_at), day));
      series.total.push({ d: daily.length });
      const c: Record<LeadBucket, number> = { new: 0, contacted: 0, interested: 0, qualified: 0, not_qualified: 0, converted: 0 };
      daily.forEach(p => {
        const status = p.status as ProspectStatus;
        if (QUALIFIED_STATUSES.includes(status) || isConverted(p)) c.qualified++;
        const b = STATUS_TO_BUCKET[status];
        if (b && b !== 'qualified') c[b]++;
      });
      series.new.push({ d: c.new });
      series.contacted.push({ d: c.contacted });
      series.qualified.push({ d: c.qualified });
      series.not_qualified.push({ d: c.not_qualified });
      series.converted.push({ d: c.converted });
    });
    return series;
  }, [allProspects]);

  // Spotlight insights
  const spotlight = useMemo(() => {
    const hot = counts.interested + counts.qualified;
    const stalled = prospects.filter(p => {
      const days = (Date.now() - new Date(p.updated_at || p.created_at).getTime()) / 86400000;
      return days > 14 && !isConverted(p);
    }).length;
    const avgScore = prospects.length > 0
      ? Math.round(prospects.reduce((sum, p) => sum + (p.ai_score || 0), 0) / prospects.length)
      : 0;
    // Top performer by converted count
    const perfMap = new Map<string, number>();
    prospects.filter(isConverted).forEach(p => {
      if (p.assigned_to) perfMap.set(p.assigned_to, (perfMap.get(p.assigned_to) || 0) + 1);
    });
    let topPerformer: { name: string; count: number } | null = null;
    perfMap.forEach((count, uid) => {
      if (!topPerformer || count > topPerformer.count) {
        topPerformer = { name: profileMap.get(uid) || 'Unknown', count };
      }
    });
    return { hot, stalled, avgScore, topPerformer };
  }, [prospects, counts, profileMap]);

  // KPI cards
  const kpiCards: { bucket: LeadBucket; label: string; value: number; prev: number; icon: string; sparkKey: string; isTotal?: boolean }[] = [
    { bucket: 'new', label: 'Total Prospects', value: total, prev: prevTotal, icon: '👥', sparkKey: 'total', isTotal: true },
    { bucket: 'new', label: 'New', value: counts.new, prev: prevCounts.new, icon: '🆕', sparkKey: 'new' },
    { bucket: 'contacted', label: 'Contacted', value: counts.contacted, prev: prevCounts.contacted, icon: '📞', sparkKey: 'contacted' },
    { bucket: 'qualified', label: 'Qualified', value: counts.qualified, prev: prevCounts.qualified, icon: '✅', sparkKey: 'qualified' },
    { bucket: 'not_qualified', label: 'Not Qualified', value: counts.not_qualified, prev: prevCounts.not_qualified, icon: '❌', sparkKey: 'not_qualified' },
    { bucket: 'converted', label: 'Converted', value: counts.converted, prev: prevCounts.converted, icon: '🔄', sparkKey: 'converted' },
  ];

  // Available users for admin filter
  const availableUsers = useMemo(() => {
    const ids = [...new Set(allProspects.map(p => p.assigned_to).filter(Boolean))] as string[];
    return ids.map(id => ({ id, name: profileMap.get(id) || 'Unknown' })).sort((a, b) => a.name.localeCompare(b.name));
  }, [allProspects, profileMap]);

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 rounded-xl" />
        <Skeleton className="h-12 rounded-xl" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[104px] rounded-xl" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skeleton className="h-80 rounded-xl lg:col-span-2" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  const overallConversion = total > 0 ? Math.round((counts.converted / total) * 100) : 0;
  const qualifiedRate = total > 0 ? Math.round((counts.qualified / total) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* ── Hero header with primary spotlight ─────────── */}
      <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-primary/[0.06] via-card to-card p-5 shadow-[0_1px_0_0_hsl(var(--border)/0.6)]">
        <div className="absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(circle_at_top_right,hsl(var(--primary)/0.10),transparent_60%)] pointer-events-none" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                <Sparkles className="h-3 w-3" /> Prospect Hub
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live · auto-refresh 30s
              </span>
            </div>
            <h1 className="font-display text-[24px] font-semibold tracking-tight text-foreground leading-tight">
              Prospect Intelligence
            </h1>
            <p className="text-[13px] text-muted-foreground mt-1 max-w-xl">
              Pipeline health, conversion velocity and stage drop-off across your prospect base.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 min-w-0">
            {[
              { label: 'Overall Conversion', value: `${overallConversion}%`, sub: `${counts.converted.toLocaleString()} converted`, accent: 'text-emerald-600' },
              { label: 'Qualified Rate', value: `${qualifiedRate}%`, sub: `${counts.qualified.toLocaleString()} qualified`, accent: 'text-primary' },
              { label: 'Hot Prospects', value: spotlight.hot.toLocaleString(), sub: 'interested + qualified', accent: 'text-amber-600' },
              { label: 'Avg AI Score', value: spotlight.avgScore.toString(), sub: spotlight.stalled > 0 ? `${spotlight.stalled} stalled >14d` : 'all moving', accent: 'text-foreground' },
            ].map(tile => (
              <div key={tile.label} className="rounded-xl border border-border/60 bg-card/80 backdrop-blur px-3 py-2.5 min-w-[120px]">
                <p className="text-[9.5px] font-semibold uppercase tracking-wider text-muted-foreground leading-none">{tile.label}</p>
                <p className={cn('font-display text-[20px] font-semibold tabular-nums tracking-tight mt-1.5 leading-none', tile.accent)}>{tile.value}</p>
                <p className="text-[10px] text-muted-foreground mt-1.5 truncate">{tile.sub}</p>
              </div>
            ))}
          </div>
        </div>

        {spotlight.topPerformer && (
          <div className="relative mt-4 pt-3 border-t border-border/50 flex items-center justify-between gap-2 text-[11.5px]">
            <span className="text-muted-foreground inline-flex items-center gap-1.5">
              <Target className="h-3 w-3 text-primary" />
              Top performer this period
            </span>
            <span className="font-medium text-foreground">
              {spotlight.topPerformer.name} · <span className="text-emerald-600 font-semibold">{spotlight.topPerformer.count} converted</span>
            </span>
          </div>
        )}
      </div>


      {/* ── Filter bar ─────────────────────────────────────── */}
      <div className="rounded-xl border border-border/60 bg-card px-3 py-2 flex flex-wrap items-center gap-2 shadow-[0_1px_0_0_hsl(var(--border)/0.5)]">
        <div className="flex items-center gap-1.5 pr-2 mr-1 border-r border-border/60 text-muted-foreground">
          <Filter className="h-3.5 w-3.5" />
          <span className="text-[11px] font-medium uppercase tracking-wide hidden sm:inline">Filters</span>
        </div>

        <Select value={dateFilter} onValueChange={(v) => {
          setDateFilter(v as DateFilter);
          if (v === 'custom') setCalOpen(true);
        }}>
          <SelectTrigger className="w-[150px] h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {(Object.keys(DATE_FILTER_LABELS) as DateFilter[]).map(k => (
              <SelectItem key={k} value={k}>{DATE_FILTER_LABELS[k]}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {dateFilter === 'custom' && (
          <Popover open={calOpen} onOpenChange={setCalOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5" />
                {customFrom && customTo
                  ? `${format(customFrom, 'dd MMM')} – ${format(customTo, 'dd MMM yyyy')}`
                  : 'Pick dates'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <div className="p-4 space-y-3">
                <div className="flex gap-3">
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground mb-1">Start</p>
                    <Calendar mode="single" selected={customFrom} onSelect={(d) => d && setCustomFrom(d)} className="p-2 pointer-events-auto rounded-md border border-border/40" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground mb-1">End</p>
                    <Calendar mode="single" selected={customTo} onSelect={(d) => d && setCustomTo(d)} disabled={(d) => customFrom ? d < customFrom : false} className="p-2 pointer-events-auto rounded-md border border-border/40" />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1 border-t border-border/40">
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setCalOpen(false)}>Cancel</Button>
                  <Button size="sm" className="h-7 text-xs" onClick={() => setCalOpen(false)} disabled={!customFrom || !customTo}>Apply</Button>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        )}

        {isManager && (
          <Select value={scopeFilter} onValueChange={v => setScopeFilter(v as 'my' | 'all')}>
            <SelectTrigger className="w-[150px] h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="my">My Prospects</SelectItem>
              <SelectItem value="all">All Prospects</SelectItem>
            </SelectContent>
          </Select>
        )}

        {isManager && scopeFilter === 'all' && availableUsers.length > 0 && (
          <Select value={userFilter} onValueChange={setUserFilter}>
            <SelectTrigger className="w-[170px] h-8 text-xs"><SelectValue placeholder="All users" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Users</SelectItem>
              {availableUsers.map(u => (
                <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {effectiveRange && (
          <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-foreground/80 bg-muted/60 border border-border/60 px-2.5 py-1 rounded-md font-medium tabular-nums">
            <CalendarIcon className="h-3 w-3 text-muted-foreground" />
            {format(effectiveRange.from, 'dd MMM')} – {format(effectiveRange.to, 'dd MMM yyyy')}
          </span>
        )}
      </div>

      {/* ── KPI cards ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpiCards.map((kpi) => {
          const meta = LEAD_BUCKETS.find(b => b.key === kpi.bucket);
          const rawDelta = kpi.prev > 0
            ? Math.round(((kpi.value - kpi.prev) / kpi.prev) * 100)
            : (kpi.value > 0 ? null : null);
          const delta = rawDelta != null
            ? (rawDelta > 999 ? 999 : rawDelta < -999 ? -999 : rawDelta)
            : null;
          const dotColor = PIE_COLORS[kpi.bucket];

          return (
            <button
              key={kpi.label}
              onClick={() => !kpi.isTotal && setDrillBucket(kpi.bucket)}
              disabled={kpi.isTotal}
              className={cn(
                'group relative text-left rounded-xl border bg-card p-4 min-w-0 overflow-hidden',
                'transition-all duration-200',
                kpi.isTotal
                  ? 'border-primary/30 bg-gradient-to-br from-primary/[0.04] to-transparent'
                  : 'border-border/60 cursor-pointer hover:border-foreground/20 hover:shadow-[0_2px_8px_-2px_hsl(var(--foreground)/0.08)] hover:-translate-y-0.5',
              )}
            >
              {/* Accent rail */}
              <span
                className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full"
                style={{ backgroundColor: kpi.isTotal ? 'hsl(var(--primary))' : dotColor, opacity: kpi.isTotal ? 1 : 0.7 }}
              />

              <div className="flex items-start justify-between gap-2 mb-3 pl-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  {kpi.isTotal && <Users className="h-3.5 w-3.5 text-primary shrink-0" />}
                  <p className="text-[10.5px] uppercase tracking-[0.06em] text-muted-foreground font-semibold truncate">
                    {kpi.label}
                  </p>
                </div>
                {delta != null && (
                  <span
                    className={cn(
                      'inline-flex items-center gap-0.5 text-[10px] font-semibold tabular-nums px-1.5 py-0.5 rounded',
                      delta > 0 ? 'text-emerald-700 bg-emerald-500/10' :
                      delta < 0 ? 'text-red-700 bg-red-500/10' :
                      'text-muted-foreground bg-muted'
                    )}
                  >
                    {delta > 0 ? <TrendingUp className="h-2.5 w-2.5" /> : delta < 0 ? <TrendingDown className="h-2.5 w-2.5" /> : null}
                    {delta > 0 ? '+' : ''}{delta}%
                  </span>
                )}
              </div>

              <p className="font-display text-[28px] font-semibold leading-none tabular-nums tracking-tight text-foreground pl-1">
                {kpi.value.toLocaleString()}
              </p>

              <p className="text-[10.5px] text-muted-foreground mt-2 pl-1 truncate">
                {kpi.isTotal
                  ? `${overallConversion}% converted · ${qualifiedRate}% qualified`
                  : (delta != null ? `vs prev. period` : 'No prior data')}
              </p>

              {/* Sparkline tail — last 14 days */}
              <div className="mt-2.5 -mx-2 -mb-2 h-[34px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sparkSeries[kpi.sparkKey] || []} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id={`spark-${kpi.sparkKey}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={kpi.isTotal ? 'hsl(var(--primary))' : dotColor} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={kpi.isTotal ? 'hsl(var(--primary))' : dotColor} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey="d"
                      stroke={kpi.isTotal ? 'hsl(var(--primary))' : dotColor}
                      strokeWidth={1.5}
                      fill={`url(#spark-${kpi.sparkKey})`}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </button>
          );
        })}
      </div>

      {/* ── Funnel + Status pie row ────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Conversion Funnel */}
        <Card className="border-border/60 lg:col-span-2 shadow-none">
          <CardHeader className="py-3.5 px-5 border-b border-border/50">
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="text-[13px] font-semibold flex items-center gap-2 text-foreground">
                <Target className="h-3.5 w-3.5 text-primary" />
                Conversion Funnel
              </CardTitle>
              <div className="flex items-center gap-2">
                <span className="text-[10.5px] uppercase tracking-wide text-muted-foreground">Overall</span>
                <span className="font-display text-base font-semibold text-primary tabular-nums">{overallConversion}%</span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-5 py-4">
            <div className="space-y-1.5">
              {funnelStages.map((stage, idx) => {
                const maxCount = funnelStages[0].count || 1;
                const widthPct = Math.max((stage.count / maxCount) * 100, 6);
                const dropOff = stage.conversionPct != null ? 100 - stage.conversionPct : null;
                const isHighDrop = dropOff != null && dropOff >= 50 && stage.count > 0;
                const sharePct = total > 0 ? Math.round((stage.count / total) * 100) : 0;

                return (
                  <div key={stage.key}>
                    {idx > 0 && (
                      <div className="flex items-center gap-1.5 ml-[108px] py-1">
                        <ArrowDown className="h-2.5 w-2.5 text-muted-foreground/70" />
                        <span className={cn(
                          'text-[10.5px] font-medium tabular-nums',
                          isHighDrop ? 'text-red-600' : 'text-muted-foreground'
                        )}>
                          {stage.conversionPct ?? 0}% pass-through
                          {isHighDrop && ' · high drop-off'}
                        </span>
                      </div>
                    )}
                    <button
                      onClick={() => setDrillBucket(stage.bucket)}
                      className="w-full text-left group rounded-md hover:bg-muted/40 transition-colors px-1.5 py-1.5 -mx-1.5"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-[100px] shrink-0">
                          <div className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: stage.color }} />
                            <p className="text-[12px] font-medium text-foreground truncate">{stage.label}</p>
                          </div>
                        </div>
                        <div className="flex-1 h-7 rounded-md bg-muted/30 overflow-hidden relative">
                          <div
                            className="h-full rounded-md transition-all duration-500 flex items-center justify-end pr-2.5 group-hover:brightness-110"
                            style={{ width: `${widthPct}%`, backgroundColor: stage.color }}
                          >
                            {widthPct > 18 && (
                              <span className="text-[11px] font-semibold text-white tabular-nums drop-shadow-sm">
                                {stage.count.toLocaleString()}
                              </span>
                            )}
                          </div>
                          {widthPct <= 18 && (
                            <span className="absolute left-[calc(var(--w,0)+8px)] top-1/2 -translate-y-1/2 text-[11px] font-semibold text-foreground tabular-nums"
                              style={{ ['--w' as never]: `${widthPct}%` }}>
                              {stage.count.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <div className="w-[44px] text-right shrink-0">
                          <span className="text-[11px] font-semibold text-foreground/70 tabular-nums">
                            {sharePct}%
                          </span>
                        </div>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Status pie */}
        <Card className="border-border/60 shadow-none">
          <CardHeader className="py-3.5 px-5 border-b border-border/50">
            <CardTitle className="text-[13px] font-semibold flex items-center gap-2 text-foreground">
              <PieIcon className="h-3.5 w-3.5 text-primary" />
              Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3 py-3">
            {statusPie.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-16">No data</p>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={statusPie}
                      cx="50%" cy="50%"
                      outerRadius={78} innerRadius={50}
                      paddingAngle={2} dataKey="value"
                      labelLine={false}
                    >
                      {statusPie.map((entry, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[entry.color as LeadBucket]} stroke="hsl(var(--card))" strokeWidth={2} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px', fontSize: '11px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-2 pt-1">
                  {statusPie.map((entry) => {
                    const pct = total > 0 ? Math.round((entry.value / total) * 100) : 0;
                    return (
                      <div key={entry.name} className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="flex items-center gap-1.5 min-w-0">
                          <span className="h-2 w-2 rounded-sm shrink-0" style={{ backgroundColor: PIE_COLORS[entry.color as LeadBucket] }} />
                          <span className="truncate text-muted-foreground">{entry.name.replace(/^[^\s]+\s/, '')}</span>
                        </span>
                        <span className="tabular-nums font-medium text-foreground/80">{pct}%</span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Trend ────────────────────────────────────────── */}
      <Card className="border-border/60 shadow-none">
        <CardHeader className="py-3.5 px-5 border-b border-border/50">
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-[13px] font-semibold flex items-center gap-2 text-foreground">
              <Activity className="h-3.5 w-3.5 text-primary" />
              Prospect Trend
            </CardTitle>
            <div className="flex items-center gap-3 text-[10.5px]">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground"><span className="h-2 w-2 rounded-full bg-[hsl(217,91%,60%)]" />Total</span>
              <span className="inline-flex items-center gap-1.5 text-muted-foreground"><span className="h-2 w-2 rounded-full bg-[hsl(142,71%,45%)]" />Qualified</span>
              <span className="inline-flex items-center gap-1.5 text-muted-foreground"><span className="h-2 w-2 rounded-full bg-[hsl(142,80%,30%)]" />Converted</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-3 py-4">
          {trendData.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">No data</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={trendData} margin={{ top: 8, right: 20, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="trend-total" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(217, 91%, 60%)" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="hsl(217, 91%, 60%)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="trend-qualified" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(142, 71%, 45%)" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="hsl(142, 71%, 45%)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="trend-converted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(142, 80%, 30%)" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="hsl(142, 80%, 30%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" interval="preserveStartEnd" axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} axisLine={false} tickLine={false} />
                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px', fontSize: '11px',
                  }}
                />
                <Area type="monotone" dataKey="total" stroke="hsl(217, 91%, 60%)" strokeWidth={2} fill="url(#trend-total)" name="Total" activeDot={{ r: 4 }} />
                <Area type="monotone" dataKey="qualified" stroke="hsl(142, 71%, 45%)" strokeWidth={2} fill="url(#trend-qualified)" name="Qualified" activeDot={{ r: 4 }} />
                <Area type="monotone" dataKey="converted" stroke="hsl(142, 80%, 30%)" strokeWidth={2} fill="url(#trend-converted)" name="Converted" activeDot={{ r: 4 }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* ── Drill-down sheet ───────────────────────────── */}
      <ProspectDrillDownSheet
        open={drillBucket !== null}
        onOpenChange={(open) => !open && setDrillBucket(null)}
        bucket={drillBucket}
        prospects={drillProspects}
        profileMap={profileMap}
      />
    </div>
  );
};

export default ProspectHubDashboard;
