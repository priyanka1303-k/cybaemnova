import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { useQuotationApprovals, QuotationApproval } from '@/hooks/useQuotationGovernance';
import { formatCurrency, formatDate } from '@/lib/formatters';

interface QuotationApprovalQueueProps {
  showAll?: boolean;
}

const QuotationApprovalQueue: React.FC<QuotationApprovalQueueProps> = ({ showAll = false }) => {
  const { pendingApprovals, processApproval } = useQuotationApprovals();
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedApprovalId, setSelectedApprovalId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const handleApprove = async (id: string) => {
    await processApproval.mutateAsync({ id, action: 'approve' });
  };

  const handleRejectClick = (id: string) => {
    setSelectedApprovalId(id);
    setRejectDialogOpen(true);
  };

  const handleRejectConfirm = async () => {
    if (!selectedApprovalId) return;
    await processApproval.mutateAsync({
      id: selectedApprovalId,
      action: 'reject',
      rejection_reason: rejectionReason,
    });
    setRejectDialogOpen(false);
    setRejectionReason('');
    setSelectedApprovalId(null);
  };

  if (pendingApprovals.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Pending Approvals
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <CheckCircle className="w-12 h-12 mx-auto mb-2 opacity-50 text-green-500" />
            <p>No pending approvals</p>
            <p className="text-sm">All quotations are up to date</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-500" />
            Pending Approvals
            <Badge variant="destructive">{pendingApprovals.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quotation</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Requested By</TableHead>
                <TableHead>Details</TableHead>
                <TableHead>Requested</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pendingApprovals.map((approval: any) => (
                <TableRow key={approval.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">
                        {approval.quotation?.formatted_number || `#${approval.quotation_id?.slice(0, 8)}`}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {approval.quotation?.business_name}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={approval.approval_type === 'discount' ? 'destructive' : 'secondary'}>
                      {approval.approval_type === 'discount' ? (
                        <>
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          Discount
                        </>
                      ) : (
                        'Quotation'
                      )}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {approval.requester?.full_name || approval.requester?.email || 'Unknown'}
                  </TableCell>
                  <TableCell>
                    {approval.approval_type === 'discount' ? (
                      <div className="text-sm">
                        <span className="text-amber-600 font-medium">
                          {approval.discount_percent}% off
                        </span>
                        <p className="text-muted-foreground">
                          {formatCurrency(approval.original_amount || 0)} → {formatCurrency(approval.discounted_amount || 0)}
                        </p>
                      </div>
                    ) : (
                      <span className="text-sm">
                        {formatCurrency(approval.quotation?.total_amount || 0)}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(approval.requested_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-green-600 border-green-300 hover:bg-green-50"
                        onClick={() => handleApprove(approval.id)}
                        disabled={processApproval.isPending}
                      >
                        {processApproval.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle className="w-4 h-4 mr-1" />
                        )}
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 border-red-300 hover:bg-red-50"
                        onClick={() => handleRejectClick(approval.id)}
                        disabled={processApproval.isPending}
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Reject
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <XCircle className="w-5 h-5" />
              Reject Approval
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Rejection Reason</Label>
              <Textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Please provide a reason for rejection..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRejectConfirm}
              disabled={!rejectionReason.trim() || processApproval.isPending}
            >
              {processApproval.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default QuotationApprovalQueue;