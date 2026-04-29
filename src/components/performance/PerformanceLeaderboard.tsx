import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Trophy, Medal, History } from 'lucide-react';
import { useTeamPerformance, PerformanceStatus } from '@/hooks/useTeamPerformance';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import PerformanceHistoryPanel from './PerformanceHistoryPanel';

const MANAGER_ROLES = ['admin', 'tenant_admin', 'founder', 'branch_manager'];

const STATUS_CLS: Record<PerformanceStatus, string> = {
  achieved:    'bg-success/15 text-success border-success/30',
  in_progress: 'bg-warning/15 text-warning border-warning/30',
  at_risk:     'bg-yellow-500/15 text-yellow-600 border-yellow-500/30',
  not_met:     'bg-destructive/15 text-destructive border-destructive/30',
  no_target:   'bg-muted text-muted-foreground border-border',
};

const STATUS_LABEL: Record<PerformanceStatus, string> = {
  achieved: 'Achieved',
  in_progress: 'In Progress',
  at_risk: 'At Risk',
  not_met: 'Not Met',
  no_target: 'No Target',
};

const PerformanceLeaderboard: React.FC = () => {
  const { data = [], isLoading } = useTeamPerformance();
  const { roles, role } = useAuth();
  const isManager = useMemo(() => {
    const all = roles?.length ? roles : (role ? [role] : []);
    return all.some(r => MANAGER_ROLES.includes(r as string));
  }, [roles, role]);

  const current = (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Trophy className="h-4 w-4" />
          Leaderboard
        </CardTitle>
        <CardDescription>
          Ranked by target achievement (revenue ÷ target). Powered by the unified Performance Engine — same source of truth as Targets, Dashboard & Forecast.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8 text-sm text-muted-foreground">Loading…</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs w-12">Rank</TableHead>
                <TableHead className="text-xs">User</TableHead>
                <TableHead className="text-xs text-right">Revenue (MTD)</TableHead>
                <TableHead className="text-xs text-right">Target</TableHead>
                <TableHead className="text-xs text-right min-w-[160px]">Achievement %</TableHead>
                <TableHead className="text-xs text-right">Forecast (EOM)</TableHead>
                <TableHead className="text-xs text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map(r => {
                const hasTarget = r.target_value && Number(r.target_value) > 0;
                const isPodium = hasTarget && r.rank <= 3;
                return (
                  <TableRow
                    key={r.user_id}
                    className={cn(isPodium && 'bg-primary/5 hover:bg-primary/10')}
                  >
                    <TableCell className="text-sm font-bold tabular-nums">
                      {isPodium ? (
                        <span className={
                          r.rank === 1 ? 'text-amber-500' :
                          r.rank === 2 ? 'text-slate-400' : 'text-orange-700'
                        }>
                          <Medal className="inline h-4 w-4 mr-0.5" />{r.rank}
                        </span>
                      ) : r.rank}
                    </TableCell>
                    <TableCell className="font-medium text-sm">{r.name || '—'}</TableCell>
                    <TableCell className="text-right tabular-nums text-sm">{formatCurrency(Number(r.monthly_revenue) || 0)}</TableCell>
                    <TableCell className="text-right tabular-nums text-sm">
                      {hasTarget ? formatCurrency(Number(r.target_value)) : <span className="text-xs text-muted-foreground">No Target</span>}
                    </TableCell>
                    <TableCell className="text-right">
                      {hasTarget && r.achievement_percent !== null ? (
                        <div className="space-y-1">
                          <div className="text-xs font-medium tabular-nums">{Number(r.achievement_percent).toFixed(1)}%</div>
                          <Progress value={Math.min(Number(r.achievement_percent), 100)} className="h-1.5" />
                        </div>
                      ) : <span className="text-xs text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-sm">
                      <div>{formatCurrency(Number(r.forecast_revenue) || 0)}</div>
                      {r.forecast_percent !== null && (
                        <div className="text-[10px] text-muted-foreground">{Number(r.forecast_percent).toFixed(0)}% of target</div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="outline" className={STATUS_CLS[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
              {data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground text-xs">No data.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );

  if (!isManager) return current;

  return (
    <Tabs defaultValue="current" className="space-y-3">
      <TabsList>
        <TabsTrigger value="current" className="gap-1.5"><Trophy className="h-3.5 w-3.5" />Current</TabsTrigger>
        <TabsTrigger value="history" className="gap-1.5"><History className="h-3.5 w-3.5" />History</TabsTrigger>
      </TabsList>
      <TabsContent value="current">{current}</TabsContent>
      <TabsContent value="history"><PerformanceHistoryPanel variant="leaderboard" /></TabsContent>
    </Tabs>
  );
};

export default PerformanceLeaderboard;
