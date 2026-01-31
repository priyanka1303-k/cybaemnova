import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { useAdvancedIncentives } from '@/hooks/useAdvancedIncentives';
import { useUsers } from '@/hooks/useUsers';
import { formatCurrency } from '@/lib/formatters';
import { CheckCircle, XCircle, DollarSign, Loader2, Search, Filter } from 'lucide-react';

export const IncentiveApprovalQueue: React.FC = () => {
  const { 
    calculations, 
    approveCalculation, 
    rejectCalculation, 
    markAsPaid,
    isAdmin, 
    isBranchManager,
    isLoading 
  } = useAdvancedIncentives();
  const { users } = useUsers();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('pending');

  // Determine what status to show based on role
  const targetStatuses = useMemo(() => {
    if (isAdmin) return ['branch_approved', 'admin_approved'];
    if (isBranchManager) return ['calculated'];
    return [];
  }, [isAdmin, isBranchManager]);

  // Filter calculations
  const filteredCalculations = useMemo(() => {
    let filtered = calculations;

    // Status filter
    if (statusFilter === 'pending') {
      filtered = filtered.filter(c => targetStatuses.includes(c.status));
    } else if (statusFilter !== 'all') {
      filtered = filtered.filter(c => c.status === statusFilter);
    }

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(c => {
        const userName = users.find(u => u.id === c.user_id)?.full_name || '';
        return userName.toLowerCase().includes(term);
      });
    }

    return filtered;
  }, [calculations, statusFilter, searchTerm, users, targetStatuses]);

  const handleApprove = async (id: string) => {
    const nextStatus = isAdmin ? 'admin_approved' : 'branch_approved';
    await approveCalculation.mutateAsync({ id, nextStatus });
    setSelectedIds(prev => prev.filter(i => i !== id));
  };

  const handleBulkApprove = async () => {
    const nextStatus = isAdmin ? 'admin_approved' : 'branch_approved';
    for (const id of selectedIds) {
      await approveCalculation.mutateAsync({ id, nextStatus });
    }
    setSelectedIds([]);
  };

  const handleReject = async () => {
    if (!rejectingId || !rejectReason) return;
    await rejectCalculation.mutateAsync({ id: rejectingId, reason: rejectReason });
    setRejectDialogOpen(false);
    setRejectingId(null);
    setRejectReason('');
  };

  const handleMarkPaid = async (id: string) => {
    await markAsPaid.mutateAsync({ id });
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredCalculations.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredCalculations.map(c => c.id));
    }
  };

  if (!isAdmin && !isBranchManager) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const pendingCount = calculations.filter(c => targetStatuses.includes(c.status)).length;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                Approval Queue
                {pendingCount > 0 && (
                  <Badge variant="destructive">{pendingCount} pending</Badge>
                )}
              </CardTitle>
              <CardDescription>
                {isAdmin ? 'Final approval for incentive payouts' : 'First-level branch approval'}
              </CardDescription>
            </div>
            {selectedIds.length > 0 && (
              <Button onClick={handleBulkApprove} disabled={approveCalculation.isPending}>
                <CheckCircle className="h-4 w-4 mr-2" />
                Approve Selected ({selectedIds.length})
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex items-center gap-4 mb-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border rounded-md px-3 py-2 text-sm"
              >
                <option value="pending">Pending Approval</option>
                <option value="admin_approved">Approved</option>
                <option value="paid">Paid</option>
                <option value="rejected">Rejected</option>
                <option value="all">All</option>
              </select>
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  <Checkbox
                    checked={selectedIds.length === filteredCalculations.length && filteredCalculations.length > 0}
                    onCheckedChange={toggleSelectAll}
                  />
                </TableHead>
                <TableHead>Employee</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Achievement</TableHead>
                <TableHead>Incentive</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCalculations.map(calc => {
                const userName = users.find(u => u.id === calc.user_id)?.full_name || 'Unknown';
                const canApprove = targetStatuses.includes(calc.status);
                const canMarkPaid = isAdmin && calc.status === 'admin_approved';

                return (
                  <TableRow key={calc.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedIds.includes(calc.id)}
                        onCheckedChange={() => toggleSelect(calc.id)}
                        disabled={!canApprove}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{userName}</div>
                    </TableCell>
                    <TableCell>
                      <div className="capitalize">{calc.period_type}</div>
                      <p className="text-xs text-muted-foreground">
                        {new Date(calc.period_start).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                      </p>
                    </TableCell>
                    <TableCell>
                      <div>{formatCurrency(calc.achieved_value)}</div>
                      <p className="text-xs text-muted-foreground">
                        {calc.achievement_percentage.toFixed(0)}% of target
                      </p>
                    </TableCell>
                    <TableCell className="font-medium text-success">
                      {formatCurrency(calc.total_incentive)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={
                        calc.status === 'paid' ? 'default' :
                        calc.status === 'admin_approved' ? 'secondary' :
                        calc.status === 'rejected' ? 'destructive' : 'outline'
                      }>
                        {calc.status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {canApprove && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleApprove(calc.id)}
                              disabled={approveCalculation.isPending}
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setRejectingId(calc.id);
                                setRejectDialogOpen(true);
                              }}
                            >
                              <XCircle className="h-4 w-4 text-destructive" />
                            </Button>
                          </>
                        )}
                        {canMarkPaid && (
                          <Button
                            size="sm"
                            onClick={() => handleMarkPaid(calc.id)}
                            disabled={markAsPaid.isPending}
                          >
                            <DollarSign className="h-4 w-4 mr-1" />
                            Mark Paid
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filteredCalculations.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                    {statusFilter === 'pending' ? 'No pending approvals' : 'No records found'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Incentive</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Please provide a reason for rejecting this incentive calculation.
            </p>
            <Textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for rejection..."
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReject} disabled={!rejectReason || rejectCalculation.isPending}>
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default IncentiveApprovalQueue;
