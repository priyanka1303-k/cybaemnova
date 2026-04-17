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
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import {
  Users, CheckCircle, RefreshCw, XCircle, ArrowRightLeft,
  Flame, PhoneCall, TrendingUp, BarChart3, User, CalendarIcon,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line,
} from 'recharts';
import { type ProspectStatus } from '@/hooks/useProspects';
import { PROSPECT_PRESET_TAGS, STATUS_TO_PIPELINE, PIPELINE_STAGES, type PipelineStage } from '@/components/prospects/ProspectTagSystem';
import {
  startOfDay, endOfDay, startOfMonth, endOfMonth, subMonths,
  startOfWeek, startOfQuarter, endOfQuarter, subQuarters,
  startOfYear, format, eachMonthOfInterval, eachDayOfInterval,
  isSameMonth, isSameDay,
} from 'date-fns';

const CHART_COLORS = [
  'hsl(var(--primary))',
  'hsl(142, 71%, 45%)',
  'hsl(25, 95%, 53%)',
  'hsl(0, 84%, 60%)',
  'hsl(217, 91%, 60%)',
  'hsl(270, 70%, 60%)',
  'hsl(180, 70%, 45%)',
  'hsl(340, 80%, 55%)',
];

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

/** Count prospects by pipeline stage */
function countByStage(prospects: any[], stage: PipelineStage): number {
  return prospects.filter(p => STATUS_TO_PIPELINE[p.status as ProspectStatus] === stage).length;
}

function isConvertedProspect(prospect: { status?: string | null; is_converted?: boolean | null }) {
  return prospect.status === 'converted_to_lead' || !!prospect.is_converted;
}

function getDateRange(filter: DateFilter, customFrom?: Date, customTo?: Date): { from: Date; to: Date } | null {
  const now = new Date();
  switch (filter) {
    case 'today': return { from: startOfDay(now), to: endOfDay(now) };
    case 'this_week': return { from: startOfWeek(now, { weekStartsOn: 1 }), to: endOfDay(now) };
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

const ProspectHubDashboard: React.FC<ProspectHubDashboardProps> = ({ onFilterClick }) => {
  const { user, role } = useAuth();
  const { tenantId } = useTenantFilter();
  const navigate = useNavigate();

  const isManager = MANAGER_ROLES.includes(role || '');

  const [dateFilter, setDateFilter] = useState<DateFilter>('this_month');
  const [scopeFilter, setScopeFilter] = useState<'my' | 'all'>(isManager ? 'all' : 'my');
  const [customFrom, setCustomFrom] = useState<Date | undefined>();
  const [customTo, setCustomTo] = useState<Date | undefined>();
  const [calOpen, setCalOpen] = useState(false);

  const effectiveRange = useMemo(() => getDateRange(dateFilter, customFrom, customTo), [dateFilter, customFrom, customTo]);

  // Main dashboard query — fetches ALL prospects (no date filter) to ensure quarterly/trend charts work correctly
  const { data, isLoading } = useQuery({
    queryKey: ['prospect-hub-dashboard', tenantId, user?.id, scopeFilter],
    enabled: !!tenantId && !!user,
    queryFn: async () => {
      let junctionProspectIds: string[] = [];
      if (scopeFilter === 'my' && user?.id && role !== 'lead_partner') {
        const { data: assignments, error: assignmentsError } = await supabase
          .from('prospect_assignments')
          .select('prospect_id')
          .eq('user_id', user.id);

        if (assignmentsError) throw assignmentsError;
        junctionProspectIds = (assignments || []).map((assignment) => assignment.prospect_id);
      }

      let q = supabase
        .from('prospects')
        .select('id, status, ai_score, is_converted, tags, business_name, contact_person, mobile, service_category, assigned_to, created_by_user_id, updated_at, created_at')
        .eq('tenant_id', tenantId!)
        .is('deleted_at', null);

      if (scopeFilter === 'my' && user?.id) {
        if (role === 'lead_partner') {
          q = q.eq('created_by_user_id', user.id);
        } else if (junctionProspectIds.length > 0) {
          q = q.or(`assigned_to.eq.${user.id},created_by_user_id.eq.${user.id},id.in.(${junctionProspectIds.join(',')})`);
        } else {
          q = q.or(`assigned_to.eq.${user.id},created_by_user_id.eq.${user.id}`);
        }
      }

      const { data: prospects, error } = await q.order('updated_at', { ascending: false });
      if (error) throw error;

      const prospectIds = (prospects || []).map((prospect) => prospect.id);
      const primaryAssigneeIds = [...new Set((prospects || []).map((prospect) => prospect.assigned_to).filter(Boolean))] as string[];
      const { data: assignmentRows, error: assignmentRowsError } = prospectIds.length > 0
        ? await supabase.from('prospect_assignments').select('prospect_id, user_id').in('prospect_id', prospectIds)
        : { data: [] as { prospect_id: string; user_id: string }[], error: null };

      if (assignmentRowsError) throw assignmentRowsError;

      const assignmentUserIds = [...new Set((assignmentRows || []).map((assignment) => assignment.user_id))];
      const userIds = [...new Set([...primaryAssigneeIds, ...assignmentUserIds])] as string[];
      let profileMap = new Map<string, string>();
      if (userIds.length > 0) {
        const { data: profiles, error: profilesError } = await supabase.from('profiles').select('id, full_name').in('id', userIds);
        if (profilesError) throw profilesError;
        (profiles || []).forEach(p => profileMap.set(p.id, p.full_name || 'Unknown'));
      }

      const assignmentMap = new Map<string, string[]>();
      (assignmentRows || []).forEach((assignment) => {
        const existing = assignmentMap.get(assignment.prospect_id) || [];
        existing.push(assignment.user_id);
        assignmentMap.set(assignment.prospect_id, existing);
      });

      const userStats = new Map<string, { name: string; total: number; qualified: number; converted: number; followup: number }>();
      (prospects || []).forEach(p => {
        const assigneeIds = new Set<string>([
          ...(p.assigned_to ? [p.assigned_to] : []),
          ...(assignmentMap.get(p.id) || []),
        ]);

        assigneeIds.forEach((uid) => {
          const existing = userStats.get(uid) || { name: profileMap.get(uid) || 'Unknown', total: 0, qualified: 0, converted: 0, followup: 0 };
          existing.total++;
          if (STATUS_TO_PIPELINE[p.status as ProspectStatus] === 'qualified') existing.qualified++;
          if (isConvertedProspect(p)) existing.converted++;
          if (STATUS_TO_PIPELINE[p.status as ProspectStatus] === 'follow_up') existing.followup++;
          userStats.set(uid, existing);
        });
      });

      return { prospects: prospects || [], profileMap, userStats };
    },
    refetchInterval: 30000,
  });

  const allProspects = useMemo(() => data?.prospects || [], [data?.prospects]);
  const profileMap = data?.profileMap || new Map<string, string>();

  // Apply date filter client-side so quarterly chart can still use full data
  const prospects = useMemo(() => {
    if (!effectiveRange) return allProspects;
    return allProspects.filter(p => {
      const d = new Date(p.created_at);
      return d >= effectiveRange.from && d <= effectiveRange.to;
    });
  }, [allProspects, effectiveRange]);

  const total = prospects.length;
  const _newCount = countByStage(prospects, 'new');
  const qualified = countByStage(prospects, 'qualified');
  const followup = countByStage(prospects, 'follow_up');
  const invalid = countByStage(prospects, 'invalid');
  const notInterested = countByStage(prospects, 'not_interested');
  const converted = prospects.filter(isConvertedProspect).length;
  const contacted = countByStage(prospects, 'contacted');

  // Pipeline stage distribution for pie chart
  const statusDistribution = useMemo(() => {
    const map: Record<string, number> = {};
    prospects.forEach(p => {
      const stage = STATUS_TO_PIPELINE[p.status as ProspectStatus] || 'new';
      const meta = PIPELINE_STAGES.find(s => s.key === stage);
      const label = meta ? `${meta.emoji} ${meta.label}` : stage;
      map[label] = (map[label] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [prospects]);

  // Trend data for line/bar chart
  const trendData = useMemo(() => {
    if (!effectiveRange || prospects.length === 0) return [];

    const { from, to } = effectiveRange;
    const diffDays = Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));

    // Use daily for <= 31 days, monthly otherwise
    if (diffDays <= 31) {
      const days = eachDayOfInterval({ start: from, end: to });
      return days.map(day => {
        const dayProspects = prospects.filter(p => isSameDay(new Date(p.created_at), day));
        return {
          label: format(day, 'dd MMM'),
          total: dayProspects.length,
          qualified: dayProspects.filter(p => STATUS_TO_PIPELINE[p.status as ProspectStatus] === 'qualified').length,
          converted: dayProspects.filter(isConvertedProspect).length,
        };
      });
    } else {
      const months = eachMonthOfInterval({ start: from, end: to });
      return months.map(month => {
        const monthProspects = prospects.filter(p => isSameMonth(new Date(p.created_at), month));
        return {
          label: format(month, 'MMM yyyy'),
          total: monthProspects.length,
          qualified: monthProspects.filter(p => STATUS_TO_PIPELINE[p.status as ProspectStatus] === 'qualified').length,
          converted: monthProspects.filter(isConvertedProspect).length,
        };
      });
    }
  }, [prospects, effectiveRange]);

  // Quarterly comparison uses ALL data (not date-filtered) for accurate cross-quarter comparison
  const quarterlyData = useMemo(() => {
    if (allProspects.length === 0) return [];
    const now = new Date();
    const quarters = [];
    for (let i = 3; i >= 0; i--) {
      const qDate = subQuarters(now, i);
      const qStart = startOfQuarter(qDate);
      const qEnd = endOfQuarter(qDate);
      const qNum = Math.ceil((qStart.getMonth() + 1) / 3);
      const qProspects = allProspects.filter(p => {
        const d = new Date(p.created_at);
        return d >= qStart && d <= qEnd;
      });
      quarters.push({
        label: `Q${qNum} ${format(qStart, 'yy')}`,
        total: qProspects.length,
        qualified: qProspects.filter(p => STATUS_TO_PIPELINE[p.status as ProspectStatus] === 'qualified').length,
        converted: qProspects.filter(isConvertedProspect).length,
      });
    }
    return quarters;
  }, [allProspects]);

  const qualifiedProspects = useMemo(() =>
    prospects.filter(p => STATUS_TO_PIPELINE[p.status as ProspectStatus] === 'qualified').slice(0, 10),
    [prospects]
  );

  const tagDistribution = useMemo(() => {
    const map: Record<string, number> = {};
    prospects.forEach(p => {
      const tags = (p.tags as string[]) || [];
      tags.forEach(t => { map[t] = (map[t] || 0) + 1; });
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [prospects]);

  const summaryCards = [
    { label: 'Total Prospects', value: total, icon: Users, variant: 'primary' as const, tab: 'all' },
    { label: '✅ Qualified', value: qualified, icon: CheckCircle, variant: 'success' as const, tab: 'interested' },
    { label: '📞 Contacted', value: contacted, icon: PhoneCall, variant: 'default' as const, tab: 'call_attempted' },
    { label: '🔁 Follow-up', value: followup, icon: RefreshCw, variant: 'warning' as const, tab: 'follow_up' },
    { label: '❌ Invalid / Rejected', value: invalid + notInterested, icon: XCircle, variant: 'destructive' as const, tab: 'not_interested' },
    { label: '🔄 Converted', value: converted, icon: ArrowRightLeft, variant: 'success' as const, tab: 'converted_to_lead' },
  ];

  const variantStyles: Record<string, string> = {
    default: 'bg-card border-border/60',
    primary: 'bg-primary/5 border-primary/20',
    success: 'bg-success/5 border-success/20',
    warning: 'bg-warning/5 border-warning/20',
    destructive: 'bg-destructive/5 border-destructive/20',
  };
  const iconVarStyles: Record<string, string> = {
    default: 'bg-muted text-muted-foreground',
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
    destructive: 'bg-destructive/10 text-destructive',
  };

  const handleDateFilterChange = (v: string) => {
    const val = v as DateFilter;
    setDateFilter(val);
    if (val === 'custom') {
      setCalOpen(true);
    }
  };

  const applyCustomRange = () => {
    if (customFrom && customTo) {
      setDateFilter('custom');
      setCalOpen(false);
    }
  };

  // Show quarterly chart only for quarter/year/all views
  const showQuarterlyChart = ['this_quarter', 'last_quarter', 'this_year', 'all'].includes(dateFilter);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={dateFilter} onValueChange={handleDateFilterChange}>
          <SelectTrigger className="w-[160px] h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="this_week">This Week</SelectItem>
            <SelectItem value="this_month">This Month</SelectItem>
            <SelectItem value="last_month">Last Month</SelectItem>
            <SelectItem value="this_quarter">This Quarter</SelectItem>
            <SelectItem value="last_quarter">Last Quarter</SelectItem>
            <SelectItem value="this_year">This Year</SelectItem>
            <SelectItem value="all">All Time</SelectItem>
            <SelectItem value="custom">Custom Range</SelectItem>
          </SelectContent>
        </Select>

        {/* Custom date picker */}
        {dateFilter === 'custom' && (
          <Popover open={calOpen} onOpenChange={setCalOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5">
                <CalendarIcon className="h-3 w-3" />
                {customFrom && customTo
                  ? `${format(customFrom, 'dd MMM')} – ${format(customTo, 'dd MMM yyyy')}`
                  : 'Pick dates'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 border-border/60" align="start" sideOffset={8}>
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Select date range</p>
                  {customFrom && customTo && (
                    <p className="text-[10px] text-muted-foreground">
                      {format(customFrom, 'dd MMM yyyy')} – {format(customTo, 'dd MMM yyyy')}
                    </p>
                  )}
                </div>
                <div className="flex gap-3">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-muted-foreground">Start date</p>
                    <Calendar
                      mode="single"
                      selected={customFrom}
                      onSelect={(d) => d && setCustomFrom(d)}
                      className={cn("p-2 pointer-events-auto rounded-md border border-border/40")}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-muted-foreground">End date</p>
                    <Calendar
                      mode="single"
                      selected={customTo}
                      onSelect={(d) => d && setCustomTo(d)}
                      disabled={(d) => customFrom ? d < customFrom : false}
                      className={cn("p-2 pointer-events-auto rounded-md border border-border/40")}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1 border-t border-border/40">
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setCalOpen(false)}>Cancel</Button>
                  <Button size="sm" className="h-7 text-xs" onClick={applyCustomRange} disabled={!customFrom || !customTo}>Apply</Button>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        )}

        {isManager && (
          <Select value={scopeFilter} onValueChange={v => setScopeFilter(v as 'my' | 'all')}>
            <SelectTrigger className="w-[150px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="my">My Prospects</SelectItem>
              <SelectItem value="all">All Prospects</SelectItem>
            </SelectContent>
          </Select>
        )}

        {/* Active range label */}
        {effectiveRange && dateFilter !== 'custom' && (
          <span className="text-[10px] text-muted-foreground bg-muted/50 px-2 py-1 rounded">
            {format(effectiveRange.from, 'dd MMM')} – {format(effectiveRange.to, 'dd MMM yyyy')}
          </span>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {summaryCards.map(card => (
          <Card
            key={card.label}
            className={cn(
              'cursor-pointer transition-all hover:scale-[1.02] hover:shadow-md border',
              variantStyles[card.variant],
              card.label === 'Qualified Leads' && 'ring-2 ring-success/30'
            )}
            onClick={() => onFilterClick?.(card.tab)}
          >
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <div className={cn('p-1.5 rounded-lg shrink-0', iconVarStyles[card.variant])}>
                  <card.icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] text-muted-foreground truncate">{card.label}</p>
                  <p className="text-xl font-bold">{card.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Trend Chart + Status Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Trend Chart */}
        <Card className="border-border/60">
          <CardHeader className="py-3 px-4 pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              {showQuarterlyChart ? 'Quarterly Comparison' : 'Prospect Trend'}
              <Badge variant="outline" className="ml-auto text-[10px]">
                {DATE_FILTER_LABELS[dateFilter]}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            {(showQuarterlyChart ? quarterlyData : trendData).length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No trend data</p>
            ) : showQuarterlyChart ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={quarterlyData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="total" fill="hsl(var(--primary))" name="Total" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="qualified" fill="hsl(142, 71%, 45%)" name="Qualified" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="converted" fill="hsl(270, 70%, 60%)" name="Converted" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={trendData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="total" stroke="hsl(var(--primary))" name="Total" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="qualified" stroke="hsl(142, 71%, 45%)" name="Qualified" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="converted" stroke="hsl(270, 70%, 60%)" name="Converted" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Status Distribution Pie */}
        <Card className="border-border/60">
          <CardHeader className="py-3 px-4 pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            {statusDistribution.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No data</p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    innerRadius={50}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    labelLine={false}
                  >
                    {statusDistribution.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Qualified Leads + Tag Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Qualified Leads Table */}
        <Card className="border-border/60">
          <CardHeader className="py-3 px-4 pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Flame className="h-4 w-4 text-orange-500" />
              🔥 Qualified Leads
              <Badge variant="secondary" className="ml-auto text-xs">{qualified}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            {qualifiedProspects.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No qualified leads in this period</p>
            ) : (
              <div className="space-y-2 max-h-[280px] overflow-y-auto">
                {qualifiedProspects.map(p => {
                  const tags = (p.tags as string[]) || [];
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 p-2 rounded-lg border border-border/40 bg-card hover:bg-muted/50 cursor-pointer transition-colors"
                      onClick={() => navigate(`/prospect/${p.id}`)}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{p.business_name || 'Unnamed'}</p>
                        <p className="text-[10px] text-muted-foreground truncate">
                          {p.contact_person} · {p.service_category || 'N/A'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {p.ai_score != null && (
                          <Badge variant="outline" className="text-[10px] h-5">{p.ai_score}</Badge>
                        )}
                        {tags.slice(0, 2).map(t => {
                          const tp = PROSPECT_PRESET_TAGS.find(pt => pt.label === t);
                          return tp ? (
                            <span key={t} className={cn('text-[9px] px-1.5 py-0.5 rounded-full border', tp.color, tp.textColor, tp.borderColor)}>
                              {tp.emoji} {tp.label}
                            </span>
                          ) : null;
                        })}
                        {p.assigned_to && (
                          <Tooltip>
                            <TooltipTrigger>
                              <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center">
                                <User className="w-3 h-3 text-muted-foreground" />
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              {profileMap.get(p.assigned_to) || 'Unknown'}
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    </div>
                  );
                })}
                {qualified > 10 && (
                  <Button variant="ghost" size="sm" className="w-full text-xs" onClick={() => onFilterClick?.('interested')}>
                    View all {qualified} qualified leads →
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tag Distribution */}
        <Card className="border-border/60">
          <CardHeader className="py-3 px-4 pb-2">
            <CardTitle className="text-sm font-semibold">Tag Distribution</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            {tagDistribution.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No tags assigned</p>
            ) : (
              <div className="space-y-2">
                {tagDistribution.map(([tag, count]) => {
                  const preset = PROSPECT_PRESET_TAGS.find(t => t.label === tag);
                  const maxCount = tagDistribution[0]?.[1] || 1;
                  const pct = Math.round((count / maxCount) * 100);
                  return (
                    <div key={tag} className="flex items-center gap-2">
                      <span className="text-xs w-28 truncate text-right text-muted-foreground">
                        {preset?.emoji} {tag}
                      </span>
                      <div className="flex-1 h-5 rounded bg-muted/30 relative overflow-hidden">
                        <div
                          className={cn('h-full rounded transition-all', preset?.color || 'bg-primary/20')}
                          style={{ width: `${Math.max(pct, 5)}%` }}
                        />
                        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold">
                          {count}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* User Performance */}
      <Card className="border-border/60">
        <CardHeader className="py-3 px-4 pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            {scopeFilter === 'my' ? 'My Performance' : 'Team Performance'}
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          {scopeFilter === 'my' ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'My Total', value: total, icon: Users },
                { label: 'My Qualified', value: qualified, icon: CheckCircle },
                { label: 'My Converted', value: converted, icon: ArrowRightLeft },
                { label: 'My Follow-ups', value: followup, icon: RefreshCw },
              ].map(s => (
                <div key={s.label} className="flex items-center gap-2 p-2 rounded-lg bg-muted/30">
                  <s.icon className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-[10px] text-muted-foreground">{s.label}</p>
                    <p className="text-lg font-bold">{s.value}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
              {data?.userStats && data.userStats.size > 0 ? (
                [...data.userStats.entries()]
                  .sort((a, b) => b[1].qualified - a[1].qualified)
                  .map(([uid, stats]) => (
                    <div key={uid} className="flex items-center gap-2 text-xs p-1.5 rounded hover:bg-muted/30">
                      <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <User className="w-3 h-3 text-primary" />
                      </div>
                      <span className="flex-1 truncate font-medium">{stats.name}</span>
                      <span className="text-muted-foreground">{stats.total}</span>
                      <Badge variant="outline" className="text-[10px] h-4 bg-success/10 text-success border-success/30">
                        {stats.qualified} qual
                      </Badge>
                      <Badge variant="outline" className="text-[10px] h-4 bg-primary/10 text-primary border-primary/30">
                        {stats.converted} conv
                      </Badge>
                    </div>
                  ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">No team data</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Conversion Rate Banner */}
      {total > 0 && (
        <Card className="border-border/60 bg-gradient-to-r from-primary/5 to-success/5">
          <CardContent className="py-3 px-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <TrendingUp className="w-5 h-5 text-primary" />
              <div>
                <p className="text-sm font-semibold">Pipeline Conversion</p>
                <p className="text-[10px] text-muted-foreground">
                  {total} prospects → {qualified} qualified → {converted} converted
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-primary">
                {total > 0 ? Math.round((converted / total) * 100) : 0}%
              </p>
              <p className="text-[10px] text-muted-foreground">Overall Rate</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ProspectHubDashboard;
