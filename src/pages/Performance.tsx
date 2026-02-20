import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { usePerformance, useMyPerformance } from '@/hooks/usePerformance';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import StatusBadge from '@/components/common/StatusBadge';
import { formatCurrency } from '@/lib/formatters';
import { Loader2, TrendingUp, Target, DollarSign, Award, Calendar } from 'lucide-react';
import { DAILY_TARGET } from '@/types/crm';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// ─── My Performance view (non-admin) ─────────────────────────────────────────
const MyPerformanceView: React.FC = () => {
  const { myPerformance, isLoading } = useMyPerformance();

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!myPerformance) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        No performance data available yet.
      </div>
    );
  }

  const cards = [
    {
      title: "Today's Deals",
      value: myPerformance.dealsToday,
      icon: TrendingUp,
      sub: `Daily target: ${DAILY_TARGET}`,
    },
    {
      title: "Today's Revenue",
      value: formatCurrency(myPerformance.revenueToday),
      icon: DollarSign,
      sub: myPerformance.targetMet ? 'Target met ✓' : 'Target not met',
    },
    {
      title: 'Monthly Deals',
      value: myPerformance.monthlyDeals,
      icon: Calendar,
      sub: 'This month',
    },
    {
      title: 'Monthly Revenue',
      value: formatCurrency(myPerformance.monthlyRevenue),
      icon: Target,
      sub: 'This month',
    },
    {
      title: 'Monthly Incentive',
      value: formatCurrency(myPerformance.monthlyIncentive),
      icon: Award,
      sub: 'Earned this month',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Daily target status banner */}
      <div
        className={`rounded-xl p-4 flex items-center gap-3 border ${
          myPerformance.targetMet
            ? 'bg-success/10 border-success/30 text-success'
            : 'bg-warning/10 border-warning/30 text-warning'
        }`}
      >
        <Target className="w-5 h-5 flex-shrink-0" />
        <span className="font-medium">
          {myPerformance.targetMet
            ? `🎉 Daily target met! You closed ${myPerformance.dealsToday} deal(s) today.`
            : `Daily target: ${myPerformance.dealsToday}/${DAILY_TARGET} deals closed today.`}
        </span>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.title}
              </CardTitle>
              <card.icon className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
              <p className="text-xs text-muted-foreground mt-1">{card.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

// ─── Admin full-team view ─────────────────────────────────────────────────────
const AdminPerformanceView: React.FC = () => {
  const { performanceData, isLoading } = usePerformance();

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="bg-card border rounded-xl overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="table-header">Sales Executive</TableHead>
            <TableHead className="table-header">Today's Deals</TableHead>
            <TableHead className="table-header">Today's Revenue</TableHead>
            <TableHead className="table-header">Target ({DAILY_TARGET})</TableHead>
            <TableHead className="table-header">Monthly Deals</TableHead>
            <TableHead className="table-header">Monthly Revenue</TableHead>
            <TableHead className="table-header">Incentive</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {performanceData.map((perf) => (
            <TableRow key={perf.salesExecutiveId}>
              <TableCell className="font-medium">{perf.salesExecutiveName}</TableCell>
              <TableCell>{perf.dealsToday}</TableCell>
              <TableCell>{formatCurrency(perf.revenueToday)}</TableCell>
              <TableCell>
                <StatusBadge
                  status={perf.targetMet ? 'Met' : 'Not Met'}
                  variant={perf.targetMet ? 'success' : 'warning'}
                />
              </TableCell>
              <TableCell>{perf.monthlyDeals}</TableCell>
              <TableCell>{formatCurrency(perf.monthlyRevenue)}</TableCell>
              <TableCell className="font-semibold text-success">
                {formatCurrency(perf.monthlyIncentive)}
              </TableCell>
            </TableRow>
          ))}
          {performanceData.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                No performance data yet.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────
const Performance: React.FC = () => {
  const { role } = useAuth();
  const isAdmin = role === 'admin';

  return (
    <MainLayout allowedRoles={['admin', 'sales_executive', 'branch_manager']}>
      <div className="mb-6">
        <h1 className="page-header">Performance</h1>
        <p className="page-subtitle">
          {isAdmin ? 'Full team performance overview' : 'Your personal performance & targets'}
        </p>
      </div>

      {isAdmin ? <AdminPerformanceView /> : <MyPerformanceView />}
    </MainLayout>
  );
};

export default Performance;
