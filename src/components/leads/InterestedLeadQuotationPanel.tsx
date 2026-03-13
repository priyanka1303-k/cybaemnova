import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { FileText, User, Sparkles, AlertCircle, ArrowRight, Clock, CheckCircle2, XCircle, Eye, Send, MessageSquare, ThumbsUp } from 'lucide-react';
import { useUsers } from '@/hooks/useUsers';
import { useLeads } from '@/hooks/useLeads';
import { useQuotations, QuotationStatus } from '@/hooks/useQuotations';
import { useQuotationWorkflow } from '@/hooks/useQuotationWorkflow';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/formatters';
import QuotationWorkflowProgress from '@/components/quotations/QuotationWorkflowProgress';
import EntityTimeTracker from '@/components/shared/EntityTimeTracker';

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
  };
}

const WORKFLOW_STAGES: { key: QuotationStatus; label: string; icon: React.ReactNode }[] = [
  { key: 'draft', label: 'Draft', icon: <FileText className="w-4 h-4" /> },
  { key: 'in_review', label: 'Internal Review', icon: <Eye className="w-4 h-4" /> },
  { key: 'sent_to_client', label: 'Sent to Client', icon: <Send className="w-4 h-4" /> },
  { key: 'revised', label: 'Negotiation', icon: <MessageSquare className="w-4 h-4" /> },
  { key: 'approved', label: 'Approved', icon: <ThumbsUp className="w-4 h-4" /> },
  { key: 'rejected', label: 'Rejected', icon: <XCircle className="w-4 h-4" /> },
  { key: 'expired', label: 'Expired', icon: <Clock className="w-4 h-4" /> },
];

const InterestedLeadQuotationPanel: React.FC<InterestedLeadQuotationPanelProps> = ({ lead }) => {
  const { users } = useUsers();
  const { updateLead } = useLeads();
  const { quotations } = useQuotations();
  const { advanceWorkflow } = useQuotationWorkflow();

  const [quotationOwnerId, setQuotationOwnerId] = useState(lead.quotation_owner_id || '');
  const [statusNote, setStatusNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const quotationEligibleStatuses = ['interested', 'won', 'proposal_required', 'proposal_sent', 'negotiation', 'requirement_discussion'];
  const isEligible = quotationEligibleStatuses.includes(lead.call_status);

  // Find quotations linked to this lead
  const leadQuotations = quotations?.filter(q => q.lead_id === lead.id) || [];
  const activeQuotation = leadQuotations.length > 0 ? leadQuotations[0] : null;

  if (!isEligible) {
    return (
      <Card className="border-muted">
        <CardContent className="py-8 text-center text-muted-foreground">
          <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p className="font-medium">Quotation Workflow Not Available</p>
          <p className="text-sm mt-1">Quotation workflow tracking is available when the lead status is Interested, Won, or in Proposal/Negotiation stages.</p>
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
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (newStatus: QuotationStatus) => {
    if (!activeQuotation) return;
    await advanceWorkflow.mutateAsync({
      quotationId: activeQuotation.id,
      newStatus,
      ownerId: quotationOwnerId || undefined,
      leadId: lead.id,
    });
    setStatusNote('');
  };

  const ownerUser = users.find(u => u.id === quotationOwnerId);

  return (
    <div className="space-y-4">
      {/* Status Banner */}
      <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/20">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-amber-600" />
            <div>
              <p className="font-medium text-amber-800 dark:text-amber-200">
                Quotation Workflow Tracking
              </p>
              <p className="text-sm text-amber-700 dark:text-amber-300">
                Track and update quotation progress for this lead. Quotations are created from the Quotation module.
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

      {/* Workflow Progress */}
      {activeQuotation ? (
        <>
          <QuotationWorkflowProgress
            status={activeQuotation.status}
            approvalStatus={activeQuotation.approval_status}
            createdAt={activeQuotation.created_at}
            updatedAt={activeQuotation.updated_at}
          />

          {/* Status Update */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ArrowRight className="w-5 h-5" />
                Update Quotation Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <Label>Move to Status</Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {WORKFLOW_STAGES.map((stage) => {
                    const isCurrent = activeQuotation.status === stage.key;
                    return (
                      <Button
                        key={stage.key}
                        variant={isCurrent ? 'default' : 'outline'}
                        size="sm"
                        disabled={isCurrent || advanceWorkflow.isPending}
                        onClick={() => handleStatusChange(stage.key)}
                        className={cn('text-xs gap-1.5', isCurrent && 'pointer-events-none')}
                      >
                        {stage.icon}
                        {stage.label}
                      </Button>
                    );
                  })}
                </div>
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

              {/* Info notice */}
              <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5" />
                <div className="text-sm text-blue-800 dark:text-blue-200">
                  <p className="font-medium">Auto Task Generation</p>
                  <p>Each status change automatically creates a Sales Task for the assigned user in the My Tasks module.</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quotation Details Summary */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Quotation Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-muted-foreground">Quotation #</span>
                  <p className="font-medium">{activeQuotation.formatted_number || `#${activeQuotation.quotation_number}`}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Status</span>
                  <p><Badge variant="outline">{activeQuotation.status.replace(/_/g, ' ')}</Badge></p>
                </div>
                <div>
                  <span className="text-muted-foreground">Value</span>
                  <p className="font-medium">{activeQuotation.currency} {activeQuotation.total_amount?.toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Created</span>
                  <p className="font-medium">{formatDate(activeQuotation.created_at)}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Last Updated</span>
                  <p className="font-medium">{formatDate(activeQuotation.updated_at)}</p>
                </div>
                {activeQuotation.quotation_owner && (
                  <div>
                    <span className="text-muted-foreground">Owner</span>
                    <p className="font-medium">{activeQuotation.quotation_owner.full_name}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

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
                entityType="quotation"
                entityId={activeQuotation.id}
                entityName={`Quotation ${activeQuotation.formatted_number || activeQuotation.quotation_number} - ${lead.business_name}`}
              />
            </CardContent>
          </Card>

          {/* Activity Summary */}
          {leadQuotations.length > 1 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">All Linked Quotations ({leadQuotations.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {leadQuotations.map(q => (
                  <div key={q.id} className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-medium">{q.formatted_number || `#${q.quotation_number}`}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs capitalize">{q.status.replace(/_/g, ' ')}</Badge>
                      <span className="text-xs text-muted-foreground">{q.currency} {q.total_amount?.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      ) : (
        /* No quotation linked yet */
        <Card className="border-dashed">
          <CardContent className="py-8 text-center text-muted-foreground">
            <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="font-medium">No Quotation Linked</p>
            <p className="text-sm mt-1">
              Create a quotation for this lead from the <span className="font-semibold text-foreground">Quotation module</span>, then return here to track its workflow progress.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default InterestedLeadQuotationPanel;
