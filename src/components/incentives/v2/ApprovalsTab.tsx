import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Check, X, BadgeCheck, IndianRupee } from 'lucide-react';
import { useIncentivesV2, type PayoutStatus } from '@/hooks/useIncentivesV2';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';
import StatusBadge from './StatusBadge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

const ApprovalsTab: React.FC = () => {
  const { records, managerApprove, adminApprove, reject, markPaid, isAdminOrManager } = useIncentivesV2({ scope: 'all' });
  const { users } = useUsers();
  const { role } = useAuth();
  const isAdmin = role === 'admin';
  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u.full_name || u.email])), [users]);

  const [filterStatus, setFilterStatus] = useState<PayoutStatus | 'queue'>('queue');
  const [rejectFor, setRejectFor] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [deductionFor, setDeductionFor] = useState<string | null>(null);
  const [deductionAmount, setDeductionAmount] = useState<number>(0);

  const filtered = useMemo(() => {
    if (filterStatus === 'queue') {
      return records.filter((r) =>
        isAdmin
          ? ['pending_admin', 'pending_manager'].includes(r.payout_status)
          : r.payout_status === 'pending_manager',
      );
    }
    return records.filter((r) => r.payout_status === filterStatus);
  }, [records, filterStatus, isAdmin]);

  if (!isAdminOrManager) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          Only managers and admins can review approvals.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Approvals & Payouts</h2>
        <p className="text-sm text-muted-foreground">Manager → Admin two-step review, with payout marking</p>
      </div>

      <Tabs value={filterStatus} onValueChange={(v) => setFilterStatus(v as typeof filterStatus)}>
        <TabsList>
          <TabsTrigger value="queue">My Queue</TabsTrigger>
          <TabsTrigger value="pending_manager">Pending Manager</TabsTrigger>
          <TabsTrigger value="pending_admin">Pending Admin</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="paid">Paid</TabsTrigger>
          <TabsTrigger value="rejected">Rejected</TabsTrigger>
        </TabsList>
        <TabsContent value={filterStatus} className="mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">{filtered.length} record(s)</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead className="text-right">Achieved</TableHead>
                    <TableHead className="text-right">Incentive</TableHead>
                    <TableHead className="text-right">Deductions</TableHead>
                    <TableHead className="text-right">Final</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((r) => {
                    const final = Number(r.final_amount ?? r.incentive_amount ?? 0) - Number(r.deductions ?? 0);
                    const canManagerAct = r.payout_status === 'pending_manager';
                    const canAdminAct = isAdmin && r.payout_status === 'pending_admin';
                    const canMarkPaid = isAdmin && r.payout_status === 'approved';
                    return (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium">{userMap.get(r.user_id) ?? '—'}</TableCell>
                        <TableCell className="text-xs capitalize text-muted-foreground">{r.period_type} · {new Date(r.period_start).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatCurrency(Number(r.achieved_value ?? 0))}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatCurrency(Number(r.incentive_amount ?? 0))}</TableCell>
                        <TableCell className="text-right tabular-nums text-destructive">{Number(r.deductions ?? 0) > 0 ? `−${formatCurrency(Number(r.deductions))}` : '—'}</TableCell>
                        <TableCell className="text-right tabular-nums font-semibold text-primary">{formatCurrency(final)}</TableCell>
                        <TableCell><StatusBadge status={r.payout_status} /></TableCell>
                        <TableCell className="text-right space-x-1">
                          {canManagerAct && (
                            <>
                              <Button size="sm" variant="outline" onClick={() => managerApprove.mutate({ id: r.id })}>
                                <Check className="h-3 w-3 mr-1" />Approve
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => { setRejectFor(r.id); setRejectReason(''); }}>
                                <X className="h-3 w-3 mr-1 text-destructive" />Reject
                              </Button>
                            </>
                          )}
                          {canAdminAct && (
                            <>
                              <Button size="sm" variant="outline" onClick={() => { setDeductionFor(r.id); setDeductionAmount(Number(r.deductions ?? 0)); }}>
                                <IndianRupee className="h-3 w-3 mr-1" />Adjust
                              </Button>
                              <Button size="sm" onClick={() => adminApprove.mutate({ id: r.id })}>
                                <BadgeCheck className="h-3 w-3 mr-1" />Finalize
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => { setRejectFor(r.id); setRejectReason(''); }}>
                                <X className="h-3 w-3 mr-1 text-destructive" />Reject
                              </Button>
                            </>
                          )}
                          {canMarkPaid && (
                            <Button size="sm" onClick={() => markPaid.mutate(r.id)}>
                              <Check className="h-3 w-3 mr-1" />Mark Paid
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {filtered.length === 0 && (
                    <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground text-sm">Nothing here.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!rejectFor} onOpenChange={(o) => !o && setRejectFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject incentive</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <label className="text-xs font-medium">Reason</label>
            <Input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Reason for rejection" />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRejectFor(null)}>Cancel</Button>
            <Button variant="destructive" disabled={!rejectReason.trim()} onClick={() => { reject.mutate({ id: rejectFor!, reason: rejectReason }); setRejectFor(null); }}>Reject</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deductionFor} onOpenChange={(o) => !o && setDeductionFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Apply deduction & finalize</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <label className="text-xs font-medium">Deduction amount (₹)</label>
            <Input type="number" value={deductionAmount} onChange={(e) => setDeductionAmount(Number(e.target.value))} />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeductionFor(null)}>Cancel</Button>
            <Button onClick={() => { adminApprove.mutate({ id: deductionFor!, deductions: deductionAmount }); setDeductionFor(null); }}>Finalize</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ApprovalsTab;
