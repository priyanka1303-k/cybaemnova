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
import { useAdvancedIncentives } from '@/hooks/useAdvancedIncentives';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';

import { 
  Award, Trophy, Users, Calendar, TrendingUp, 
  DollarSign, Target, BarChart3, Medal, Loader2, Settings, ClipboardCheck, Brain, Layers,
  Flame, Calculator, Building2, FileSpreadsheet, Megaphone
} from 'lucide-react';
import { Link } from 'react-router-dom';

// Lazy load heavy components
const Leaderboards = lazy(() => import('@/components/incentives/Leaderboards').then(m => ({ default: m.Leaderboards })));
const TeamPerformanceCard = lazy(() => import('@/components/incentives/TeamPerformanceCard').then(m => ({ default: m.TeamPerformanceCard })));
const UserBadgesCard = lazy(() => import('@/components/incentives/UserBadgesCard').then(m => ({ default: m.UserBadgesCard })));
const SalesIncentiveDashboard = lazy(() => import('@/components/incentives/SalesIncentiveDashboard'));
const IncentiveApprovalQueue = lazy(() => import('@/components/incentives/IncentiveApprovalQueue'));
const TargetManager = lazy(() => import('@/components/incentives/TargetManager'));
const IncentivePlanBuilder = lazy(() => import('@/components/incentives/IncentivePlanBuilder'));
const IncentiveTrackingDashboard = lazy(() => import('@/components/incentives/IncentiveTrackingDashboard'));
const TeamIncentiveEngine = lazy(() => import('@/components/incentives/TeamIncentiveEngine'));
const AIBonusPanel = lazy(() => import('@/components/incentives/AIBonusPanel'));
const SalesStreakTracker = lazy(() => import('@/components/incentives/SalesStreakTracker'));
const RevenueForecastWidget = lazy(() => import('@/components/incentives/RevenueForecastWidget'));
const RevenueVsIncentiveReport = lazy(() => import('@/components/incentives/RevenueVsIncentiveReport'));
const BranchPerformanceComparison = lazy(() => import('@/components/incentives/BranchPerformanceComparison'));
const IncentiveSimulator = lazy(() => import('@/components/incentives/IncentiveSimulator'));
const IncentiveExport = lazy(() => import('@/components/incentives/IncentiveExport'));
const IncentiveDistributionView = lazy(() => import('@/components/incentives/IncentiveDistributionView'));
const PenaltyManager = lazy(() => import('@/components/incentives/PenaltyManager'));

const TabSkeleton = () => (
  <div className="space-y-4">
    <Skeleton className="h-8 w-48" />
    <div className="grid gap-4 md:grid-cols-2">
      <Skeleton className="h-64" />
      <Skeleton className="h-64" />
    </div>
  </div>
);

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
  const [activeTab, setActiveTab] = useState('my-incentives');
  const { role } = useAuth();
  const isAdmin = role === 'admin';
  const isBranchManager = role === 'branch_manager';
  const isSalesManager = (role as string) === 'sales_manager';
  const isSalesExecutive = role === 'sales_executive';
  const isDigitalMarketing = role === 'digital_marketing';
  const isManager = isAdmin || isBranchManager || isSalesManager;
  
  const { teams, teamRecords, isLoading: teamsLoading } = useTeamIncentives();
  const { periodRecords, isLoading: periodLoading } = usePeriodIncentives();
  const { isFeatureEnabled, isLoading: gamificationLoading } = useGamification();
  const { calculations, getPendingApprovalsCount, isLoading: advancedLoading } = useAdvancedIncentives();
  const { users, isLoading: usersLoading } = useUsers();

  const summaryLoading = teamsLoading || periodLoading || advancedLoading;
  const pendingApprovals = getPendingApprovalsCount();

  const { totalTeamIncentives, totalPeriodIncentives } = useMemo(() => {
    const teamTotal = teamRecords.reduce((sum, r) => sum + r.total_incentive, 0);
    const periodTotal = periodRecords.reduce((sum, r) => sum + r.incentive_amount, 0);
    
    return {
      totalTeamIncentives: teamTotal,
      totalPeriodIncentives: periodTotal,
    };
  }, [teamRecords, periodRecords]);

  const historyRecords = useMemo(() => {
    // Combine team records, period records, AND enterprise calculations
    const enterpriseCalcs = calculations.map(c => ({
      id: c.id,
      type: 'Enterprise' as const,
      period_start: c.period_start,
      period_end: c.period_end,
      amount: c.total_incentive,
      status: c.status,
      created_at: c.created_at,
    }));
    const teamMapped = teamRecords.map(r => ({
      id: r.id,
      type: 'Team Bonus' as const,
      period_start: r.period_start,
      period_end: r.period_end,
      amount: r.total_incentive,
      status: r.payout_status,
      created_at: r.created_at,
    }));
    const periodMapped = periodRecords.map(r => ({
      id: r.id,
      type: 'Period Bonus' as const,
      period_start: r.period_start,
      period_end: r.period_end,
      amount: r.incentive_amount,
      status: r.payout_status,
      created_at: r.created_at,
    }));
    return [...enterpriseCalcs, ...teamMapped, ...periodMapped]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 20);
  }, [teamRecords, periodRecords, calculations]);

  return (
    <MainLayout allowedRoles={['admin', 'sales_executive', 'sales_manager', 'branch_manager', 'digital_marketing', 'founder']}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Incentives & Rewards</h1>
            <p className="text-muted-foreground">
              Track performance, incentives, and team achievements
            </p>
          </div>
          {(isAdmin || isBranchManager) && (
            <Link to="/settings">
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4 mr-2" />
                Manage Settings
              </Button>
            </Link>
          )}
        </div>

        {/* Summary Cards */}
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

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Calculations</CardTitle>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{calculations.length}</div>
                  <p className="text-xs text-muted-foreground">total records</p>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="my-incentives" className="flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              My Incentives
            </TabsTrigger>
            <TabsTrigger value="targets" className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              Targets
            </TabsTrigger>
            <TabsTrigger value="simulator" className="flex items-center gap-2">
              <Calculator className="h-4 w-4" />
              Simulator
            </TabsTrigger>
            {isManager && (
              <>
                <TabsTrigger value="plans" className="flex items-center gap-2">
                  <Layers className="h-4 w-4" />
                  Plans & Slabs
                </TabsTrigger>
                <TabsTrigger value="tracking" className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  Tracking
                </TabsTrigger>
                <TabsTrigger value="team-engine" className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Team Engine
                </TabsTrigger>
                <TabsTrigger value="ai-bonus" className="flex items-center gap-2">
                  <Brain className="h-4 w-4" />
                  AI Bonus
                </TabsTrigger>
                <TabsTrigger value="approvals" className="flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4" />
                  Approvals
                  {pendingApprovals > 0 && (
                    <Badge variant="destructive" className="ml-1 h-5 px-1.5">{pendingApprovals}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="streaks" className="flex items-center gap-2">
                  <Flame className="h-4 w-4" />
                  Streaks
                </TabsTrigger>
                <TabsTrigger value="forecast" className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Forecast
                </TabsTrigger>
                <TabsTrigger value="rev-vs-inc" className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Rev vs Inc
                </TabsTrigger>
                <TabsTrigger value="branches" className="flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  Branches
                </TabsTrigger>
                <TabsTrigger value="export" className="flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4" />
                  Export
                </TabsTrigger>
                <TabsTrigger value="distribution" className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Distribution
                </TabsTrigger>
                <TabsTrigger value="penalties" className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4" />
                  Penalties
                </TabsTrigger>
              </>
            )}
            <TabsTrigger value="leaderboards" className="flex items-center gap-2">
              <Trophy className="h-4 w-4" />
              Leaderboards
            </TabsTrigger>
            <TabsTrigger value="badges" className="flex items-center gap-2">
              <Medal className="h-4 w-4" />
              Badges
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              History
            </TabsTrigger>
          </TabsList>

          {/* My Incentives Tab */}
          <TabsContent value="my-incentives">
            <Suspense fallback={<TabSkeleton />}>
              <SalesIncentiveDashboard />
            </Suspense>
          </TabsContent>

          {/* Targets Tab */}
          <TabsContent value="targets">
            <Suspense fallback={<TabSkeleton />}>
              <TargetManager />
            </Suspense>
          </TabsContent>

          {/* Simulator Tab */}
          <TabsContent value="simulator">
            <Suspense fallback={<TabSkeleton />}>
              <IncentiveSimulator />
            </Suspense>
          </TabsContent>

          {/* Enterprise Engine Tabs - Manager/Admin only */}
          {isManager && (
            <>
              <TabsContent value="plans">
                <Suspense fallback={<TabSkeleton />}>
                  <IncentivePlanBuilder />
                </Suspense>
              </TabsContent>

              <TabsContent value="tracking">
                <Suspense fallback={<TabSkeleton />}>
                  <IncentiveTrackingDashboard />
                </Suspense>
              </TabsContent>

              <TabsContent value="team-engine">
                <Suspense fallback={<TabSkeleton />}>
                  <TeamIncentiveEngine />
                </Suspense>
              </TabsContent>

              <TabsContent value="ai-bonus">
                <Suspense fallback={<TabSkeleton />}>
                  <AIBonusPanel />
                </Suspense>
              </TabsContent>

              <TabsContent value="approvals">
                <Suspense fallback={<TabSkeleton />}>
                  <IncentiveApprovalQueue />
                </Suspense>
              </TabsContent>

              <TabsContent value="streaks">
                <Suspense fallback={<TabSkeleton />}>
                  <SalesStreakTracker />
                </Suspense>
              </TabsContent>

              <TabsContent value="forecast">
                <Suspense fallback={<TabSkeleton />}>
                  <RevenueForecastWidget />
                </Suspense>
              </TabsContent>

              <TabsContent value="rev-vs-inc">
                <Suspense fallback={<TabSkeleton />}>
                  <RevenueVsIncentiveReport />
                </Suspense>
              </TabsContent>

              <TabsContent value="branches">
                <Suspense fallback={<TabSkeleton />}>
                  <BranchPerformanceComparison />
                </Suspense>
              </TabsContent>

              <TabsContent value="export">
                <Suspense fallback={<TabSkeleton />}>
                  <IncentiveExport />
                </Suspense>
              </TabsContent>

              <TabsContent value="distribution">
                <Suspense fallback={<TabSkeleton />}>
                  <IncentiveDistributionView />
                </Suspense>
              </TabsContent>

              <TabsContent value="penalties">
                <Suspense fallback={<TabSkeleton />}>
                  <PenaltyManager />
                </Suspense>
              </TabsContent>
            </>
          )}

          {/* Leaderboards Tab */}
          <TabsContent value="leaderboards">
            <Suspense fallback={<TabSkeleton />}>
              <Leaderboards />
            </Suspense>
          </TabsContent>

          {/* Badges Tab */}
          <TabsContent value="badges">
            <Suspense fallback={<TabSkeleton />}>
              <UserBadgesCard />
            </Suspense>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle>Incentive Payout History</CardTitle>
                <CardDescription>Recent incentive calculations and payouts (last 20)</CardDescription>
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
                    {historyRecords.map(record => (
                      <TableRow key={record.id}>
                        <TableCell>{record.type}</TableCell>
                        <TableCell>
                          {new Date(record.period_start).toLocaleDateString()} - {new Date(record.period_end).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="font-medium">{formatCurrency(record.amount)}</TableCell>
                        <TableCell>
                          <Badge variant={record.status === 'paid' || record.status === 'admin_approved' ? 'default' : record.status === 'approved' || record.status === 'branch_approved' ? 'secondary' : record.status === 'rejected' ? 'destructive' : 'outline'}>
                            {record.status.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {new Date(record.created_at).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                    {historyRecords.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                          No incentive records yet. Close deals to start earning!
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
