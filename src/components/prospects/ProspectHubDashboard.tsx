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
import { Users, TrendingUp, TrendingDown, CalendarIcon, ArrowDown, ArrowRight } from 'lucide-react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line, Legend,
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

  // KPI cards
  const kpiCards: { bucket: LeadBucket; label: string; value: number; prev: number; icon: string; isTotal?: boolean }[] = [
    { bucket: 'new', label: 'Total Prospects', value: total, prev: prevTotal, icon: '👥', isTotal: true },
    { bucket: 'new', label: 'New', value: counts.new, prev: prevCounts.new, icon: '🆕' },
    { bucket: 'contacted', label: 'Contacted', value: counts.contacted, prev: prevCounts.contacted, icon: '📞' },
    { bucket: 'qualified', label: 'Qualified', value: counts.qualified, prev: prevCounts.qualified, icon: '✅' },
    { bucket: 'not_qualified', label: 'Not Qualified', value: counts.not_qualified, prev: prevCounts.not_qualified, icon: '❌' },
    { bucket: 'converted', label: 'Converted', value: counts.converted, prev: prevCounts.converted, icon: '🔄' },
  ];

  // Available users for admin filter
  const availableUsers = useMemo(() => {
    const ids = [...new Set(allProspects.map(p => p.assigned_to).filter(Boolean))] as string[];
    return ids.map(id => ({ id, name: profileMap.get(id) || 'Unknown' })).sort((a, b) => a.name.localeCompare(b.name));
  }, [allProspects, profileMap]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skeleton className="h-72 rounded-xl lg:col-span-2" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Filter bar ─────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={dateFilter} onValueChange={(v) => {
          setDateFilter(v as DateFilter);
          if (v === 'custom') setCalOpen(true);
        }}>
          <SelectTrigger className="w-[160px] h-9 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            {(Object.keys(DATE_FILTER_LABELS) as DateFilter[]).map(k => (
              <SelectItem key={k} value={k}>{DATE_FILTER_LABELS[k]}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {dateFilter === 'custom' && (
          <Popover open={calOpen} onOpenChange={setCalOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="h-9 text-xs gap-1.5">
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
            <SelectTrigger className="w-[160px] h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="my">My Prospects</SelectItem>
              <SelectItem value="all">All Prospects</SelectItem>
            </SelectContent>
          </Select>
        )}

        {isManager && scopeFilter === 'all' && availableUsers.length > 0 && (
          <Select value={userFilter} onValueChange={setUserFilter}>
            <SelectTrigger className="w-[180px] h-9 text-sm"><SelectValue placeholder="All users" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Users</SelectItem>
              {availableUsers.map(u => (
                <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {effectiveRange && (
          <span className="text-xs text-muted-foreground bg-muted/50 px-2.5 py-1 rounded-md">
            {format(effectiveRange.from, 'dd MMM')} – {format(effectiveRange.to, 'dd MMM yyyy')}
          </span>
        )}
      </div>

      {/* ── KPI cards ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpiCards.map((kpi) => {
          const meta = LEAD_BUCKETS.find(b => b.key === kpi.bucket);
          const delta = kpi.prev > 0 ? Math.round(((kpi.value - kpi.prev) / kpi.prev) * 100) : null;
          const isFirst = kpi.label === 'Total Prospects';
          return (
            <button
              key={kpi.label}
              onClick={() => !isFirst && setDrillBucket(kpi.bucket)}
              disabled={isFirst}
              className={cn(
                'group text-left rounded-xl border p-4 transition-all',
                'bg-card hover:shadow-md',
                meta ? meta.border : 'border-border/60',
                !isFirst && 'cursor-pointer hover:scale-[1.02]',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className={cn('text-2xl', meta?.color)}>{kpi.icon}</div>
                {delta != null && (
                  <Badge
                    variant="outline"
                    className={cn(
                      'text-[10px] h-5 gap-0.5 font-medium',
                      delta > 0 ? 'text-emerald-700 border-emerald-300 bg-emerald-500/10' :
                      delta < 0 ? 'text-red-700 border-red-300 bg-red-500/10' :
                      'text-muted-foreground border-border'
                    )}
                  >
                    {delta > 0 ? <TrendingUp className="h-2.5 w-2.5" /> : delta < 0 ? <TrendingDown className="h-2.5 w-2.5" /> : null}
                    {delta > 0 ? '+' : ''}{delta}%
                  </Badge>
                )}
                {kpi.label === 'Total Prospects' && totalDelta != null && (
                  <Badge
                    variant="outline"
                    className={cn(
                      'text-[10px] h-5 gap-0.5 font-medium',
                      totalDelta > 0 ? 'text-emerald-700 border-emerald-300 bg-emerald-500/10' :
                      totalDelta < 0 ? 'text-red-700 border-red-300 bg-red-500/10' :
                      'text-muted-foreground border-border'
                    )}
                  >
                    {totalDelta > 0 ? <TrendingUp className="h-2.5 w-2.5" /> : totalDelta < 0 ? <TrendingDown className="h-2.5 w-2.5" /> : null}
                    {totalDelta > 0 ? '+' : ''}{totalDelta}%
                  </Badge>
                )}
              </div>
              <p className="text-2xl font-bold mt-3 leading-tight">{kpi.value.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{kpi.label}</p>
            </button>
          );
        })}
      </div>

      {/* ── Funnel ────────────────────────────────────────── */}
      <Card className="border-border/60">
        <CardHeader className="py-4 px-5">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <ArrowDown className="h-4 w-4 text-primary" />
            Conversion Funnel
            <Badge variant="outline" className="ml-auto text-xs">{DATE_FILTER_LABELS[dateFilter]}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          <div className="space-y-2.5">
            {funnelStages.map((stage, idx) => {
              const maxCount = funnelStages[0].count || 1;
              const widthPct = Math.max((stage.count / maxCount) * 100, 8);
              const dropOff = stage.conversionPct != null ? 100 - stage.conversionPct : null;
              const isHighDrop = dropOff != null && dropOff >= 50 && stage.count > 0;

              return (
                <div key={stage.key}>
                  {idx > 0 && (
                    <div className="flex items-center gap-2 ml-4 my-1">
                      <ArrowDown className="h-3 w-3 text-muted-foreground" />
                      <span className={cn(
                        'text-[11px] font-medium',
                        isHighDrop ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground'
                      )}>
                        {stage.conversionPct ?? 0}% conversion
                        {isHighDrop && ' · ⚠️ high drop-off'}
                      </span>
                    </div>
                  )}
                  <button
                    onClick={() => setDrillBucket(stage.bucket)}
                    className="w-full text-left group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-24 shrink-0">
                        <p className="text-xs font-semibold text-foreground">{stage.label}</p>
                      </div>
                      <div className="flex-1 h-9 rounded-md bg-muted/40 overflow-hidden relative">
                        <div
                          className="h-full rounded-md transition-all flex items-center justify-end pr-3 group-hover:opacity-90"
                          style={{ width: `${widthPct}%`, backgroundColor: stage.color }}
                        >
                          <span className="text-xs font-bold text-white drop-shadow">
                            {stage.count.toLocaleString()}
                          </span>
                        </div>
                      </div>
                      <div className="w-12 text-right shrink-0">
                        <span className="text-xs font-medium text-muted-foreground">
                          {total > 0 ? Math.round((stage.count / total) * 100) : 0}%
                        </span>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          {total > 0 && (
            <div className="mt-5 pt-4 border-t border-border/40 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <ArrowRight className="h-3 w-3" />
                Overall pipeline conversion (New → Converted)
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-primary">
                  {total > 0 ? Math.round((counts.converted / total) * 100) : 0}%
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Trend + Status pie ──────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="border-border/60 lg:col-span-2">
          <CardHeader className="py-4 px-5">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Prospect Trend
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3 pb-4">
            {trendData.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-12">No data</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={trendData} margin={{ top: 5, right: 16, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px', fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line type="monotone" dataKey="total" stroke="hsl(var(--primary))" name="Total" strokeWidth={2} dot={{ r: 2.5 }} />
                  <Line type="monotone" dataKey="qualified" stroke="hsl(142, 71%, 45%)" name="Qualified" strokeWidth={2} dot={{ r: 2.5 }} />
                  <Line type="monotone" dataKey="converted" stroke="hsl(142, 80%, 30%)" name="Converted" strokeWidth={2} dot={{ r: 2.5 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader className="py-4 px-5">
            <CardTitle className="text-base font-semibold">Status Distribution</CardTitle>
          </CardHeader>
          <CardContent className="px-3 pb-4">
            {statusPie.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-12">No data</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={statusPie}
                    cx="50%" cy="50%"
                    outerRadius={90} innerRadius={50}
                    paddingAngle={2} dataKey="value"
                    label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {statusPie.map((entry, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[entry.color as LeadBucket]} />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px', fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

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
