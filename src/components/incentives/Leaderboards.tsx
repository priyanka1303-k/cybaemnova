import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useGamification } from '@/hooks/useGamification';
import { useUsers } from '@/hooks/useUsers';
import { useClosures } from '@/hooks/useClosures';
import { useDailyCallLogs } from '@/hooks/useDailyCallLogs';
import { formatCurrency } from '@/lib/formatters';
import { Trophy, Medal, TrendingUp, Phone, DollarSign, Flame } from 'lucide-react';
import { Loader2 } from 'lucide-react';

interface LeaderboardEntry {
  userId: string;
  name: string;
  value: number;
  rank: number;
}

export const Leaderboards: React.FC = () => {
  const { leaderboards, isFeatureEnabled, isLoading: gamificationLoading } = useGamification();
  const { users } = useUsers();
  const { closures = [] } = useClosures();
  const { callLogs = [] } = useDailyCallLogs();

  const isEnabled = isFeatureEnabled('leaderboards_enabled');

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

  // Calculate monthly revenue leaderboard
  const getMonthlyRevenueLeaderboard = (): LeaderboardEntry[] => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const monthlyClosures = closures.filter(c => 
      new Date(c.created_at) >= startOfMonth && 
      c.payment_status === 'received'
    );

    const revenue: Record<string, number> = {};
    monthlyClosures.forEach(closure => {
      revenue[closure.sales_executive_id] = (revenue[closure.sales_executive_id] || 0) + closure.amount;
    });

    return Object.entries(revenue)
      .map(([userId, amount]) => ({
        userId,
        name: users.find(u => u.id === userId)?.full_name || 'Unknown',
        value: amount,
        rank: 0,
      }))
      .sort((a, b) => b.value - a.value)
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }))
      .slice(0, 10);
  };

  // Calculate monthly deals leaderboard
  const getMonthlyDealsLeaderboard = (): LeaderboardEntry[] => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const monthlyClosures = closures.filter(c => 
      new Date(c.created_at) >= startOfMonth && 
      c.payment_status === 'received'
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
    return <span className="text-muted-foreground">#{rank}</span>;
  };

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {/* Daily Calls Leaderboard */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Phone className="h-5 w-5 text-primary" />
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
                    <span className="font-medium">{entry.name}</span>
                  </div>
                  <Badge variant="secondary">{entry.value} calls</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No calls recorded today</p>
          )}
        </CardContent>
      </Card>

      {/* Monthly Revenue Leaderboard */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <DollarSign className="h-5 w-5 text-success" />
            Monthly Revenue
          </CardTitle>
        </CardHeader>
        <CardContent>
          {monthlyRevenueLeaderboard.length > 0 ? (
            <div className="space-y-3">
              {monthlyRevenueLeaderboard.slice(0, 5).map(entry => (
                <div key={entry.userId} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-6">{getRankBadge(entry.rank)}</div>
                    <span className="font-medium">{entry.name}</span>
                  </div>
                  <Badge variant="secondary">{formatCurrency(entry.value)}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No revenue this month</p>
          )}
        </CardContent>
      </Card>

      {/* Monthly Deals Leaderboard */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Flame className="h-5 w-5 text-warning" />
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
                    <span className="font-medium">{entry.name}</span>
                  </div>
                  <Badge variant="secondary">{entry.value} deals</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No deals this month</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Leaderboards;
