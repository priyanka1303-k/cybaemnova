import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useIncentiveEngine } from '@/hooks/useIncentiveEngine';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';
import { TrendingUp, DollarSign, Lock, CheckCircle, Loader2, Send } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  locked: 'secondary',
  unlocked: 'default',
  approved: 'default',
  paid: 'default',
  rejected: 'destructive',
};

const STATUS_ICONS: Record<string, React.ReactNode> = {
  locked: <Lock className="h-3 w-3" />,
  unlocked: <TrendingUp className="h-3 w-3" />,
  approved: <CheckCircle className="h-3 w-3" />,
  paid: <DollarSign className="h-3 w-3" />,
};

const IncentiveTrackingDashboard: React.FC = () => {
  const { role, user } = useAuth();
  const { trackingRecords, pendingApprovals, totalIncentivePaid, totalIncentivePending,
    approveIncentive, rejectIncentive, markAsPaid, createApprovalRequest, approvals, isLoading } = useIncentiveEngine();
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const canManage = role === 'admin' || role === 'branch_manager' || role === 'sales_manager';

  const visibleRecords = canManage
    ? trackingRecords
    : trackingRecords.filter(t => t.user_id === user?.id);

  const filtered = statusFilter === 'all' ? visibleRecords : visibleRecords.filter(t => t.incentive_status === statusFilter);

  const getApprovalForTracking = (trackingId: string) =>
    approvals.find(a => a.incentive_tracking_id === trackingId);

  const handleRequestApproval = async (tracking: typeof trackingRecords[0]) => {
    if (!tracking.tenant_id) return;
    await createApprovalRequest.mutateAsync({
      tenant_id: tracking.tenant_id,
      incentive_tracking_id: tracking.id,
    });
  };

  if (isLoading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      {/* KPI Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <Card>
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground mb-1">Total Records</p>
            <p className="text-2xl font-bold">{visibleRecords.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground mb-1">Incentive Paid</p>
            <p className="text-2xl font-bold text-success">{formatCurrency(totalIncentivePaid)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground mb-1">Pending Payout</p>
            <p className="text-2xl font-bold text-warning">{formatCurrency(totalIncentivePending)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground mb-1">Awaiting Approval</p>
            <p className="text-2xl font-bold text-primary">{pendingApprovals.length}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Incentive Tracking</h2>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="locked">Locked</SelectItem>
            <SelectItem value="unlocked">Unlocked</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                {canManage && <TableHead>Rep</TableHead>}
                <TableHead>Period</TableHead>
                <TableHead className="text-right">Achieved</TableHead>
                <TableHead>Achievement</TableHead>
                <TableHead>Slab</TableHead>
                <TableHead className="text-right">Incentive</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={canManage ? 8 : 7} className="text-center py-10 text-muted-foreground">
                    No incentive records found
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map(t => {
                  const approval = getApprovalForTracking(t.id);
                  const hasApprovalPending = approval?.approval_status === 'pending';
                  return (
                    <TableRow key={t.id}>
                      {canManage && <TableCell className="font-medium text-sm">{t.user_name || '—'}</TableCell>}
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(t.period_start).toLocaleDateString()} – {new Date(t.period_end).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">{formatCurrency(t.achieved_amount)}</TableCell>
                      <TableCell className="min-w-[120px]">
                        <div className="flex items-center gap-2">
                          <Progress value={Math.min(t.achievement_percentage, 100)} className="h-1.5 flex-1" />
                          <span className="text-xs text-muted-foreground w-9">{t.achievement_percentage.toFixed(0)}%</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs text-muted-foreground">{t.slab_label || '—'}</span>
                      </TableCell>
                      <TableCell className="text-right font-semibold text-primary">
                        {formatCurrency(t.calculated_incentive)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS_COLORS[t.incentive_status] as any} className="flex items-center gap-1 w-fit capitalize">
                          {STATUS_ICONS[t.incentive_status]}
                          {t.incentive_status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {/* Sales exec can request approval */}
                          {!canManage && t.incentive_status === 'unlocked' && !hasApprovalPending && (
                            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleRequestApproval(t)}>
                              <Send className="h-3 w-3 mr-1" /> Request
                            </Button>
                          )}
                          {/* Manager/Admin can approve/reject */}
                          {canManage && approval && approval.approval_status === 'pending' && (
                            <>
                              <Button size="sm" className="h-7 text-xs" onClick={() => approveIncentive.mutate({ approvalId: approval.id, trackingId: t.id })}>
                                Approve
                              </Button>
                              <Button size="sm" variant="destructive" className="h-7 text-xs" onClick={() => rejectIncentive.mutate({ approvalId: approval.id, trackingId: t.id, reason: 'Rejected by manager' })}>
                                Reject
                              </Button>
                            </>
                          )}
                          {canManage && t.incentive_status === 'approved' && (
                            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => markAsPaid.mutate(t.id)}>
                              Mark Paid
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default IncentiveTrackingDashboard;
