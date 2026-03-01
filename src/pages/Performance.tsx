import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { usePerformance, useMyPerformance } from '@/hooks/usePerformance';
import { usePerformanceHistory, CarryForwardInfo } from '@/hooks/usePerformanceHistory';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import StatusBadge from '@/components/common/StatusBadge';
import { formatCurrency } from '@/lib/formatters';
import { Loader2, TrendingUp, Target, DollarSign, Award, Calendar, AlertTriangle, ChevronDown, History } from 'lucide-react';
import { DAILY_TARGET } from '@/types/crm';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { subMonths, format } from 'date-fns';

// ─── Carry-Forward Banner ─────────────────────────────────────────────────────
const CarryForwardBanner: React.FC<{ info: CarryForwardInfo }> = ({ info }) => {
  if (!info.hasShortfall) return null;
  
  return (
    <div className="rounded-lg border border-warning/30 bg-warning/5 p-4 flex items-start gap-3">
      <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
      <div className="flex-1">
        <p className="text-sm font-semibold text-foreground">
          Previous Month Shortfall — {info.previousMonthLabel}
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Target: {formatCurrency(info.targetAmount)} · Achieved: {formatCurrency(info.achievedAmount)} · 
          <span className="text-warning font-medium"> Shortfall: {formatCurrency(info.shortfallAmount)}</span>
          {' '}({info.achievementPct}% achieved)
        </p>
      </div>
      <Badge variant="outline" className="border-warning/40 text-warning text-[10px]">
        {info.achievementPct}%
      </Badge>
    </div>
  );
};

// ─── Month Selector ───────────────────────────────────────────────────────────
const MonthSelector: React.FC<{ value: string; onChange: (v: string) => void }> = ({ value, onChange }) => {
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = subMonths(new Date(), i);
    return { value: format(d, 'yyyy-MM'), label: format(d, 'MMM yyyy') };
  });

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[160px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {months.map(m => (
          <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

// ─── My Performance view (non-admin) ─────────────────────────────────────────
const MyPerformanceView: React.FC = () => {
  const { myPerformance, isLoading } = useMyPerformance();
  const { carryForward, history, isLoading: historyLoading } = usePerformanceHistory();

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
  ];

  return (
    <div className="space-y-6">
      {/* Carry-forward reminder */}
      {carryForward && <CarryForwardBanner info={carryForward} />}

      {/* Daily target status banner */}
      <div
        className={`rounded-lg p-4 flex items-center gap-3 border ${
          myPerformance.targetMet
            ? 'bg-success/10 border-success/30 text-success'
            : 'bg-warning/10 border-warning/30 text-warning'
        }`}
      >
        <Target className="w-5 h-5 flex-shrink-0" />
        <span className="font-medium text-sm">
          {myPerformance.targetMet
            ? `🎉 Daily target met! You closed ${myPerformance.dealsToday} deal(s) today.`
            : `Daily target: ${myPerformance.dealsToday}/${DAILY_TARGET} deals closed today.`}
        </span>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <Card key={card.title} className="border-border/60">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.title}
              </CardTitle>
              <card.icon className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums">{card.value}</div>
              <p className="text-xs text-muted-foreground mt-1">{card.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Historical Performance */}
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="h-4 w-4" />
            Performance History
          </CardTitle>
          <CardDescription>Last 6 months performance summary</CardDescription>
        </CardHeader>
        <CardContent>
          {historyLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Month</TableHead>
                    <TableHead className="text-xs text-right">Deals</TableHead>
                    <TableHead className="text-xs text-right">Revenue</TableHead>
                    <TableHead className="text-xs text-right">Target</TableHead>
                    <TableHead className="text-xs text-right">Shortfall</TableHead>
                    <TableHead className="text-xs text-right">Achievement</TableHead>
                    <TableHead className="text-xs text-right">Incentive</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map(h => (
                    <TableRow key={h.month}>
                      <TableCell className="text-xs font-medium">{h.monthLabel}</TableCell>
                      <TableCell className="text-xs text-right tabular-nums">{h.deals}</TableCell>
                      <TableCell className="text-xs text-right tabular-nums">{formatCurrency(h.revenue)}</TableCell>
                      <TableCell className="text-xs text-right tabular-nums">{h.target > 0 ? formatCurrency(h.target) : '—'}</TableCell>
                      <TableCell className="text-xs text-right tabular-nums">
                        {h.shortfall > 0 ? (
                          <span className="text-warning">{formatCurrency(h.shortfall)}</span>
                        ) : h.target > 0 ? (
                          <span className="text-success">✓</span>
                        ) : '—'}
                      </TableCell>
                      <TableCell className="text-xs text-right">
                        {h.target > 0 ? (
                          <Badge variant={h.achievementPct >= 100 ? 'default' : 'secondary'} className="text-[10px]">
                            {h.achievementPct}%
                          </Badge>
                        ) : '—'}
                      </TableCell>
                      <TableCell className="text-xs text-right tabular-nums font-medium text-primary">
                        {h.incentiveEarned > 0 ? formatCurrency(h.incentiveEarned) : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                  {history.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground text-xs">
                        No historical data
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// ─── Admin full-team view ─────────────────────────────────────────────────────
const AdminPerformanceView: React.FC = () => {
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const { performanceData, isLoading } = usePerformance();
  const { history, isLoading: historyLoading } = usePerformanceHistory();

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Tabs defaultValue="current" className="space-y-4">
      <div className="flex items-center justify-between">
        <TabsList>
          <TabsTrigger value="current">Current Month</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="current">
        <div className="bg-card border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Sales Executive</TableHead>
                <TableHead className="text-xs text-right">Today's Deals</TableHead>
                <TableHead className="text-xs text-right">Today's Revenue</TableHead>
                <TableHead className="text-xs">Target ({DAILY_TARGET})</TableHead>
                <TableHead className="text-xs text-right">Monthly Deals</TableHead>
                <TableHead className="text-xs text-right">Monthly Revenue</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {performanceData.map((perf) => (
                <TableRow key={perf.salesExecutiveId}>
                  <TableCell className="font-medium text-sm">{perf.salesExecutiveName}</TableCell>
                  <TableCell className="text-right tabular-nums">{perf.dealsToday}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCurrency(perf.revenueToday)}</TableCell>
                  <TableCell>
                    <StatusBadge
                      status={perf.targetMet ? 'Met' : 'Not Met'}
                      variant={perf.targetMet ? 'success' : 'warning'}
                    />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{perf.monthlyDeals}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCurrency(perf.monthlyRevenue)}</TableCell>
                </TableRow>
              ))}
              {performanceData.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No performance data yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      <TabsContent value="history">
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <History className="h-4 w-4" />
              Team Performance History
            </CardTitle>
            <CardDescription>Aggregated team performance over the last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            {historyLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Month</TableHead>
                      <TableHead className="text-xs text-right">Total Deals</TableHead>
                      <TableHead className="text-xs text-right">Total Revenue</TableHead>
                      <TableHead className="text-xs text-right">Target</TableHead>
                      <TableHead className="text-xs text-right">Achievement</TableHead>
                      <TableHead className="text-xs text-right">Incentives Paid</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.map(h => (
                      <TableRow key={h.month}>
                        <TableCell className="text-xs font-medium">{h.monthLabel}</TableCell>
                        <TableCell className="text-xs text-right tabular-nums">{h.deals}</TableCell>
                        <TableCell className="text-xs text-right tabular-nums">{formatCurrency(h.revenue)}</TableCell>
                        <TableCell className="text-xs text-right tabular-nums">{h.target > 0 ? formatCurrency(h.target) : '—'}</TableCell>
                        <TableCell className="text-xs text-right">
                          {h.target > 0 ? (
                            <Badge variant={h.achievementPct >= 100 ? 'default' : 'secondary'} className="text-[10px]">
                              {h.achievementPct}%
                            </Badge>
                          ) : '—'}
                        </TableCell>
                        <TableCell className="text-xs text-right tabular-nums font-medium text-primary">
                          {h.incentiveEarned > 0 ? formatCurrency(h.incentiveEarned) : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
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
