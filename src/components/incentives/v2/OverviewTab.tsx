import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { DollarSign, Award, Clock, CheckCircle2, Target, RefreshCw, Trophy } from 'lucide-react';
import { useIncentivesV2 } from '@/hooks/useIncentivesV2';
import { useUsers } from '@/hooks/useUsers';
import { formatCurrency } from '@/lib/formatters';
import { KPI } from './KPI';
import StatusBadge from './StatusBadge';

const OverviewTab: React.FC = () => {
  const { records, recalculate, isAdminOrManager } = useIncentivesV2({ scope: 'all' });
  const { users } = useUsers();

  const totals = useMemo(() => {
    const t = { total: 0, earned: 0, pending: 0, paid: 0, target: 0, achieved: 0 };
    records.forEach((r) => {
      const inc = Number(r.incentive_amount ?? 0);
      const fin = Number(r.final_amount ?? r.incentive_amount ?? 0);
      t.total += inc;
      if (r.payout_status === 'paid') t.paid += fin;
      else if (r.payout_status === 'approved') t.earned += fin;
      else t.pending += inc;
      t.target += Number(r.target_value ?? 0);
      t.achieved += Number(r.achieved_value ?? 0);
    });
    return t;
  }, [records]);

  const achievementPct = totals.target > 0 ? Math.round((totals.achieved / totals.target) * 100) : 0;

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u.full_name || u.email])), [users]);

  const perUser = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; incentive: number }>();
    records.forEach((r) => {
      if (r.period_type !== 'monthly') return;
      const name = userMap.get(r.user_id) ?? 'Unknown';
      const cur = map.get(r.user_id) ?? { name, revenue: 0, incentive: 0 };
      cur.revenue += Number(r.achieved_value ?? 0);
      cur.incentive += Number(r.incentive_amount ?? 0);
      map.set(r.user_id, cur);
    });
    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);
  }, [records, userMap]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Overview</h2>
          <p className="text-sm text-muted-foreground">Live incentive position across the organisation</p>
        </div>
        {isAdminOrManager && (
          <Button size="sm" variant="outline" onClick={() => recalculate.mutate(undefined)} disabled={recalculate.isPending}>
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${recalculate.isPending ? 'animate-spin' : ''}`} />
            Recalculate All
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KPI label="Total Incentives" value={formatCurrency(totals.total)} icon={DollarSign} tone="info" />
        <KPI label="Earned (Approved)" value={formatCurrency(totals.earned)} icon={Award} tone="success" />
        <KPI label="Pending" value={formatCurrency(totals.pending)} icon={Clock} tone="warning" />
        <KPI label="Paid Out" value={formatCurrency(totals.paid)} icon={CheckCircle2} tone="success" />
        <KPI label="Target Achievement" value={`${achievementPct}%`} sub={`${formatCurrency(totals.achieved)} / ${formatCurrency(totals.target)}`} icon={Target} tone={achievementPct >= 100 ? 'success' : achievementPct >= 50 ? 'info' : 'warning'} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Revenue vs Incentive (top users this month)</CardTitle>
          </CardHeader>
          <CardContent>
            {perUser.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-sm text-muted-foreground">No data yet — run "Recalculate All".</div>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={perUser}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', fontSize: 12 }} />
                  <Bar dataKey="revenue" name="Revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="incentive" name="Incentive" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Trophy className="h-4 w-4 text-warning" />
              Top Performers
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Incentive</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {perUser.slice(0, 5).map((u, i) => (
                  <TableRow key={u.name}>
                    <TableCell className="font-medium">
                      <span className="inline-flex items-center gap-2">
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white ${i === 0 ? 'bg-warning' : i === 1 ? 'bg-muted-foreground' : i === 2 ? 'bg-amber-700' : 'bg-muted-foreground/60'}`}>{i + 1}</span>
                        {u.name}
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatCurrency(u.revenue)}</TableCell>
                    <TableCell className="text-right tabular-nums font-semibold text-primary">{formatCurrency(u.incentive)}</TableCell>
                  </TableRow>
                ))}
                {perUser.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground py-6">No performers yet.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Recent Incentive Records</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Period</TableHead>
                <TableHead className="text-right">Target</TableHead>
                <TableHead className="text-right">Achieved</TableHead>
                <TableHead className="text-right">Achv %</TableHead>
                <TableHead className="text-right">Incentive</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.slice(0, 10).map((r) => {
                const ach = Number(r.target_value ?? 0) > 0 ? Math.round((Number(r.achieved_value ?? 0) / Number(r.target_value)) * 100) : 0;
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{userMap.get(r.user_id) ?? '—'}</TableCell>
                    <TableCell className="capitalize text-xs text-muted-foreground">{r.period_type} · {new Date(r.period_start).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatCurrency(Number(r.target_value ?? 0))}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatCurrency(Number(r.achieved_value ?? 0))}</TableCell>
                    <TableCell className="text-right tabular-nums">{ach}%</TableCell>
                    <TableCell className="text-right tabular-nums font-semibold text-primary">{formatCurrency(Number(r.incentive_amount ?? 0))}</TableCell>
                    <TableCell><StatusBadge status={r.payout_status} /></TableCell>
                  </TableRow>
                );
              })}
              {records.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center py-6 text-muted-foreground">No records yet.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default OverviewTab;
