import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Loader2, Users, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTeamPerformance, PerformanceStatus, TeamPerformanceRow } from '@/hooks/useTeamPerformance';
import { formatCurrency } from '@/lib/formatters';

const STATUS_META: Record<PerformanceStatus, { label: string; cls: string }> = {
  achieved:    { label: 'Achieved',    cls: 'bg-success/15 text-success border-success/30' },
  in_progress: { label: 'In Progress', cls: 'bg-warning/15 text-warning border-warning/30' },
  at_risk:     { label: 'At Risk',     cls: 'bg-yellow-500/15 text-yellow-600 border-yellow-500/30' },
  not_met:     { label: 'Not Met',     cls: 'bg-destructive/15 text-destructive border-destructive/30' },
  no_target:   { label: 'No Target',   cls: 'bg-muted text-muted-foreground border-border' },
};

const Row: React.FC<{ row: TeamPerformanceRow }> = ({ row }) => {
  const meta = STATUS_META[row.status];
  return (
    <TableRow>
      <TableCell className="font-medium text-sm">{row.name || '—'}</TableCell>
      <TableCell className="text-right tabular-nums">
        <div className="text-sm">{row.today_deals}</div>
        <div className="text-[10px] text-muted-foreground">{formatCurrency(Number(row.today_revenue))}</div>
      </TableCell>
      <TableCell className="text-right tabular-nums text-sm">{row.monthly_deals}</TableCell>
      <TableCell className="text-right tabular-nums text-sm font-medium">
        {formatCurrency(Number(row.monthly_revenue))}
      </TableCell>
      <TableCell className="text-right tabular-nums text-sm">
        {row.target_value !== null && row.target_value > 0
          ? formatCurrency(Number(row.target_value))
          : <span className="text-xs text-muted-foreground">—</span>}
      </TableCell>
      <TableCell className="text-right min-w-[140px]">
        {row.achievement_percent !== null ? (
          <div className="space-y-1">
            <div className="text-xs font-medium tabular-nums">{Number(row.achievement_percent).toFixed(1)}%</div>
            <Progress value={Math.min(Number(row.achievement_percent), 100)} className="h-1.5" />
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell className="text-right">
        <Badge variant="outline" className={meta.cls}>{meta.label}</Badge>
      </TableCell>
    </TableRow>
  );
};

const TeamPerformanceTable: React.FC = () => {
  const { data = [], isLoading, isFetching, refetch, dataUpdatedAt } = useTeamPerformance();

  return (
    <Card className="border-border/60">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4" />
            Team Performance — Live
          </CardTitle>
          <CardDescription>
            Auto-refresh every 30s · Last updated {dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString() : '—'}
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="h-7 text-xs"
        >
          <RefreshCw className={`h-3 w-3 mr-1 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">User</TableHead>
                  <TableHead className="text-xs text-right">Today</TableHead>
                  <TableHead className="text-xs text-right">MTD Deals</TableHead>
                  <TableHead className="text-xs text-right">MTD Revenue</TableHead>
                  <TableHead className="text-xs text-right">Target</TableHead>
                  <TableHead className="text-xs text-right">Achievement</TableHead>
                  <TableHead className="text-xs text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map(r => <Row key={r.user_id} row={r} />)}
                {data.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground text-xs">
                      No performance data yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TeamPerformanceTable;
