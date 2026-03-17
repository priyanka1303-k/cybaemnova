import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAdvancedIncentives } from '@/hooks/useAdvancedIncentives';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';
import { 
  Target, TrendingUp, DollarSign, Clock, CheckCircle, 
  XCircle, AlertCircle, Loader2, Calendar
} from 'lucide-react';
import { IncentiveWalletCard } from './IncentiveWalletCard';

const STATUS_CONFIG: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive'; icon: React.ElementType }> = {
  pending: { label: 'Pending', variant: 'outline', icon: Clock },
  calculated: { label: 'Calculated', variant: 'secondary', icon: AlertCircle },
  branch_approved: { label: 'Branch Approved', variant: 'secondary', icon: CheckCircle },
  admin_approved: { label: 'Approved', variant: 'default', icon: CheckCircle },
  rejected: { label: 'Rejected', variant: 'destructive', icon: XCircle },
  paid: { label: 'Paid', variant: 'default', icon: DollarSign },
};

export const SalesIncentiveDashboard: React.FC = () => {
  const { user } = useAuth();
  const { 
    calculations, 
    userSummary, 
    plans, 
    userAssignments, 
    getUserPlan,
    calculateEstimatedIncentive,
    isLoading,
    summaryLoading 
  } = useAdvancedIncentives();

  // Get current user's plan
  const currentPlan = useMemo(() => {
    if (!user?.id) return null;
    return getUserPlan(user.id);
  }, [user?.id, getUserPlan]);

  // Get user's calculations
  const userCalculations = useMemo(() => {
    if (!user?.id) return [];
    return calculations.filter(c => c.user_id === user.id);
  }, [user?.id, calculations]);

  // Calculate current period stats
  const currentPeriodStats = useMemo(() => {
    const now = new Date();
    const currentMonth = now.toISOString().slice(0, 7);
    const monthCalcs = userCalculations.filter(c => c.period_start.startsWith(currentMonth) && c.period_type === 'monthly');
    
    const totalEarned = monthCalcs.reduce((sum, c) => sum + c.total_incentive, 0);
    const pendingCount = monthCalcs.filter(c => !['admin_approved', 'paid'].includes(c.status)).length;
    const achievementPct = monthCalcs.length > 0 
      ? monthCalcs.reduce((sum, c) => sum + c.achievement_percentage, 0) / monthCalcs.length 
      : 0;

    return { totalEarned, pendingCount, achievementPct, records: monthCalcs };
  }, [userCalculations]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Wallet Overview */}
      <IncentiveWalletCard />

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Plan</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{currentPlan?.plan_name || 'Not Assigned'}</div>
            <p className="text-xs text-muted-foreground">
              {currentPlan ? `${currentPlan.incentive_type} - ${currentPlan.frequency}` : 'Contact admin to assign plan'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Month</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">
              {formatCurrency(userSummary?.total_incentive || currentPeriodStats.totalEarned)}
            </div>
            <p className="text-xs text-muted-foreground">
              {userSummary?.deals_count || currentPeriodStats.records.length} deals closed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Target Progress</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{currentPeriodStats.achievementPct.toFixed(0)}%</div>
            <Progress value={Math.min(currentPeriodStats.achievementPct, 100)} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approval</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{currentPeriodStats.pendingCount}</div>
            <p className="text-xs text-muted-foreground">Awaiting review</p>
          </CardContent>
        </Card>
      </div>

      {/* Incentive Estimator (if plan assigned) */}
      {currentPlan && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Incentive Estimator
            </CardTitle>
            <CardDescription>Based on your current plan: {currentPlan.plan_name}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="p-4 bg-muted/50 rounded-lg text-center">
                <p className="text-sm text-muted-foreground mb-1">Current Achievement</p>
                <p className="text-2xl font-bold">{formatCurrency(userSummary?.total_achieved || 0)}</p>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg text-center">
                <p className="text-sm text-muted-foreground mb-1">Target</p>
                <p className="text-2xl font-bold">{formatCurrency(userSummary?.total_target || 0)}</p>
              </div>
              <div className="p-4 bg-success/10 border border-success/20 rounded-lg text-center">
                <p className="text-sm text-success mb-1">Estimated Incentive</p>
                <p className="text-2xl font-bold text-success">
                  {formatCurrency(calculateEstimatedIncentive(userSummary?.total_achieved || 0, currentPlan))}
                </p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-4 text-center">
              * Estimate based on current achievement. Final amount may vary after approvals.
            </p>
          </CardContent>
        </Card>
      )}

      {/* History Table */}
      <Card>
        <CardHeader>
          <CardTitle>Incentive History</CardTitle>
          <CardDescription>Your incentive calculations and payouts</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Period</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Achieved</TableHead>
                <TableHead>Incentive</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {userCalculations.slice(0, 10).map(calc => {
                const statusConfig = STATUS_CONFIG[calc.status];
                const StatusIcon = statusConfig?.icon || Clock;
                
                return (
                  <TableRow key={calc.id}>
                    <TableCell>
                      <div className="font-medium">
                        {new Date(calc.period_start).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {new Date(calc.period_start).toLocaleDateString()} - {new Date(calc.period_end).toLocaleDateString()}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{calc.period_type}</Badge>
                    </TableCell>
                    <TableCell>{formatCurrency(calc.target_value)}</TableCell>
                    <TableCell>
                      <div>{formatCurrency(calc.achieved_value)}</div>
                      <p className="text-xs text-muted-foreground">{calc.achievement_percentage.toFixed(0)}%</p>
                    </TableCell>
                    <TableCell className="font-medium text-success">
                      {formatCurrency(calc.total_incentive)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusConfig?.variant || 'secondary'} className="flex items-center gap-1 w-fit">
                        <StatusIcon className="h-3 w-3" />
                        {statusConfig?.label || calc.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
              {userCalculations.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    No incentive records yet. Close deals to start earning!
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default SalesIncentiveDashboard;
