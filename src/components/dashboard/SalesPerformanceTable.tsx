import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Loader2, TrendingUp } from 'lucide-react';
import { differenceInHours, startOfMonth, endOfMonth, startOfDay, endOfDay } from 'date-fns';
import { isEligibleClosure, getEligibleRevenue, fetchMilestonesMap } from '@/lib/dealEligibility';
import { formatCurrency } from '@/lib/formatters';

interface SalesPerformance {
  userId: string;
  userName: string;
  totalLeads: number;
  dealsToday: number;
  revenueToday: number;
  monthlyDeals: number;
  monthlyRevenue: number;
  avgClosureTimeHours: number;
  conversionRate: number;
  targetValue: number | null;
  achievementPercent: number | null;
}

const getStatus = (pct: number | null): { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; cls: string } => {
  if (pct === null) return { label: 'No Target', variant: 'outline', cls: 'text-muted-foreground border-border' };
  if (pct >= 100) return { label: 'Achieved', variant: 'default', cls: 'bg-success/15 text-success border-success/30 hover:bg-success/20' };
  if (pct >= 50) return { label: 'In Progress', variant: 'secondary', cls: 'bg-warning/15 text-warning border-warning/30 hover:bg-warning/20' };
  return { label: 'Not Met', variant: 'destructive', cls: 'bg-destructive/15 text-destructive border-destructive/30 hover:bg-destructive/20' };
};

export const SalesPerformanceTable: React.FC = () => {
  const monthStart = startOfMonth(new Date()).toISOString();
  const monthEnd = endOfMonth(new Date()).toISOString();
  const todayStart = startOfDay(new Date()).toISOString();
  const todayEnd = endOfDay(new Date()).toISOString();

  const { data: profiles = [] } = useQuery({
    queryKey: ['profiles-sales'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('id, full_name, email');
      if (error) throw error;
      return data;
    },
  });

  const { data: userRoles = [] } = useQuery({
    queryKey: ['user-roles-sales'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('role', ['sales_executive', 'admin']);
      if (error) throw error;
      return data;
    },
  });

  const { data: leads = [], isLoading: leadsLoading } = useQuery({
    queryKey: ['leads-performance'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('leads')
        .select('id, assigned_to, created_at, call_status');
      if (error) throw error;
      return data;
    },
  });

  // Eligible closures only (NOT archived, NOT deleted) — month-to-date
  const { data: monthClosuresRaw = [], isLoading: closuresLoading } = useQuery({
    queryKey: ['closures-performance-month', monthStart, monthEnd],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('closures')
        .select('id, assigned_to, lead_id, amount, payment_status, is_archived, created_at')
        .eq('is_archived', false)
        .is('deleted_at', null)
        .gte('created_at', monthStart)
        .lte('created_at', monthEnd);
      if (error) throw error;
      return data || [];
    },
  });

  // Active targets covering today
  const { data: targets = [] } = useQuery({
    queryKey: ['user-targets-active'],
    queryFn: async () => {
      const today = new Date().toISOString().slice(0, 10);
      const { data, error } = await supabase
        .from('user_sales_targets')
        .select('user_id, target_amount, target_start_date, target_end_date, target_type, is_active')
        .eq('is_active', true)
        .eq('target_type', 'revenue')
        .lte('target_start_date', today)
        .gte('target_end_date', today);
      if (error) throw error;
      return data || [];
    },
  });

  // Resolve eligible revenue (handles partial milestones)
  const { data: milestones } = useQuery({
    queryKey: ['closure-milestones', monthClosuresRaw.map(c => c.id).join(',')],
    enabled: monthClosuresRaw.length > 0,
    queryFn: async () => {
      const partialIds = monthClosuresRaw.filter(c => c.payment_status === 'partial').map(c => c.id);
      if (!partialIds.length) return new Map();
      return fetchMilestonesMap(partialIds);
    },
  });

  const salesPerformance: SalesPerformance[] = useMemo(() => {
    const salesUserIds = Array.from(new Set(
      userRoles.filter(r => r.role === 'sales_executive' || r.role === 'admin').map(r => r.user_id)
    ));

    const targetMap = new Map<string, number>();
    targets.forEach(t => {
      // Sum if multiple active targets overlap (rare; spec says no overlap but be defensive)
      targetMap.set(t.user_id, (targetMap.get(t.user_id) || 0) + Number(t.target_amount || 0));
    });

    return salesUserIds.map(userId => {
      const profile = profiles.find(p => p.id === userId);
      const userLeads = leads.filter(l => l.assigned_to === userId);
      const userMonthClosures = monthClosuresRaw.filter(c => c.assigned_to === userId);
      const eligibleMonth = userMonthClosures.filter(isEligibleClosure);

      const eligibleToday = eligibleMonth.filter(c =>
        c.created_at >= todayStart && c.created_at <= todayEnd
      );

      const monthlyRevenue = eligibleMonth.reduce((s, c) => s + getEligibleRevenue(c, milestones), 0);
      const revenueToday = eligibleToday.reduce((s, c) => s + getEligibleRevenue(c, milestones), 0);

      // Avg closure time (hours) for eligible deals with linked leads
      let totalHours = 0;
      let counted = 0;
      eligibleMonth.forEach(closure => {
        if (closure.lead_id) {
          const lead = leads.find(l => l.id === closure.lead_id);
          if (lead) {
            totalHours += differenceInHours(new Date(closure.created_at), new Date(lead.created_at));
            counted++;
          }
        }
      });
      const avgClosureTimeHours = counted > 0 ? Math.round(totalHours / counted) : 0;

      const conversionRate = userLeads.length > 0
        ? Math.round((eligibleMonth.length / userLeads.length) * 100)
        : 0;

      const targetValue = targetMap.get(userId) ?? null;
      const achievementPercent = targetValue && targetValue > 0
        ? Math.round((monthlyRevenue / targetValue) * 100)
        : null;

      return {
        userId,
        userName: profile?.full_name || profile?.email || 'Unknown',
        totalLeads: userLeads.length,
        dealsToday: eligibleToday.length,
        revenueToday,
        monthlyDeals: eligibleMonth.length,
        monthlyRevenue,
        avgClosureTimeHours,
        conversionRate,
        targetValue,
        achievementPercent,
      };
    }).filter(p => p.totalLeads > 0 || p.monthlyDeals > 0 || p.targetValue !== null);
  }, [profiles, userRoles, leads, monthClosuresRaw, targets, milestones, todayStart, todayEnd]);

  const isLoading = leadsLoading || closuresLoading;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Sales Performance by User
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Sales Performance by User
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sales Executive</TableHead>
              <TableHead className="text-right">Today</TableHead>
              <TableHead className="text-right">MTD Deals</TableHead>
              <TableHead className="text-right">MTD Revenue</TableHead>
              <TableHead className="text-right">Target</TableHead>
              <TableHead className="text-right min-w-[140px]">Achievement</TableHead>
              <TableHead className="text-right">Conv %</TableHead>
              <TableHead className="text-right">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {salesPerformance.map((perf) => {
              const status = getStatus(perf.achievementPercent);
              return (
                <TableRow key={perf.userId}>
                  <TableCell className="font-medium">{perf.userName}</TableCell>
                  <TableCell className="text-right">
                    <div className="text-sm">{perf.dealsToday}</div>
                    <div className="text-[10px] text-muted-foreground">{formatCurrency(perf.revenueToday)}</div>
                  </TableCell>
                  <TableCell className="text-right">{perf.monthlyDeals}</TableCell>
                  <TableCell className="text-right">{formatCurrency(perf.monthlyRevenue)}</TableCell>
                  <TableCell className="text-right">
                    {perf.targetValue !== null ? formatCurrency(perf.targetValue) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {perf.achievementPercent !== null ? (
                      <div className="space-y-1">
                        <div className="text-xs font-medium">{perf.achievementPercent}%</div>
                        <Progress value={Math.min(perf.achievementPercent, 100)} className="h-1.5" />
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline" className="text-xs">{perf.conversionRate}%</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline" className={status.cls}>{status.label}</Badge>
                  </TableCell>
                </TableRow>
              );
            })}
            {salesPerformance.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  No sales data available
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
