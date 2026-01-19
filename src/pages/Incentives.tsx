import React, { useMemo, useState, lazy, Suspense } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { useTeamIncentives } from '@/hooks/useTeamIncentives';
import { usePeriodIncentives } from '@/hooks/usePeriodIncentives';
import { useGamification } from '@/hooks/useGamification';
import { useUsers } from '@/hooks/useUsers';
import { formatCurrency } from '@/lib/formatters';
import { INCENTIVE_PER_DEAL } from '@/types/crm';
import { 
  Award, Trophy, Users, Calendar, TrendingUp, 
  DollarSign, Target, BarChart3, Medal, Loader2, Settings
} from 'lucide-react';
import { Link } from 'react-router-dom';

// Lazy load heavy components to improve initial load time
const Leaderboards = lazy(() => import('@/components/incentives/Leaderboards').then(m => ({ default: m.Leaderboards })));
const TeamPerformanceCard = lazy(() => import('@/components/incentives/TeamPerformanceCard').then(m => ({ default: m.TeamPerformanceCard })));
const UserBadgesCard = lazy(() => import('@/components/incentives/UserBadgesCard').then(m => ({ default: m.UserBadgesCard })));

// Loading skeleton for tabs
const TabSkeleton = () => (
  <div className="space-y-4">
    <Skeleton className="h-8 w-48" />
    <div className="grid gap-4 md:grid-cols-2">
      <Skeleton className="h-64" />
      <Skeleton className="h-64" />
    </div>
  </div>
);

// Summary card skeleton for instant feedback
const SummaryCardSkeleton = () => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-4 w-4" />
    </CardHeader>
    <CardContent>
      <Skeleton className="h-8 w-32 mb-1" />
      <Skeleton className="h-3 w-20" />
    </CardContent>
  </Card>
);

const Incentives: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  
  // Only load what's needed for the summary cards initially
  const { teams, teamRecords, isLoading: teamsLoading } = useTeamIncentives();
  const { periodRecords, isLoading: periodLoading } = usePeriodIncentives();
  const { isFeatureEnabled, isLoading: gamificationLoading } = useGamification();
  const { users, isLoading: usersLoading } = useUsers();

  // Show skeleton immediately while loading summary data
  const summaryLoading = teamsLoading || periodLoading;

  // OPTIMIZATION: Memoize all computed values to prevent recalculation on every render
  const { totalTeamIncentives, totalPeriodIncentives, pendingApprovals } = useMemo(() => {
    const teamTotal = teamRecords.reduce((sum, r) => sum + r.total_incentive, 0);
    const periodTotal = periodRecords.reduce((sum, r) => sum + r.incentive_amount, 0);
    const pending = [
      ...teamRecords.filter(r => r.payout_status === 'calculated'),
      ...periodRecords.filter(r => r.payout_status === 'calculated'),
    ].length;
    
    return {
      totalTeamIncentives: teamTotal,
      totalPeriodIncentives: periodTotal,
      pendingApprovals: pending,
    };
  }, [teamRecords, periodRecords]);

  // OPTIMIZATION: Memoize filtered users
  const salesUsers = useMemo(() => 
    users.filter(u => u.role === 'sales_executive'),
    [users]
  );

  // OPTIMIZATION: Memoize history records with pagination (only show first 10)
  const historyRecords = useMemo(() => {
    return [...teamRecords, ...periodRecords]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 10);
  }, [teamRecords, periodRecords]);

  return (
    <MainLayout allowedRoles={['admin', 'sales_executive']}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Incentives & Rewards</h1>
            <p className="text-muted-foreground">
              Track performance, incentives, and team achievements
            </p>
          </div>
          <Link to="/settings">
            <Button variant="outline" size="sm">
              <Settings className="h-4 w-4 mr-2" />
              Manage Settings
            </Button>
          </Link>
        </div>

        {/* Summary Cards - Show skeletons while loading */}
        <div className="grid gap-4 md:grid-cols-4">
          {summaryLoading ? (
            <>
              <SummaryCardSkeleton />
              <SummaryCardSkeleton />
              <SummaryCardSkeleton />
              <SummaryCardSkeleton />
            </>
          ) : (
            <>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Base Incentive</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-success">₹{INCENTIVE_PER_DEAL}</div>
                  <p className="text-xs text-muted-foreground">per closed deal</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Team Incentives</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(totalTeamIncentives)}</div>
                  <p className="text-xs text-muted-foreground">{teams.length} active teams</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Period Bonuses</CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(totalPeriodIncentives)}</div>
                  <p className="text-xs text-muted-foreground">quarterly + yearly</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
                  <Target className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{pendingApprovals}</div>
                  <p className="text-xs text-muted-foreground">awaiting review</p>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Overview
            </TabsTrigger>
            {isFeatureEnabled('leaderboards_enabled') && (
              <TabsTrigger value="leaderboards" className="flex items-center gap-2">
                <Trophy className="h-4 w-4" />
                Leaderboards
              </TabsTrigger>
            )}
            <TabsTrigger value="teams" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Teams
            </TabsTrigger>
            {isFeatureEnabled('badges_enabled') && (
              <TabsTrigger value="badges" className="flex items-center gap-2">
                <Medal className="h-4 w-4" />
                Badges
              </TabsTrigger>
            )}
            <TabsTrigger value="history" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              History
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab - Always rendered quickly */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-primary" />
                    Incentive Structure
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-success/5 border border-success/20 rounded-lg">
                    <p className="text-lg font-semibold text-success">₹{INCENTIVE_PER_DEAL} per closed deal</p>
                    <p className="text-sm text-muted-foreground mt-1">Auto-calculated based on payment received deals</p>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between p-2 bg-muted rounded">
                      <span>Team Bonuses</span>
                      <Badge variant={isFeatureEnabled('team_incentives_enabled') ? 'default' : 'secondary'}>
                        {isFeatureEnabled('team_incentives_enabled') ? 'Active' : 'Disabled'}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 bg-muted rounded">
                      <span>Quarterly/Yearly Bonuses</span>
                      <Badge variant="default">Active</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 bg-muted rounded">
                      <span>Commission Rules</span>
                      <Badge variant="default">Active</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Top Performers This Month</CardTitle>
                </CardHeader>
                <CardContent>
                  {usersLoading ? (
                    <div className="space-y-3">
                      {[...Array(5)].map((_, i) => (
                        <Skeleton key={i} className="h-10" />
                      ))}
                    </div>
                  ) : salesUsers.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">No sales data yet</p>
                  ) : (
                    <div className="space-y-3">
                      {salesUsers.slice(0, 5).map((user, index) => (
                        <div key={user.id} className="flex items-center justify-between p-2 border rounded">
                          <div className="flex items-center gap-3">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                              index === 0 ? 'bg-yellow-100 text-yellow-700' :
                              index === 1 ? 'bg-gray-100 text-gray-700' :
                              index === 2 ? 'bg-orange-100 text-orange-700' :
                              'bg-muted text-muted-foreground'
                            }`}>
                              {index + 1}
                            </div>
                            <span className="font-medium">{user.full_name}</span>
                          </div>
                          <span className="text-sm text-muted-foreground">
                            {user.role === 'sales_executive' ? 'Sales' : user.role}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Leaderboards Tab - Lazy loaded */}
          {isFeatureEnabled('leaderboards_enabled') && (
            <TabsContent value="leaderboards">
              {activeTab === 'leaderboards' && (
                <Suspense fallback={<TabSkeleton />}>
                  <Leaderboards />
                </Suspense>
              )}
            </TabsContent>
          )}

          {/* Teams Tab - Lazy loaded */}
          <TabsContent value="teams" className="space-y-4">
            {activeTab === 'teams' && (
              teams.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center">
                    <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">No Teams Created</h3>
                    <p className="text-muted-foreground mb-4">
                      Create sales teams to enable team-based incentives
                    </p>
                    <Link to="/settings">
                      <Button>
                        <Settings className="h-4 w-4 mr-2" />
                        Go to Settings
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ) : (
                <Suspense fallback={<TabSkeleton />}>
                  <div className="grid gap-4 md:grid-cols-2">
                    <TeamPerformanceCard />
                  </div>
                </Suspense>
              )
            )}
          </TabsContent>

          {/* Badges Tab - Lazy loaded */}
          {isFeatureEnabled('badges_enabled') && (
            <TabsContent value="badges">
              {activeTab === 'badges' && (
                <Suspense fallback={<TabSkeleton />}>
                  <UserBadgesCard />
                </Suspense>
              )}
            </TabsContent>
          )}

          {/* History Tab - Pre-computed and paginated */}
          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle>Incentive Payout History</CardTitle>
                <CardDescription>Recent incentive calculations and payouts (last 10)</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Period</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {historyRecords.map(record => {
                      const isTeamRecord = 'team_id' in record;
                      const amount = isTeamRecord 
                        ? (record as typeof teamRecords[0]).total_incentive 
                        : (record as typeof periodRecords[0]).incentive_amount;
                      
                      return (
                        <TableRow key={record.id}>
                          <TableCell>
                            {isTeamRecord ? 'Team Bonus' : 'Period Bonus'}
                          </TableCell>
                          <TableCell>
                            {new Date(record.period_start).toLocaleDateString()} - {new Date(record.period_end).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="font-medium">
                            {formatCurrency(amount)}
                          </TableCell>
                          <TableCell>
                            <Badge variant={
                              record.payout_status === 'paid' ? 'default' :
                              record.payout_status === 'approved' ? 'secondary' : 'outline'
                            }>
                              {record.payout_status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {new Date(record.created_at).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {historyRecords.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                          No incentive records yet
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default Incentives;
