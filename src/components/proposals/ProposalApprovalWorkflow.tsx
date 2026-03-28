import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle, XCircle, Clock, Plus, UserCheck, Loader2, ShieldCheck } from 'lucide-react';
import { format } from 'date-fns';

interface ProposalApprovalWorkflowProps {
  proposalId: string | null;
  approvalStatus: string;
  onStatusChange: (status: string) => void;
}

interface Approval {
  id: string;
  proposal_id: string;
  approver_id: string | null;
  approval_level: number;
  status: string;
  comments: string | null;
  approved_at: string | null;
  rejected_at: string | null;
  created_at: string;
}

const statusConfig: Record<string, { label: string; icon: React.ReactNode; variant: string }> = {
  pending: { label: 'Pending', icon: <Clock className="h-3.5 w-3.5" />, variant: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' },
  approved: { label: 'Approved', icon: <CheckCircle className="h-3.5 w-3.5" />, variant: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' },
  rejected: { label: 'Rejected', icon: <XCircle className="h-3.5 w-3.5" />, variant: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
  skipped: { label: 'Skipped', icon: <Clock className="h-3.5 w-3.5" />, variant: 'bg-muted text-muted-foreground' },
};

const ProposalApprovalWorkflow: React.FC<ProposalApprovalWorkflowProps> = ({
  proposalId, approvalStatus, onStatusChange,
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [comments, setComments] = useState('');
  const [showAddApprover, setShowAddApprover] = useState(false);

  const { data: approvals = [], isLoading } = useQuery({
    queryKey: ['proposal-approvals', proposalId],
    queryFn: async () => {
      if (!proposalId) return [];
      const { data, error } = await supabase
        .from('proposal_approvals')
        .select('*')
        .eq('proposal_id', proposalId)
        .order('approval_level', { ascending: true });
      if (error) throw error;
      return data as Approval[];
    },
    enabled: !!proposalId,
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ['profiles-for-approvals'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('id, full_name, email').limit(50);
      return data || [];
    },
  });

  const addApprover = useMutation({
    mutationFn: async (approverId: string) => {
      const nextLevel = approvals.length > 0 ? Math.max(...approvals.map(a => a.approval_level)) + 1 : 1;
      const { error } = await supabase.from('proposal_approvals').insert({
        proposal_id: proposalId,
        approver_id: approverId,
        approval_level: nextLevel,
        status: 'pending',
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposal-approvals', proposalId] });
      toast({ title: 'Approver added' });
      setShowAddApprover(false);
    },
  });

  const handleAction = useMutation({
    mutationFn: async ({ approvalId, action }: { approvalId: string; action: 'approved' | 'rejected' }) => {
      const updateData: any = {
        status: action,
        comments,
        updated_at: new Date().toISOString(),
      };
      if (action === 'approved') updateData.approved_at = new Date().toISOString();
      if (action === 'rejected') updateData.rejected_at = new Date().toISOString();

      const { error } = await supabase.from('proposal_approvals').update(updateData).eq('id', approvalId);
      if (error) throw error;

      // Log audit
      await supabase.from('proposal_audit_log').insert({
        proposal_id: proposalId,
        action: `approval_${action}`,
        performed_by: user?.id,
        details: { approval_id: approvalId, comments },
      } as any);

      // Check if all approved
      const { data: allApprovals } = await supabase
        .from('proposal_approvals')
        .select('status')
        .eq('proposal_id', proposalId!);

      if (action === 'rejected') {
        onStatusChange('rejected');
      } else if (allApprovals?.every(a => a.status === 'approved' || a.status === 'skipped')) {
        onStatusChange('approved');
      } else {
        onStatusChange('pending_approval');
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposal-approvals', proposalId] });
      setComments('');
      toast({ title: 'Approval updated' });
    },
  });

  const submitForApproval = () => {
    onStatusChange('pending_approval');
    supabase.from('proposal_audit_log').insert({
      proposal_id: proposalId,
      action: 'submitted_for_approval',
      performed_by: user?.id,
    } as any);
    toast({ title: 'Proposal submitted for approval' });
  };

  if (!proposalId) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-muted-foreground text-sm">
          Save the proposal first to enable the approval workflow.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Current Status */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Approval Workflow
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Status:</span>
              <Badge variant="outline" className={statusConfig[approvalStatus]?.variant || 'bg-muted'}>
                {statusConfig[approvalStatus]?.icon}
                <span className="ml-1">{statusConfig[approvalStatus]?.label || approvalStatus}</span>
              </Badge>
            </div>
            {approvalStatus === 'draft' && approvals.length > 0 && (
              <Button size="sm" onClick={submitForApproval}>
                <UserCheck className="h-3 w-3 mr-1" /> Submit for Approval
              </Button>
            )}
          </div>

          {/* Approval Chain */}
          {isLoading ? (
            <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : approvals.length > 0 ? (
            <div className="space-y-2">
              {approvals.map((approval) => {
                const profile = profiles.find(p => p.id === approval.approver_id);
                const cfg = statusConfig[approval.status] || statusConfig.pending;
                const isMyTurn = approval.status === 'pending' && approval.approver_id === user?.id;
                return (
                  <div key={approval.id} className={`border rounded-lg p-3 ${isMyTurn ? 'border-primary bg-primary/5' : ''}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center text-xs font-bold">
                          {approval.approval_level}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{profile?.full_name || 'Unknown'}</p>
                          <p className="text-xs text-muted-foreground">{profile?.email}</p>
                        </div>
                      </div>
                      <Badge variant="outline" className={cfg.variant}>
                        {cfg.icon}
                        <span className="ml-1 text-xs">{cfg.label}</span>
                      </Badge>
                    </div>
                    {approval.comments && (
                      <p className="mt-2 text-xs text-muted-foreground border-t pt-2">"{approval.comments}"</p>
                    )}
                    {approval.approved_at && (
                      <p className="text-[10px] text-muted-foreground mt-1">
                        Approved on {format(new Date(approval.approved_at), 'dd MMM yyyy, hh:mm a')}
                      </p>
                    )}
                    {isMyTurn && (
                      <div className="mt-3 space-y-2 border-t pt-3">
                        <Textarea
                          placeholder="Add comments (optional)..."
                          value={comments}
                          onChange={e => setComments(e.target.value)}
                          className="text-xs min-h-[60px]"
                        />
                        <div className="flex gap-2">
                          <Button size="sm" className="flex-1" onClick={() => handleAction.mutate({ approvalId: approval.id, action: 'approved' })}
                            disabled={handleAction.isPending}>
                            <CheckCircle className="h-3 w-3 mr-1" /> Approve
                          </Button>
                          <Button size="sm" variant="destructive" className="flex-1" onClick={() => handleAction.mutate({ approvalId: approval.id, action: 'rejected' })}
                            disabled={handleAction.isPending}>
                            <XCircle className="h-3 w-3 mr-1" /> Reject
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground text-center py-2">No approvers added yet.</p>
          )}

          {/* Add Approver */}
          {showAddApprover ? (
            <div className="border rounded-lg p-3 space-y-2">
              <Label className="text-xs">Select Approver</Label>
              <Select onValueChange={(v) => addApprover.mutate(v)}>
                <SelectTrigger className="h-8"><SelectValue placeholder="Choose team member..." /></SelectTrigger>
                <SelectContent>
                  {profiles.filter(p => p.id !== user?.id).map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.full_name} ({p.email})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="ghost" size="sm" onClick={() => setShowAddApprover(false)}>Cancel</Button>
            </div>
          ) : (
            <Button variant="outline" size="sm" className="w-full" onClick={() => setShowAddApprover(true)}>
              <Plus className="h-3 w-3 mr-1" /> Add Approver
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProposalApprovalWorkflow;
