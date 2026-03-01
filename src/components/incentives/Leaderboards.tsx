import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useGamification } from '@/hooks/useGamification';
import { useUsers } from '@/hooks/useUsers';
import { useClosures } from '@/hooks/useClosures';
import { useDailyCallLogs } from '@/hooks/useDailyCallLogs';
import { formatCurrency } from '@/lib/formatters';
import { Trophy, Medal, Phone, DollarSign, Flame, AlertTriangle, Target } from 'lucide-react';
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
}

export const Leaderboards: React.FC = () => {
  const { leaderboards, isFeatureEnabled, isLoading: gamificationLoading } = useGamification();
  const { users } = useUsers();
  const { closures = [] } = useClosures();
  const { callLogs = [] } = useDailyCallLogs();

  const isEnabled = isFeatureEnabled('leaderboards_enabled');

  // Fetch targets and previous month data for enhanced leaderboard
  const { data: targetData } = useQuery({
    queryKey: ['leaderboard-targets'],
    queryFn: async () => {
      const now = new Date();
      const currentMonthKey = format(now, 'yyyy-MM');
      const prevMonth = subMonths(now, 1);
      const prevMonthKey = format(prevMonth, 'yyyy-MM');
      const prevStart = startOfMonth(prevMonth).toISOString();
      const prevEnd = endOfMonth(prevMonth).toISOString();

      // Current month targets
      const { data: targets } = await supabase
        .from('performance_targets')
        .select('user_id, target_value, target_type')
        .eq('target_month', currentMonthKey)
        .eq('target_level', 'person')
        .eq('target_type', 'revenue');

      // Previous month targets
      const { data: prevTargets } = await supabase
        .from('performance_targets')
        .select('user_id, target_value')
        .eq('target_month', prevMonthKey)
        .eq('target_level', 'person')
        .eq('target_type', 'revenue');

      // Previous month closures
      const { data: prevClosures } = await supabase
        .from('closures')
        .select('sales_executive_id, amount')
        .eq('is_archived', false)
        .gte('created_at', prevStart)
        .lte('created_at', prevEnd);

      const targetMap: Record<string, number> = {};
      targets?.forEach(t => {
        if (t.user_id) targetMap[t.user_id] = (targetMap[t.user_id] || 0) + t.target_value;
      });

      const prevTargetMap: Record<string, number> = {};
      prevTargets?.forEach(t => {
        if (t.user_id) prevTargetMap[t.user_id] = (prevTargetMap[t.user_id] || 0) + t.target_value;
      });

      const prevAchievedMap: Record<string, number> = {};
      prevClosures?.forEach(c => {
        prevAchievedMap[c.sales_executive_id] = (prevAchievedMap[c.sales_executive_id] || 0) + (c.amount || 0);
      });

      // Calculate shortfalls
      const shortfallMap: Record<string, number> = {};
      Object.keys(prevTargetMap).forEach(uid => {
        const target = prevTargetMap[uid] || 0;
        const achieved = prevAchievedMap[uid] || 0;
        if (target > achieved) {
          shortfallMap[uid] = target - achieved;
        }
      });

      return { targetMap, shortfallMap };
    },
  });

  // Calculate daily calls leaderboard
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

  // Calculate monthly revenue leaderboard with targets & shortfall
  const getMonthlyRevenueLeaderboard = (): LeaderboardEntry[] => {
    const now = new Date();
    const startOfMon = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const monthlyClosures = closures.filter(c => 
      new Date(c.created_at) >= startOfMon
    );

    const revenue: Record<string, number> = {};
    monthlyClosures.forEach(closure => {
      revenue[closure.sales_executive_id] = (revenue[closure.sales_executive_id] || 0) + closure.amount;
    });

    return Object.entries(revenue)
      .map(([userId, amount]) => {
        const target = targetData?.targetMap?.[userId] || 0;
        const shortfall = targetData?.shortfallMap?.[userId] || 0;
        return {
          userId,
          name: users.find(u => u.id === userId)?.full_name || 'Unknown',
          value: amount,
          rank: 0,
          target,
          previousShortfall: shortfall,
          achievementPct: target > 0 ? Math.round((amount / target) * 100) : 0,
        };
      })
      .sort((a, b) => (b.achievementPct || b.value) - (a.achievementPct || a.value))
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }))
      .slice(0, 10);
  };

  // Calculate monthly deals leaderboard
  const getMonthlyDealsLeaderboard = (): LeaderboardEntry[] => {
    const now = new Date();
    const startOfMon = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const monthlyClosures = closures.filter(c => 
      new Date(c.created_at) >= startOfMon
    );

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

  return (
    <div className="space-y-6">
      {/* Enhanced Revenue Leaderboard with targets */}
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

      {/* Daily Calls & Monthly Deals side-by-side */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Daily Calls */}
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

        {/* Monthly Deals */}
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
    </div>
  );
};

export default Leaderboards;
