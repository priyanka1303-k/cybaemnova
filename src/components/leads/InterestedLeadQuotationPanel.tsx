import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  FileText, User, Sparkles, AlertCircle, ArrowRight, Clock,
  CheckCircle2, XCircle, Eye, Send, MessageSquare, ThumbsUp,
  Archive, Loader2
} from 'lucide-react';
import { useUsers } from '@/hooks/useUsers';
import { useLeads } from '@/hooks/useLeads';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/formatters';
import EntityTimeTracker from '@/components/shared/EntityTimeTracker';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { Json } from '@/integrations/supabase/types';

type WorkflowStatus = 'not_started' | 'draft' | 'under_review' | 'sent_to_client' | 'negotiation' | 'approved' | 'rejected' | 'closed';

interface WorkflowStage {
  key: WorkflowStatus;
  label: string;
  icon: React.ReactNode;
  description: string;
}

const WORKFLOW_STAGES: WorkflowStage[] = [
  { key: 'draft', label: 'Draft', icon: <FileText className="w-4 h-4" />, description: 'Quotation is being prepared' },
  { key: 'under_review', label: 'Under Review', icon: <Eye className="w-4 h-4" />, description: 'Under internal review and approval' },
  { key: 'sent_to_client', label: 'Sent to Client', icon: <Send className="w-4 h-4" />, description: 'Quotation sent to client' },
  { key: 'negotiation', label: 'Negotiation', icon: <MessageSquare className="w-4 h-4" />, description: 'Client negotiation in progress' },
  { key: 'approved', label: 'Approved', icon: <ThumbsUp className="w-4 h-4" />, description: 'Client approved the quotation' },
  { key: 'rejected', label: 'Rejected', icon: <XCircle className="w-4 h-4" />, description: 'Quotation was rejected' },
  { key: 'closed', label: 'Closed', icon: <Archive className="w-4 h-4" />, description: 'Quotation process closed' },
];

const STATUS_ORDER: Record<string, number> = {
  not_started: -1, draft: 0, under_review: 1, sent_to_client: 2, negotiation: 3, approved: 4, rejected: 5, closed: 6,
};

const STAGE_TASKS: Record<string, { title: string; description: string; priority: string }> = {
  draft: { title: 'Prepare Quotation', description: 'Draft and finalize quotation content, pricing, and terms', priority: 'high' },
  under_review: { title: 'Internal Review', description: 'Review quotation for accuracy, pricing compliance, and completeness', priority: 'high' },
  sent_to_client: { title: 'Send Quotation to Client', description: 'Send quotation and follow up with client', priority: 'medium' },
  negotiation: { title: 'Negotiate Pricing', description: 'Handle client negotiations and revise quotation if needed', priority: 'high' },
  approved: { title: 'Finalize Deal', description: 'Quotation approved - proceed to deal conversion', priority: 'high' },
  rejected: { title: 'Review Rejection', description: 'Analyze rejection reasons and plan next steps', priority: 'medium' },
  closed: { title: 'Close Quotation Process', description: 'Quotation process closed - update records', priority: 'low' },
};

const STATUS_COLORS: Record<string, string> = {
  not_started: 'bg-muted text-muted-foreground',
  draft: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
  under_review: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200',
  sent_to_client: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200',
  negotiation: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200',
  approved: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200',
  rejected: 'bg-destructive/10 text-destructive',
  closed: 'bg-muted text-muted-foreground',
};

interface InterestedLeadQuotationPanelProps {
  lead: {
    id: string;
    lead_number: number;
    business_name: string;
    contact_person: string;
    mobile: string;
    email?: string;
    call_status: string;
    expected_amount?: number;
    expected_currency?: string;
    interested_services?: string[];
    quotation_requested?: boolean;
    quotation_owner_id?: string;
    expected_quotation_date?: string;
    quotation_workflow_status?: string;
    quotation_workflow_updated_at?: string;
    quotation_workflow_notes?: string;
  };
}

const InterestedLeadQuotationPanel: React.FC<InterestedLeadQuotationPanelProps> = ({ lead }) => {
  const { users } = useUsers();
  const { updateLead } = useLeads();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Local optimistic state - syncs from prop but updates immediately on change
  const [localStatus, setLocalStatus] = useState<WorkflowStatus>(
    (lead.quotation_workflow_status || 'not_started') as WorkflowStatus
  );
  const [localUpdatedAt, setLocalUpdatedAt] = useState(lead.quotation_workflow_updated_at);
  const [localNotes, setLocalNotes] = useState(lead.quotation_workflow_notes);

  // Sync from prop when lead data refreshes
  useEffect(() => {
    setLocalStatus((lead.quotation_workflow_status || 'not_started') as WorkflowStatus);
    setLocalUpdatedAt(lead.quotation_workflow_updated_at);
    setLocalNotes(lead.quotation_workflow_notes);
  }, [lead.quotation_workflow_status, lead.quotation_workflow_updated_at, lead.quotation_workflow_notes]);

  const [quotationOwnerId, setQuotationOwnerId] = useState(lead.quotation_owner_id || '');
  const [statusNote, setStatusNote] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const quotationEligibleStatuses = ['interested', 'won', 'proposal_required', 'proposal_sent', 'negotiation', 'requirement_discussion'];
  const isEligible = quotationEligibleStatuses.includes(lead.call_status);

  if (!isEligible) {
    return (
      <Card className="border-muted">
        <CardContent className="py-8 text-center text-muted-foreground">
          <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p className="font-medium">Quotation Workflow Not Available</p>
          <p className="text-sm mt-1">Available when prospect status is Interested, Won, or in Proposal/Negotiation stages.</p>
        </CardContent>
      </Card>
    );
  }

  const handleAssignOwner = async () => {
    setIsSaving(true);
    try {
      await updateLead.mutateAsync({
        id: lead.id,
        quotation_owner_id: quotationOwnerId || null,
        quotation_requested: true,
      });
      toast({ title: 'Assigned', description: 'Quotation responsibility assigned successfully.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (newStatus: WorkflowStatus) => {
    if (newStatus === localStatus) return;
    setIsUpdating(true);

    // Optimistic update
    const prevStatus = localStatus;
    const prevUpdatedAt = localUpdatedAt;
    const now = new Date().toISOString();
    setLocalStatus(newStatus);
    setLocalUpdatedAt(now);
    setLocalNotes(statusNote || localNotes);

    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('leads')
        .update({
          quotation_workflow_status: newStatus,
          quotation_workflow_updated_at: now,
          quotation_workflow_updated_by: userData.user.id,
          quotation_workflow_notes: statusNote || null,
        } as any)
        .eq('id', lead.id);

      if (error) throw error;

      // Log audit
      await supabase.from('quotation_audit_log').insert({
        quotation_id: lead.id,
        action_type: 'workflow_status_change',
        action_by: userData.user.id,
        new_values: { status: newStatus, note: statusNote } as unknown as Json,
        notes: `Quotation workflow status changed to ${newStatus} for prospect ${lead.business_name}`,
      });

      // Auto-create sales task
      const taskConfig = STAGE_TASKS[newStatus];
      if (taskConfig) {
        const taskOwnerId = quotationOwnerId || lead.quotation_owner_id || userData.user.id;
        const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user.id).single();

        await supabase.from('tasks').insert([{
          title: `${taskConfig.title} - ${lead.business_name}`,
          description: taskConfig.description,
          linked_entity_type: 'lead',
          linked_entity_id: lead.id,
          priority: taskConfig.priority as any,
          status: 'open' as any,
          owner_id: taskOwnerId,
          assigned_by: userData.user.id,
          tenant_id: profile?.tenant_id || '',
          due_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          is_auto_created: true,
          auto_trigger_type: `quotation_${newStatus}`,
        }]);

        try {
          await supabase.from('notifications').insert([{
            user_id: taskOwnerId,
            notification_type: 'task_assigned' as any,
            title: `Quotation Task: ${taskConfig.title}`,
            message: `New task for prospect ${lead.business_name}: ${taskConfig.title}`,
            module_source: 'sales',
            related_entity_type: 'lead',
            related_entity_id: lead.id,
            priority: taskConfig.priority === 'urgent' ? 'high' : taskConfig.priority,
            tenant_id: profile?.tenant_id || '',
          }]);
        } catch {
          // Best-effort
        }
      }

      // Invalidate to sync parent
      await queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['sales_tasks'] });
      toast({
        title: 'Status Updated',
        description: `Quotation workflow moved to ${newStatus.replace(/_/g, ' ')}`,
      });
      setStatusNote('');
    } catch (err: any) {
      // Rollback optimistic update
      setLocalStatus(prevStatus);
      setLocalUpdatedAt(prevUpdatedAt);
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    } finally {
      setIsUpdating(false);
    }
  };

  const ownerUser = users.find(u => u.id === (quotationOwnerId || lead.quotation_owner_id));
  const currentIndex = STATUS_ORDER[localStatus] ?? -1;
  const progressStages = WORKFLOW_STAGES.filter(s => !['rejected', 'closed'].includes(s.key));
  const isTerminal = localStatus === 'rejected' || localStatus === 'closed';

  return (
    <div className="space-y-4">
      {/* Status Banner */}
      <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/20">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-amber-600" />
            <div>
              <p className="font-medium text-amber-800 dark:text-amber-200">
                Quotation Workflow Progress
              </p>
              <p className="text-sm text-amber-700 dark:text-amber-300">
                Track and update quotation progress for this lead.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Assignment Section */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <User className="w-5 h-5" />
            Quotation Responsibility
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label>Assigned To</Label>
            <div className="flex gap-2">
              <Select value={quotationOwnerId} onValueChange={setQuotationOwnerId}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Assign quotation to..." />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.full_name || user.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={handleAssignOwner} disabled={isSaving} size="sm">
                {isSaving ? 'Saving...' : 'Assign'}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              This user will manage quotation follow-ups and status updates
            </p>
          </div>
          {ownerUser && (
            <div className="flex items-center gap-2 p-2 rounded-md bg-muted/50">
              <User className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">{ownerUser.full_name || ownerUser.email}</span>
              <Badge variant="outline" className="ml-auto text-xs">Assigned</Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Visual Progress Tracker */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <ArrowRight className="w-5 h-5" />
              Workflow Progress
            </CardTitle>
            {localUpdatedAt && (
              <span className="text-xs text-muted-foreground">
                Last updated: {formatDate(localUpdatedAt)}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {isTerminal && (
            <div className={cn('flex items-center gap-2 p-3 rounded-lg border mb-4', STATUS_COLORS[localStatus])}>
              {localStatus === 'rejected' ? <XCircle className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
              <span className="font-medium capitalize">{localStatus.replace(/_/g, ' ')}</span>
              {localUpdatedAt && (
                <span className="text-xs ml-auto">on {formatDate(localUpdatedAt)}</span>
              )}
            </div>
          )}

          <div className="flex items-center justify-between">
            {progressStages.map((stage, idx) => {
              const stageIndex = STATUS_ORDER[stage.key];
              const isCompleted = currentIndex > stageIndex;
              const isCurrent = stage.key === localStatus;

              return (
                <React.Fragment key={stage.key}>
                  <div className="flex flex-col items-center gap-1.5 min-w-0">
                    <div className={cn(
                      'w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all',
                      isCompleted
                        ? 'bg-primary border-primary text-primary-foreground'
                        : isCurrent
                          ? 'border-primary bg-primary/10 text-primary ring-4 ring-primary/20'
                          : 'border-muted-foreground/30 text-muted-foreground/50'
                    )}>
                      {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : stage.icon}
                    </div>
                    <span className={cn(
                      'text-[10px] text-center leading-tight max-w-[70px]',
                      isCurrent ? 'font-semibold text-primary' : isCompleted ? 'text-foreground' : 'text-muted-foreground'
                    )}>
                      {stage.label}
                    </span>
                  </div>
                  {idx < progressStages.length - 1 && (
                    <div className={cn(
                      'flex-1 h-0.5 mx-1 mt-[-16px]',
                      isCompleted ? 'bg-primary' : 'bg-muted-foreground/20'
                    )} />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {localStatus !== 'not_started' && (
            <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
              <span>Stage {Math.min(currentIndex + 1, progressStages.length)} of {progressStages.length}</span>
              <Badge className={cn('text-xs', STATUS_COLORS[localStatus])}>
                {localStatus.replace(/_/g, ' ')}
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Status Update Buttons */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            Update Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {WORKFLOW_STAGES.map((stage) => {
              const isCurrent = localStatus === stage.key;
              return (
                <Button
                  key={stage.key}
                  variant={isCurrent ? 'default' : 'outline'}
                  size="sm"
                  disabled={isCurrent || isUpdating}
                  onClick={() => handleStatusChange(stage.key)}
                  className={cn('text-xs gap-1.5', isCurrent && 'pointer-events-none')}
                >
                  {isUpdating ? <Loader2 className="w-3 h-3 animate-spin" /> : stage.icon}
                  {stage.label}
                </Button>
              );
            })}
          </div>

          <div className="space-y-2">
            <Label>Note (optional)</Label>
            <Textarea
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="Add a note about this status update..."
              rows={2}
            />
          </div>

          <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5" />
            <div className="text-sm text-blue-800 dark:text-blue-200">
              <p className="font-medium">Auto Task Generation</p>
              <p>Each status change automatically creates a Sales Task for the assigned user in the My Tasks module.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Latest Note */}
      {localNotes && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <MessageSquare className="w-5 h-5" />
              Latest Note
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{localNotes}</p>
          </CardContent>
        </Card>
      )}

      {/* Time Tracker */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Time Tracking
          </CardTitle>
        </CardHeader>
        <CardContent>
          <EntityTimeTracker
            entityType="lead"
            entityId={lead.id}
            entityName={`Quotation Work - ${lead.business_name}`}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default InterestedLeadQuotationPanel;
