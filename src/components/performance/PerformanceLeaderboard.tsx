import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Trophy, Medal } from 'lucide-react';
import { useTeamPerformance, PerformanceStatus } from '@/hooks/useTeamPerformance';
import { formatCurrency } from '@/lib/formatters';

const STATUS_CLS: Record<PerformanceStatus, string> = {
  achieved: 'bg-success/15 text-success border-success/30',
  in_progress: 'bg-warning/15 text-warning border-warning/30',
  not_met: 'bg-destructive/15 text-destructive border-destructive/30',
  no_target: 'bg-muted text-muted-foreground border-border',
};

const STATUS_LABEL: Record<PerformanceStatus, string> = {
  achieved: 'Achieved',
  in_progress: 'In Progress',
  not_met: 'Not Met',
  no_target: 'No Target',
};

const PerformanceLeaderboard: React.FC = () => {
  const { data = [], isLoading } = useTeamPerformance();

  // Single source of truth: rank strictly by Achievement % (same engine as Targets & Dashboard).
  // Tie-breaker: monthly_revenue desc. Users with no target are ranked last.
  const ranked = useMemo(() => {
    const sorted = [...data].sort((a, b) => {
      const aHas = a.target_value && Number(a.target_value) > 0;
      const bHas = b.target_value && Number(b.target_value) > 0;
      if (aHas && !bHas) return -1;
      if (!aHas && bHas) return 1;
      const aP = a.achievement_percent ?? -1;
      const bP = b.achievement_percent ?? -1;
      if (bP !== aP) return bP - aP;
      return Number(b.monthly_revenue) - Number(a.monthly_revenue);
    });
    return sorted.map((r, i) => ({ ...r, rank: i + 1 }));
  }, [data]);

  return (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Trophy className="h-4 w-4" />
          Leaderboard
        </CardTitle>
        <CardDescription>
          Ranked by target achievement (revenue ÷ target). Same engine as Targets & Dashboard for the current month.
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
                <TableHead className="text-xs text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ranked.map(r => {
                const hasTarget = r.target_value && Number(r.target_value) > 0;
                const revenue = Number(r.monthly_revenue) || 0;
                return (
                  <TableRow key={r.user_id}>
                    <TableCell className="text-sm font-bold tabular-nums">
                      {r.rank <= 3 && hasTarget ? (
                        <span className={
                          r.rank === 1 ? 'text-amber-500' :
                          r.rank === 2 ? 'text-slate-400' : 'text-orange-700'
                        }>
                          <Medal className="inline h-4 w-4 mr-0.5" />{r.rank}
                        </span>
                      ) : r.rank}
                    </TableCell>
                    <TableCell className="font-medium text-sm">{r.name || '—'}</TableCell>
                    <TableCell className="text-right tabular-nums text-sm">{formatCurrency(revenue)}</TableCell>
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
                    <TableCell className="text-right">
                      <Badge variant="outline" className={STATUS_CLS[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
              {ranked.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground text-xs">No data.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default PerformanceLeaderboard;
