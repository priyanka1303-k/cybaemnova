import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useClosures } from '@/hooks/useClosures';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/contexts/AuthContext';
import { Flame, Trophy, Zap, TrendingUp, Loader2 } from 'lucide-react';
import { differenceInDays, parseISO, format } from 'date-fns';

interface StreakData {
  userId: string;
  userName: string;
  currentStreak: number;
  longestStreak: number;
  totalDealsThisMonth: number;
  fastestDealDays: number | null;
  lastDealDate: string | null;
}

const SalesStreakTracker: React.FC = () => {
  const { role, user } = useAuth();
  const { closures = [], isLoading } = useClosures();
  const { users } = useUsers();

  const isManager = role === 'admin' || role === 'branch_manager' || role === 'sales_manager';

  const streakData = useMemo((): StreakData[] => {
    const salesUsers = users.filter(u => u.role === 'sales_executive' || u.role === 'sales_manager');
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    return salesUsers.map(su => {
      const userClosures = closures
        .filter(c => c.sales_executive_id === su.id)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      // Count monthly deals
      const monthlyDeals = userClosures.filter(c => new Date(c.created_at) >= monthStart).length;

      // Calculate current streak (consecutive days with at least one deal)
      let currentStreak = 0;
      let longestStreak = 0;
      let tempStreak = 0;
      const dealDates = [...new Set(userClosures.map(c => c.created_at.split('T')[0]))].sort().reverse();
      
      for (let i = 0; i < dealDates.length; i++) {
        if (i === 0) {
          const daysDiff = differenceInDays(now, parseISO(dealDates[i]));
          if (daysDiff <= 1) {
            currentStreak = 1;
            tempStreak = 1;
          } else {
            break;
          }
        } else {
          const daysDiff = differenceInDays(parseISO(dealDates[i - 1]), parseISO(dealDates[i]));
          if (daysDiff <= 1) {
            currentStreak++;
            tempStreak++;
          } else {
            break;
          }
        }
      }

      // Longest streak calculation
      tempStreak = 1;
      longestStreak = 1;
      for (let i = 1; i < dealDates.length; i++) {
        const daysDiff = differenceInDays(parseISO(dealDates[i - 1]), parseISO(dealDates[i]));
        if (daysDiff <= 1) {
          tempStreak++;
          longestStreak = Math.max(longestStreak, tempStreak);
        } else {
          tempStreak = 1;
        }
      }
      if (dealDates.length === 0) longestStreak = 0;

      // Fastest deal (smallest gap between consecutive closures)
      let fastestDealDays: number | null = null;
      if (userClosures.length >= 2) {
        for (let i = 0; i < userClosures.length - 1; i++) {
          const gap = differenceInDays(
            parseISO(userClosures[i].created_at),
            parseISO(userClosures[i + 1].created_at)
          );
          if (fastestDealDays === null || gap < fastestDealDays) {
            fastestDealDays = gap;
          }
        }
      }

      return {
        userId: su.id,
        userName: su.full_name,
        currentStreak,
        longestStreak,
        totalDealsThisMonth: monthlyDeals,
        fastestDealDays,
        lastDealDate: userClosures[0]?.created_at || null,
      };
    })
    .filter(s => isManager || s.userId === user?.id)
    .sort((a, b) => b.currentStreak - a.currentStreak);
  }, [closures, users, user, isManager]);

  if (isLoading) {
    return <div className="flex justify-center py-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  const topStreaker = streakData[0];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Flame className="h-5 w-5 text-warning" />
          Sales Streaks
        </h2>
        <p className="text-sm text-muted-foreground">Reward consistency — consecutive days with closed deals</p>
      </div>

      {/* Top streak highlight */}
      {topStreaker && topStreaker.currentStreak > 0 && (
        <Card className="border-warning/30 bg-warning/5">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-warning/20 flex items-center justify-center">
                  <Flame className="h-5 w-5 text-warning" />
                </div>
                <div>
                  <p className="font-semibold">{topStreaker.userName}</p>
                  <p className="text-sm text-muted-foreground">Current hot streak</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-warning">{topStreaker.currentStreak}</p>
                <p className="text-xs text-muted-foreground">days</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Streak Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {streakData.map((s, idx) => (
          <Card key={s.userId}>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  {idx === 0 && s.currentStreak > 0 && <Trophy className="h-4 w-4 text-yellow-500" />}
                  <span className="font-medium text-sm">{s.userName}</span>
                </div>
                {s.currentStreak >= 3 && (
                  <Badge variant="default" className="bg-warning text-warning-foreground text-[10px]">
                    🔥 On Fire
                  </Badge>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="p-2 bg-muted/50 rounded-md">
                  <Flame className="h-3.5 w-3.5 mx-auto text-warning mb-0.5" />
                  <p className="text-lg font-bold">{s.currentStreak}</p>
                  <p className="text-[10px] text-muted-foreground">Current Streak</p>
                </div>
                <div className="p-2 bg-muted/50 rounded-md">
                  <Trophy className="h-3.5 w-3.5 mx-auto text-primary mb-0.5" />
                  <p className="text-lg font-bold">{s.longestStreak}</p>
                  <p className="text-[10px] text-muted-foreground">Best Streak</p>
                </div>
                <div className="p-2 bg-muted/50 rounded-md">
                  <TrendingUp className="h-3.5 w-3.5 mx-auto text-success mb-0.5" />
                  <p className="text-lg font-bold">{s.totalDealsThisMonth}</p>
                  <p className="text-[10px] text-muted-foreground">This Month</p>
                </div>
                <div className="p-2 bg-muted/50 rounded-md">
                  <Zap className="h-3.5 w-3.5 mx-auto text-primary mb-0.5" />
                  <p className="text-lg font-bold">{s.fastestDealDays !== null ? `${s.fastestDealDays}d` : '—'}</p>
                  <p className="text-[10px] text-muted-foreground">Fastest Gap</p>
                </div>
              </div>
              {s.lastDealDate && (
                <p className="text-[10px] text-muted-foreground mt-2 text-center">
                  Last deal: {format(parseISO(s.lastDealDate), 'MMM d, yyyy')}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
        {streakData.length === 0 && (
          <Card className="col-span-full">
            <CardContent className="py-8 text-center text-muted-foreground">
              No streak data available
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default SalesStreakTracker;
