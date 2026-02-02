import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ShieldAlert, CheckCircle, AlertTriangle, Ban } from 'lucide-react';
import { useItilGovernance } from '@/hooks/useItilGovernance';
import { formatDistanceToNow } from 'date-fns';

const BLOCK_REASON_LABELS: Record<string, { label: string; icon: React.ReactNode }> = {
  sla_breach: { label: 'SLA Breach', icon: <AlertTriangle className="h-4 w-4 text-orange-500" /> },
  low_csat: { label: 'Low CSAT', icon: <Ban className="h-4 w-4 text-red-500" /> },
  repeated_critical_issues: { label: 'Critical Issues', icon: <ShieldAlert className="h-4 w-4 text-red-500" /> },
  manual: { label: 'Manual Block', icon: <Ban className="h-4 w-4 text-muted-foreground" /> },
};

export const RenewalBlocksCard = () => {
  const { renewalBlocks, approveRenewalBlock, isLoading } = useItilGovernance();
  const [approveDialog, setApproveDialog] = useState<string | null>(null);
  const [approvalNotes, setApprovalNotes] = useState('');

  const handleApprove = async () => {
    if (approveDialog) {
      await approveRenewalBlock.mutateAsync({ id: approveDialog, notes: approvalNotes });
      setApproveDialog(null);
      setApprovalNotes('');
    }
  };

  if (isLoading) {
    return <div className="p-4 text-muted-foreground">Loading renewal blocks...</div>;
  }

  if (renewalBlocks.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5" />
            Renewal Blocks
          </CardTitle>
          <CardDescription>
            Clients with blocked renewals due to SLA/CSAT issues
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center p-8 text-muted-foreground">
            <CheckCircle className="h-5 w-5 mr-2 text-green-500" />
            No blocked renewals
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
            <ShieldAlert className="h-5 w-5 text-destructive" />
            Renewal Blocks
            <Badge variant="destructive">{renewalBlocks.length}</Badge>
          </CardTitle>
          <CardDescription>
            These clients require manager/admin approval before renewal
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client</TableHead>
                <TableHead>Block Reason</TableHead>
                <TableHead>Details</TableHead>
                <TableHead>Requires Approval From</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {renewalBlocks.map((block) => {
                const reasonInfo = BLOCK_REASON_LABELS[block.block_reason] || { label: block.block_reason, icon: null };
                const details = block.block_details as Record<string, unknown> | null;
                
                return (
                  <TableRow key={block.id}>
                    <TableCell className="font-medium">
                      {block.client?.business_name || 'Unknown Client'}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {reasonInfo.icon}
                        <span>{reasonInfo.label}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {details?.breach_count && `${details.breach_count} breaches`}
                      {details?.avg_csat && `Avg CSAT: ${(details.avg_csat as number).toFixed(1)}`}
                      {details?.count && `${details.count} issues`}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="capitalize">
                        {block.requires_approval_from}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" onClick={() => setApproveDialog(block.id)}>
                        Approve Renewal
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!approveDialog} onOpenChange={() => setApproveDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Renewal</DialogTitle>
            <DialogDescription>
              By approving, you acknowledge the SLA/CSAT issues and authorize the renewal to proceed.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Approval Notes</Label>
              <Textarea
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                placeholder="Add notes explaining why the renewal is approved despite issues..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveDialog(null)}>
              Cancel
            </Button>
            <Button onClick={handleApprove} disabled={approveRenewalBlock.isPending}>
              Confirm Approval
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
