import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGamification } from '@/hooks/useGamification';
import { useUsers } from '@/hooks/useUsers';
import { useClosures } from '@/hooks/useClosures';
import { useDailyCallLogs } from '@/hooks/useDailyCallLogs';
import { useLeaderboardHistory } from '@/hooks/useLeaderboardHistory';
import { formatCurrency } from '@/lib/formatters';
import { Trophy, Medal, Phone, DollarSign, Flame, AlertTriangle, History, Target } from 'lucide-react';
import { Loader2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { startOfMonth, endOfMonth, subMonths, format } from 'date-fns';

interface LeaderboardEntry {
  userId: string;
  name: string;
  value: number;
  rank: number;
  target?: number;
  previousShortfall?: number;
  achievementPct?: number;
  incentiveEarned?: number;
  incentiveStatus?: string;
}

export const Leaderboards: React.FC = () => {
  const { leaderboards, isFeatureEnabled, isLoading: gamificationLoading } = useGamification();
  const { users } = useUsers();
  const { closures = [] } = useClosures();
  const { callLogs = [] } = useDailyCallLogs();
  const [historyMonth, setHistoryMonth] = useState(format(subMonths(new Date(), 1), 'yyyy-MM'));
  const { records: historyRecords, isLoading: historyLoading } = useLeaderboardHistory(historyMonth);

  const isEnabled = isFeatureEnabled('leaderboards_enabled');

  // Month options for history selector (last 12 months)
  const monthOptions = Array.from({ length: 12 }, (_, i) => {
    const d = subMonths(new Date(), i);
    return { value: format(d, 'yyyy-MM'), label: format(d, 'MMM yyyy') };
  });

  // Fetch targets, previous month shortfalls, and incentive data for enhanced leaderboard
  const { data: targetData } = useQuery({
    queryKey: ['leaderboard-targets-enhanced'],
    queryFn: async () => {
      const now = new Date();
      const currentMonthKey = format(startOfMonth(now), 'yyyy-MM-dd');
      const prevMonth = subMonths(now, 1);
      const prevMonthKey = format(startOfMonth(prevMonth), 'yyyy-MM-dd');
      const prevStart = startOfMonth(prevMonth).toISOString();
      const prevEnd = endOfMonth(prevMonth).toISOString();
      const curStart = startOfMonth(now).toISOString();
      const curEnd = endOfMonth(now).toISOString();

      const [targetsRes, prevTargetsRes, prevClosuresRes, incentivesRes] = await Promise.all([
        supabase
          .from('performance_targets')
          .select('user_id, target_value, target_type')
          .eq('target_month', currentMonthKey)
          .eq('target_level', 'person')
          .eq('target_type', 'revenue'),
        supabase
          .from('performance_targets')
          .select('user_id, target_value')
          .eq('target_month', prevMonthKey)
          .eq('target_level', 'person')
          .eq('target_type', 'revenue'),
        supabase
          .from('closures')
          .select('sales_executive_id, amount')
          .eq('is_archived', false)
          .gte('created_at', prevStart)
          .lte('created_at', prevEnd),
        supabase
          .from('incentive_calculations')
          .select('user_id, total_incentive, status, achievement_percentage')
          .gte('created_at', curStart)
          .lte('created_at', curEnd),
      ]);

      const targetMap: Record<string, number> = {};
      targetsRes.data?.forEach(t => {
        if (t.user_id) targetMap[t.user_id] = (targetMap[t.user_id] || 0) + t.target_value;
      });

      const prevTargetMap: Record<string, number> = {};
      prevTargetsRes.data?.forEach(t => {
        if (t.user_id) prevTargetMap[t.user_id] = (prevTargetMap[t.user_id] || 0) + t.target_value;
      });

      const prevAchievedMap: Record<string, number> = {};
      prevClosuresRes.data?.forEach(c => {
        prevAchievedMap[c.sales_executive_id] = (prevAchievedMap[c.sales_executive_id] || 0) + (c.amount || 0);
      });

      const shortfallMap: Record<string, number> = {};
      Object.keys(prevTargetMap).forEach(uid => {
        const target = prevTargetMap[uid] || 0;
        const achieved = prevAchievedMap[uid] || 0;
        if (target > achieved) shortfallMap[uid] = target - achieved;
      });

      const incentiveMap: Record<string, { earned: number; status: string }> = {};
      incentivesRes.data?.forEach(i => {
        if (i.user_id) {
          if (!incentiveMap[i.user_id]) {
            incentiveMap[i.user_id] = { earned: 0, status: i.status };
          }
          incentiveMap[i.user_id].earned += i.total_incentive || 0;
        }
      });

      return { targetMap, shortfallMap, incentiveMap };
    },
  });

  const getDailyCallsLeaderboard = (): LeaderboardEntry[] => {
    const today = new Date().toISOString().split('T')[0];
    const todayCalls = callLogs.filter(c => c.call_date === today);
    const callCounts: Record<string, number> = {};
    todayCalls.forEach(call => {
      callCounts[call.sales_executive_id] = (callCounts[call.sales_executive_id] || 0) + 1;
    });
    return Object.entries(callCounts)
      .map(([userId, count]) => ({
        userId,
        name: users.find(u => u.id === userId)?.full_name || 'Unknown',
        value: count,
        rank: 0,
      }))
      .sort((a, b) => b.value - a.value)
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }))
      .slice(0, 10);
  };

  const getMonthlyRevenueLeaderboard = (): LeaderboardEntry[] => {
    const now = new Date();
    const startOfMon = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyClosures = closures.filter(c => new Date(c.created_at) >= startOfMon);
    const revenue: Record<string, number> = {};
    monthlyClosures.forEach(closure => {
      revenue[closure.sales_executive_id] = (revenue[closure.sales_executive_id] || 0) + closure.amount;
    });
    return Object.entries(revenue)
      .map(([userId, amount]) => {
        const target = targetData?.targetMap?.[userId] || 0;
        const shortfall = targetData?.shortfallMap?.[userId] || 0;
        const incentive = targetData?.incentiveMap?.[userId];
        return {
          userId,
          name: users.find(u => u.id === userId)?.full_name || 'Unknown',
          value: amount,
          rank: 0,
          target,
          previousShortfall: shortfall,
          achievementPct: target > 0 ? Math.round((amount / target) * 100) : 0,
          incentiveEarned: incentive?.earned || 0,
          incentiveStatus: incentive?.status,
        };
      })
      .sort((a, b) => (b.achievementPct || b.value) - (a.achievementPct || a.value))
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }))
      .slice(0, 10);
  };

  const getMonthlyDealsLeaderboard = (): LeaderboardEntry[] => {
    const now = new Date();
    const startOfMon = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyClosures = closures.filter(c => new Date(c.created_at) >= startOfMon);
    const deals: Record<string, number> = {};
    monthlyClosures.forEach(closure => {
      deals[closure.sales_executive_id] = (deals[closure.sales_executive_id] || 0) + 1;
    });
    return Object.entries(deals)
      .map(([userId, count]) => ({
        userId,
        name: users.find(u => u.id === userId)?.full_name || 'Unknown',
        value: count,
        rank: 0,
      }))
      .sort((a, b) => b.value - a.value)
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }))
      .slice(0, 10);
  };

  if (gamificationLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isEnabled) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          <Trophy className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Leaderboards are currently disabled.</p>
          <p className="text-sm mt-2">Enable them in Settings → Incentives.</p>
        </CardContent>
      </Card>
    );
  }

  const dailyCallsLeaderboard = getDailyCallsLeaderboard();
  const monthlyRevenueLeaderboard = getMonthlyRevenueLeaderboard();
  const monthlyDealsLeaderboard = getMonthlyDealsLeaderboard();

  const getRankBadge = (rank: number) => {
    if (rank === 1) return <Medal className="h-5 w-5 text-yellow-500" />;
    if (rank === 2) return <Medal className="h-5 w-5 text-gray-400" />;
    if (rank === 3) return <Medal className="h-5 w-5 text-amber-600" />;
    return <span className="text-xs text-muted-foreground">#{rank}</span>;
  };

  // Summary stats for the history month
  const historyTotalRevenue = historyRecords.reduce((s, r) => s + r.revenue, 0);
  const historyTotalTarget = historyRecords.reduce((s, r) => s + r.target, 0);
  const historyTotalIncentive = historyRecords.reduce((s, r) => s + r.incentiveEarned, 0);
  const historyOverallAchievement = historyTotalTarget > 0 ? Math.round((historyTotalRevenue / historyTotalTarget) * 100) : 0;

  return (
    <Tabs defaultValue="current" className="space-y-6">
      <TabsList>
        <TabsTrigger value="current" className="gap-1.5">
          <Trophy className="h-3.5 w-3.5" />
          Current Month
        </TabsTrigger>
        <TabsTrigger value="history" className="gap-1.5">
          <History className="h-3.5 w-3.5" />
          History
        </TabsTrigger>
      </TabsList>

      {/* ─── Current Month Tab ─── */}
      <TabsContent value="current" className="space-y-6">
        {/* Revenue Leaderboard */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <DollarSign className="h-5 w-5 text-primary" />
              Monthly Revenue — Target vs Achieved
            </CardTitle>
            <CardDescription>Ranked by achievement percentage against targets</CardDescription>
          </CardHeader>
          <CardContent>
            {monthlyRevenueLeaderboard.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs w-8">#</TableHead>
                      <TableHead className="text-xs">Name</TableHead>
                      <TableHead className="text-xs text-right">Target</TableHead>
                      <TableHead className="text-xs text-right">Achieved</TableHead>
                      <TableHead className="text-xs text-right">Achievement</TableHead>
                      <TableHead className="text-xs text-right">Incentive Earned</TableHead>
                      <TableHead className="text-xs text-right">Prev. Shortfall</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {monthlyRevenueLeaderboard.map(entry => (
                      <TableRow key={entry.userId}>
                        <TableCell className="w-8">{getRankBadge(entry.rank)}</TableCell>
                        <TableCell className="text-sm font-medium">{entry.name}</TableCell>
                        <TableCell className="text-xs text-right tabular-nums">
                          {entry.target ? formatCurrency(entry.target) : '—'}
                        </TableCell>
                        <TableCell className="text-xs text-right tabular-nums font-medium">
                          {formatCurrency(entry.value)}
                        </TableCell>
                        <TableCell className="text-xs text-right">
                          {entry.target ? (
                            <Badge
                              variant={entry.achievementPct! >= 100 ? 'default' : entry.achievementPct! >= 70 ? 'secondary' : 'outline'}
                              className="text-[10px]"
                            >
                              {entry.achievementPct}%
                            </Badge>
                          ) : '—'}
                        </TableCell>
                        <TableCell className="text-xs text-right tabular-nums font-medium text-primary">
                          {entry.incentiveEarned && entry.incentiveEarned > 0 ? (
                            <span className="flex items-center justify-end gap-1">
                              {formatCurrency(entry.incentiveEarned)}
                              {entry.incentiveStatus && entry.incentiveStatus !== 'paid' && (
                                <Badge variant="outline" className="text-[9px] ml-1">{entry.incentiveStatus}</Badge>
                              )}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-right tabular-nums">
                          {entry.previousShortfall && entry.previousShortfall > 0 ? (
                            <span className="text-warning flex items-center justify-end gap-1">
                              <AlertTriangle className="h-3 w-3" />
                              {formatCurrency(entry.previousShortfall)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">No revenue data this month</p>
            )}
          </CardContent>
        </Card>

        {/* Daily Calls & Monthly Deals */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Phone className="h-4 w-4 text-primary" />
                Today's Calls
              </CardTitle>
            </CardHeader>
            <CardContent>
              {dailyCallsLeaderboard.length > 0 ? (
                <div className="space-y-3">
                  {dailyCallsLeaderboard.slice(0, 5).map(entry => (
                    <div key={entry.userId} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-6">{getRankBadge(entry.rank)}</div>
                        <span className="text-sm font-medium">{entry.name}</span>
                      </div>
                      <Badge variant="secondary" className="text-xs">{entry.value} calls</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">No calls recorded today</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Flame className="h-4 w-4 text-warning" />
                Monthly Deals
              </CardTitle>
            </CardHeader>
            <CardContent>
              {monthlyDealsLeaderboard.length > 0 ? (
                <div className="space-y-3">
                  {monthlyDealsLeaderboard.slice(0, 5).map(entry => (
                    <div key={entry.userId} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-6">{getRankBadge(entry.rank)}</div>
                        <span className="text-sm font-medium">{entry.name}</span>
                      </div>
                      <Badge variant="secondary" className="text-xs">{entry.value} deals</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">No deals this month</p>
              )}
            </CardContent>
          </Card>
        </div>
      </TabsContent>

      {/* ─── History Tab ─── */}
      <TabsContent value="history" className="space-y-6">
        {/* Month selector + summary KPIs */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <History className="h-5 w-5 text-muted-foreground" />
            <div>
              <h3 className="text-sm font-semibold">User-wise Leaderboard History</h3>
              <p className="text-xs text-muted-foreground">Select a month to view individual performance</p>
            </div>
          </div>
          <Select value={historyMonth} onValueChange={setHistoryMonth}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map(m => (
                <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card className="border-border/60">
            <CardContent className="pt-4 pb-3 px-4">
              <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Users</p>
              <p className="text-xl font-bold tabular-nums mt-1">{historyRecords.length}</p>
            </CardContent>
          </Card>
          <Card className="border-border/60">
            <CardContent className="pt-4 pb-3 px-4">
              <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Total Revenue</p>
              <p className="text-xl font-bold tabular-nums mt-1">{formatCurrency(historyTotalRevenue)}</p>
            </CardContent>
          </Card>
          <Card className="border-border/60">
            <CardContent className="pt-4 pb-3 px-4">
              <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Achievement</p>
              <p className="text-xl font-bold tabular-nums mt-1">{historyOverallAchievement}%</p>
            </CardContent>
          </Card>
          <Card className="border-border/60">
            <CardContent className="pt-4 pb-3 px-4">
              <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Incentives</p>
              <p className="text-xl font-bold tabular-nums mt-1 text-primary">{formatCurrency(historyTotalIncentive)}</p>
            </CardContent>
          </Card>
        </div>

        {/* User-wise table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="h-4 w-4" />
              Individual Performance — {monthOptions.find(m => m.value === historyMonth)?.label}
            </CardTitle>
            <CardDescription>Ranked by target achievement percentage</CardDescription>
          </CardHeader>
          <CardContent>
            {historyLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : historyRecords.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs w-8">#</TableHead>
                      <TableHead className="text-xs">Name</TableHead>
                      <TableHead className="text-xs text-right">Deals</TableHead>
                      <TableHead className="text-xs text-right">Target</TableHead>
                      <TableHead className="text-xs text-right">Achieved</TableHead>
                      <TableHead className="text-xs text-right">Shortfall</TableHead>
                      <TableHead className="text-xs text-right">Achievement</TableHead>
                      <TableHead className="text-xs text-right">Incentive</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {historyRecords.map(r => (
                      <TableRow key={r.userId}>
                        <TableCell className="w-8">{getRankBadge(r.rank)}</TableCell>
                        <TableCell className="text-sm font-medium">{r.userName}</TableCell>
                        <TableCell className="text-xs text-right tabular-nums">{r.deals}</TableCell>
                        <TableCell className="text-xs text-right tabular-nums">
                          {r.target > 0 ? formatCurrency(r.target) : '—'}
                        </TableCell>
                        <TableCell className="text-xs text-right tabular-nums font-medium">
                          {formatCurrency(r.revenue)}
                        </TableCell>
                        <TableCell className="text-xs text-right tabular-nums">
                          {r.shortfall > 0 ? (
                            <span className="text-warning flex items-center justify-end gap-1">
                              <AlertTriangle className="h-3 w-3" />
                              {formatCurrency(r.shortfall)}
                            </span>
                          ) : r.target > 0 ? (
                            <span className="text-success text-xs">✓</span>
                          ) : '—'}
                        </TableCell>
                        <TableCell className="text-xs text-right">
                          {r.target > 0 ? (
                            <Badge
                              variant={r.achievementPct >= 100 ? 'default' : r.achievementPct >= 70 ? 'secondary' : 'outline'}
                              className="text-[10px]"
                            >
                              {r.achievementPct}%
                            </Badge>
                          ) : '—'}
                        </TableCell>
                        <TableCell className="text-xs text-right tabular-nums font-medium text-primary">
                          {r.incentiveEarned > 0 ? formatCurrency(r.incentiveEarned) : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <History className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No performance data for this month</p>
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
};

export default Leaderboards;
