import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { History, CalendarIcon, Trophy, Activity, Lock, Medal } from 'lucide-react';
import { format, startOfMonth, subMonths } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { usePerformanceHistory, usePerformanceHistoryMonths } from '@/hooks/usePerformanceHistory';
import type { PerformanceStatus } from '@/hooks/useTeamPerformance';
import { formatCurrency } from '@/lib/formatters';
import { cn } from '@/lib/utils';

type Variant = 'leaderboard' | 'forecast';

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

const MANAGER_ROLES = ['admin', 'tenant_admin', 'founder', 'branch_manager'];

interface Props {
  variant: Variant;
}

const PerformanceHistoryPanel: React.FC<Props> = ({ variant }) => {
  const { roles, role } = useAuth();
  const isManager = useMemo(() => {
    const all = roles?.length ? roles : (role ? [role] : []);
    return all.some(r => MANAGER_ROLES.includes(r as string));
  }, [roles, role]);

  const [selected, setSelected] = useState<Date>(() => startOfMonth(subMonths(new Date(), 1)));
  const { data: months = [], isLoading: monthsLoading } = usePerformanceHistoryMonths();
  const { data: rows = [], isLoading } = usePerformanceHistory(isManager ? selected : null);

  if (!isManager) {
    return (
      <Card className="border-border/60">
        <CardContent className="p-12 text-center text-sm text-muted-foreground space-y-2">
          <Lock className="h-8 w-8 mx-auto text-muted-foreground/50" />
          <p className="font-medium text-foreground">Admin access required</p>
          <p className="text-xs">Performance history is available to admins, tenant admins, founders and branch managers.</p>
        </CardContent>
      </Card>
    );
  }

  const Icon = variant === 'leaderboard' ? Trophy : Activity;
  const title = variant === 'leaderboard' ? 'Leaderboard History' : 'Forecast History';
  const description = variant === 'leaderboard'
    ? 'Past month rankings — revenue, target, and achievement.'
    : 'Past month outlook — final revenue vs target, with gap analysis.';

  const monthOptions = months.length ? months : [startOfMonth(subMonths(new Date(), 1))];
  const summary = useMemo(() => {
    const totalRevenue = rows.reduce((s, r) => s + Number(r.monthly_revenue || 0), 0);
    const totalTarget = rows.reduce((s, r) => s + Number(r.target_value || 0), 0);
    const achv = totalTarget > 0 ? (totalRevenue / totalTarget) * 100 : 0;
    return { totalRevenue, totalTarget, achv, gap: Math.max(totalTarget - totalRevenue, 0) };
  }, [rows]);

  return (
    <div className="space-y-4">
      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Icon className="h-4 w-4" />
                {title}
                <Badge variant="outline" className="ml-1 text-[10px] gap-1">
                  <History className="h-3 w-3" />Historical
                </Badge>
              </CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={format(selected, 'yyyy-MM-dd')}
                onValueChange={(v) => setSelected(new Date(v))}
                disabled={monthsLoading}
              >
                <SelectTrigger className="h-9 w-[180px] text-xs">
                  <SelectValue placeholder="Pick month" />
                </SelectTrigger>
                <SelectContent>
                  {monthOptions.map(m => (
                    <SelectItem key={m.toISOString()} value={format(m, 'yyyy-MM-dd')}>
                      {format(m, 'MMMM yyyy')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-9 gap-1.5">
                    <CalendarIcon className="h-3.5 w-3.5" /> Pick date
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    mode="single"
                    selected={selected}
                    onSelect={(d) => d && setSelected(startOfMonth(d))}
                    disabled={(date) => date > new Date()}
                    initialFocus
                    className={cn('p-3 pointer-events-auto')}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <SummaryTile label="Period" value={format(selected, 'MMM yyyy')} />
            <SummaryTile label="Total Revenue" value={formatCurrency(summary.totalRevenue)} cls="text-success" />
            <SummaryTile label="Total Target" value={summary.totalTarget > 0 ? formatCurrency(summary.totalTarget) : '—'} />
            <SummaryTile
              label="Achievement"
              value={summary.totalTarget > 0 ? `${summary.achv.toFixed(1)}%` : '—'}
              cls={summary.achv >= 100 ? 'text-success' : summary.achv >= 50 ? 'text-warning' : 'text-destructive'}
              sub={summary.gap > 0 ? `Gap ${formatCurrency(summary.gap)}` : (summary.totalTarget > 0 ? 'Hit target ✓' : undefined)}
            />
          </div>

          {isLoading ? (
            <div className="text-center py-8 text-sm text-muted-foreground">Loading…</div>
          ) : variant === 'leaderboard' ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs w-12">Rank</TableHead>
                  <TableHead className="text-xs">User</TableHead>
                  <TableHead className="text-xs text-right">Deals</TableHead>
                  <TableHead className="text-xs text-right">Revenue</TableHead>
                  <TableHead className="text-xs text-right">Target</TableHead>
                  <TableHead className="text-xs text-right min-w-[160px]">Achievement %</TableHead>
                  <TableHead className="text-xs text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(r => {
                  const hasTarget = r.target_value && Number(r.target_value) > 0;
                  const isPodium = hasTarget && r.rank <= 3;
                  return (
                    <TableRow key={r.user_id} className={cn(isPodium && 'bg-primary/5')}>
                      <TableCell className="text-sm font-bold tabular-nums">
                        {isPodium ? (
                          <span className={r.rank === 1 ? 'text-amber-500' : r.rank === 2 ? 'text-slate-400' : 'text-orange-700'}>
                            <Medal className="inline h-4 w-4 mr-0.5" />{r.rank}
                          </span>
                        ) : r.rank}
                      </TableCell>
                      <TableCell className="font-medium text-sm">{r.name || '—'}</TableCell>
                      <TableCell className="text-right tabular-nums text-sm">{Number(r.monthly_deals) || 0}</TableCell>
                      <TableCell className="text-right tabular-nums text-sm">{formatCurrency(Number(r.monthly_revenue) || 0)}</TableCell>
                      <TableCell className="text-right tabular-nums text-sm">
                        {hasTarget ? formatCurrency(Number(r.target_value)) : <span className="text-xs text-muted-foreground">—</span>}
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
                {rows.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground text-xs">No data for this period.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">User</TableHead>
                  <TableHead className="text-xs text-right">Final Revenue</TableHead>
                  <TableHead className="text-xs text-right">Target</TableHead>
                  <TableHead className="text-xs text-right">Achievement</TableHead>
                  <TableHead className="text-xs text-right">Gap</TableHead>
                  <TableHead className="text-xs text-right">Outcome</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(r => {
                  const target = Number(r.target_value || 0);
                  const revenue = Number(r.monthly_revenue || 0);
                  const gap = target > 0 ? Math.max(target - revenue, 0) : 0;
                  const hit = target > 0 ? revenue >= target : null;
                  return (
                    <TableRow key={r.user_id}>
                      <TableCell className="font-medium text-sm">{r.name || '—'}</TableCell>
                      <TableCell className="text-right tabular-nums text-sm">{formatCurrency(revenue)}</TableCell>
                      <TableCell className="text-right tabular-nums text-sm">
                        {target > 0 ? formatCurrency(target) : <span className="text-xs text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-sm font-medium">
                        {target > 0 ? `${Number(r.achievement_percent || 0).toFixed(1)}%` : '—'}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-sm">
                        {target > 0 ? (
                          gap > 0 ? <span className="text-warning">{formatCurrency(gap)}</span> : <span className="text-success">✓</span>
                        ) : <span className="text-xs text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell className="text-right">
                        {hit === null ? (
                          <Badge variant="outline" className="text-muted-foreground">No Target</Badge>
                        ) : hit ? (
                          <Badge variant="outline" className="bg-success/15 text-success border-success/30">Hit Target</Badge>
                        ) : (
                          <Badge variant="outline" className="bg-warning/15 text-warning border-warning/30">Missed</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {rows.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground text-xs">No data for this period.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

const SummaryTile: React.FC<{ label: string; value: string; sub?: string; cls?: string }> = ({ label, value, sub, cls }) => (
  <Card className="border-border/60">
    <CardContent className="p-3">
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
      <p className={cn('text-lg font-bold tabular-nums', cls)}>{value}</p>
      {sub && <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
    </CardContent>
  </Card>
);

export default PerformanceHistoryPanel;
