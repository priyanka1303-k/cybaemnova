import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Award, Clock, CheckCircle2, MinusCircle, RefreshCw, Send } from 'lucide-react';
import { useIncentivesV2 } from '@/hooks/useIncentivesV2';
import { formatCurrency } from '@/lib/formatters';
import { KPI } from './KPI';
import StatusBadge from './StatusBadge';

const MyIncentivesTab: React.FC = () => {
  const { records, wallet, recalculate, submitForApproval } = useIncentivesV2({ scope: 'me' });

  const grouped = useMemo(() => {
    const m = { monthly: [] as typeof records, quarterly: [] as typeof records, yearly: [] as typeof records };
    records.forEach((r) => m[r.period_type]?.push(r));
    return m;
  }, [records]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">My Incentives</h2>
          <p className="text-sm text-muted-foreground">Your wallet, targets, and payouts</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => recalculate.mutate(undefined)} disabled={recalculate.isPending}>
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${recalculate.isPending ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KPI label="Earned" value={formatCurrency(wallet.total_earned)} icon={Award} tone="info" />
        <KPI label="Pending" value={formatCurrency(wallet.total_pending)} icon={Clock} tone="warning" />
        <KPI label="Paid" value={formatCurrency(wallet.total_paid)} icon={CheckCircle2} tone="success" />
        <KPI label="Deductions" value={formatCurrency(wallet.total_deductions)} icon={MinusCircle} tone="default" />
      </div>

      {(['monthly', 'quarterly', 'yearly'] as const).map((pt) => (
        <Card key={pt}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold capitalize">{pt} Incentives</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead className="text-right">Target</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Achv %</TableHead>
                  <TableHead>Slab</TableHead>
                  <TableHead className="text-right">Incentive</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {grouped[pt].map((r) => {
                  const ach = Number(r.target_value ?? 0) > 0 ? Math.round((Number(r.achieved_value ?? 0) / Number(r.target_value)) * 100) : 0;
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="text-xs">{new Date(r.period_start).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatCurrency(Number(r.target_value ?? 0))}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatCurrency(Number(r.achieved_value ?? 0))}</TableCell>
                      <TableCell className="text-right tabular-nums">{ach}%</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{r.slab_achieved ?? '—'}</TableCell>
                      <TableCell className="text-right tabular-nums font-semibold text-primary">{formatCurrency(Number(r.incentive_amount ?? 0))}</TableCell>
                      <TableCell><StatusBadge status={r.payout_status} /></TableCell>
                      <TableCell className="text-right">
                        {(r.payout_status === 'draft' || r.payout_status === 'calculated') && Number(r.incentive_amount ?? 0) > 0 && (
                          <Button size="sm" variant="ghost" onClick={() => submitForApproval.mutate(r.id)} disabled={submitForApproval.isPending}>
                            <Send className="h-3 w-3 mr-1" /> Submit
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {grouped[pt].length === 0 && (
                  <TableRow><TableCell colSpan={8} className="text-center py-6 text-muted-foreground text-sm">No {pt} records yet.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default MyIncentivesTab;
