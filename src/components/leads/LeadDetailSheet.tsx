import React, { useState } from 'react';
import ClassificationPanel from '@/components/classification/ClassificationPanel';
import EntityMeetingsPanel from '@/components/meetings/EntityMeetingsPanel';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import LinkedAgreementsPanel from '@/components/agreements/LinkedAgreementsPanel';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Building2, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Globe,
  Calendar, 
  ArrowRightCircle,
  Pencil,
  ClipboardList,
  MessageSquare,
  Timer,
  Brain,
  Wand2,
  FileText,
  Send,
  Wrench,
  Download,
} from 'lucide-react';
import { downloadLeadPDF } from '@/lib/entityPdf';
import EntityTimeTracker from '@/components/shared/EntityTimeTracker';
import { formatDate, formatPhone, formatCurrency, formatDateTime } from '@/lib/formatters';
import { LEAD_SOURCE_LABELS, CALL_STATUS_LABELS, LEAD_PRIORITY_LABELS } from '@/types/crm';
import StatusBadge from '@/components/common/StatusBadge';
import { getCallStatusVariant } from '@/lib/statusUtils';
import { AssignedUsersSection } from '@/components/shared/AssignedUsersSection';
import LeadTasksPanel from './LeadTasksPanel';
import { EntityComments } from '@/components/shared/EntityComments';
import { LeadAgingBadge } from './LeadAgingBadge';
import { AIConversationSummary } from '@/components/ai/AIConversationSummary';
import { SmartAssignmentEngine } from './SmartAssignmentEngine';
import InterestedLeadQuotationPanel from './InterestedLeadQuotationPanel';
import AdvancedEmailComposer from '@/components/email/AdvancedEmailComposer';
import EmailHistoryPanel from '@/components/email/EmailHistoryPanel';
import FollowUpAlerts from '@/components/email/FollowUpAlerts';
import AIReplySuggestions from '@/components/email/AIReplySuggestions';
import LeadScoreBadge from '@/components/email/LeadScoreBadge';
import LeadEngagementScorecard from '@/components/email/LeadEngagementScorecard';
import EmailSyncSetup from '@/components/email/EmailSyncSetup';
import EntityVisitsPanel from '@/components/shared/EntityVisitsPanel';

interface LeadDetailSheetProps {
  lead: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
  onConvert: () => void;
  canConvert?: boolean;
}

const LeadDetailSheet: React.FC<LeadDetailSheetProps> = ({
  lead,
  open,
  onOpenChange,
  onEdit,
  onConvert,
  canConvert = false,
}) => {
  const [showEmailComposer, setShowEmailComposer] = useState(false);

  // Fetch profile names for created_by and last_updated_by
  const { data: createdByProfile } = useQuery({
    queryKey: ['profile', lead?.created_by_user_id],
    queryFn: async () => {
      if (!lead?.created_by_user_id) return null;
      const { data } = await supabase.from('profiles').select('full_name').eq('id', lead.created_by_user_id).single();
      return data;
    },
    enabled: !!lead?.created_by_user_id,
  });

  const { data: updatedByProfile } = useQuery({
    queryKey: ['profile', lead?.last_updated_by],
    queryFn: async () => {
      if (!lead?.last_updated_by) return null;
      const { data } = await supabase.from('profiles').select('full_name').eq('id', lead.last_updated_by).single();
      return data;
    },
    enabled: !!lead?.last_updated_by,
  });

  if (!lead) return null;

  const canConvertByStatus =
    lead.call_status === 'interested' ||
    lead.call_status === 'won';

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader className="pb-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Prospect #{lead.lead_number}
            </SheetTitle>
            <div className="flex items-center gap-2">
              {lead.prospect_id && lead.call_status === 'new' ? (
                <Badge className="bg-blue-600 hover:bg-blue-700 text-white text-[11px] px-2 py-0.5 font-medium">
                  Converted to Prospect
                </Badge>
              ) : (
                <StatusBadge 
                  status={CALL_STATUS_LABELS[lead.call_status as keyof typeof CALL_STATUS_LABELS]} 
                  variant={getCallStatusVariant(lead.call_status)} 
                />
              )}
              <LeadAgingBadge
                lastActivityDate={lead.updated_at}
                createdAt={lead.created_at}
                compact
              />
              <LeadScoreBadge leadId={lead.id} compact />
            </div>
          </div>
        </SheetHeader>

        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={onEdit}>
              <Pencil className="w-4 h-4 mr-2" />
              Edit
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowEmailComposer(true)}>
              <Send className="w-4 h-4 mr-2" />
              Send Email
            </Button>
            <Button variant="outline" size="sm" onClick={() => downloadLeadPDF(lead)}>
              <Download className="w-4 h-4 mr-2" />
              Download PDF
            </Button>
            {canConvert && canConvertByStatus && (
              <Button size="sm" onClick={onConvert}>
                <ArrowRightCircle className="w-4 h-4 mr-2" />
                Convert to Deal
              </Button>
            )}
          </div>

          <Tabs defaultValue="details">
            <div className="overflow-x-auto -mx-1 px-1">
              <TabsList className="inline-flex h-9 w-max gap-0.5 p-1">
                <TabsTrigger value="details" className="text-xs px-2.5 py-1.5">Details</TabsTrigger>
                <TabsTrigger value="quotation" className="text-xs px-2.5 py-1.5">
                  <FileText className="h-3 w-3 mr-1" />Quote
                </TabsTrigger>
                <TabsTrigger value="tasks" className="text-xs px-2.5 py-1.5">Tasks</TabsTrigger>
                <TabsTrigger value="emails" className="text-xs px-2.5 py-1.5">
                  <Mail className="h-3 w-3 mr-1" />Emails
                </TabsTrigger>
                <TabsTrigger value="visits" className="text-xs px-2.5 py-1.5">
                  <Wrench className="h-3 w-3 mr-1" />Visits
                </TabsTrigger>
                <TabsTrigger value="time" className="text-xs px-2.5 py-1.5">
                  <Timer className="h-3 w-3 mr-1" />Time
                </TabsTrigger>
                <TabsTrigger value="comments" className="text-xs px-2.5 py-1.5">Comments</TabsTrigger>
                <TabsTrigger value="ai" className="text-xs px-2.5 py-1.5">
                  <Brain className="h-3 w-3 mr-1" />AI
                </TabsTrigger>
                <TabsTrigger value="assign" className="text-xs px-2.5 py-1.5">
                  <Wand2 className="h-3 w-3 mr-1" />Assign
                </TabsTrigger>
                <TabsTrigger value="history" className="text-xs px-2.5 py-1.5">History</TabsTrigger>
                <TabsTrigger value="classification" className="text-xs px-2.5 py-1.5">Classify</TabsTrigger>
                <TabsTrigger value="meetings" className="text-xs px-2.5 py-1.5">Meetings</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="classification" className="mt-4">
              <ClassificationPanel entityType="lead" entityId={lead.id} />
            </TabsContent>
            <TabsContent value="meetings" className="mt-4">
              <EntityMeetingsPanel entityType="lead" entityId={lead.id} entityName={lead.business_name} />
            </TabsContent>

            <TabsContent value="quotation" className="mt-4">
              <InterestedLeadQuotationPanel lead={lead} />
            </TabsContent>

            <TabsContent value="time" className="mt-4">
              <EntityTimeTracker
                entityType="lead"
                entityId={lead.id}
                entityName={`Prospect #${lead.lead_number} - ${lead.business_name}`}
              />
            </TabsContent>

            <TabsContent value="details" className="space-y-4 mt-4">
              {/* Business Info */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Business Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium">{lead.business_name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span>{lead.contact_person}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span>{formatPhone(lead.mobile)}</span>
                  </div>
                  {lead.email && (
                    <div className="flex items-center gap-3">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      <span>{lead.email}</span>
                    </div>
                  )}
                  {lead.website && (
                    <div className="flex items-center gap-3">
                      <Globe className="w-4 h-4 text-muted-foreground" />
                      <a 
                        href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-primary hover:underline truncate"
                      >
                        {lead.website}
                      </a>
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    <span>{lead.city}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Prospect Details */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Prospect Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Source</span>
                      <p className="font-medium">
                        {LEAD_SOURCE_LABELS[lead.lead_source as keyof typeof LEAD_SOURCE_LABELS]}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Created</span>
                      <p className="font-medium">{formatDateTime(lead.created_at)}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Last Updated</span>
                      <p className="font-medium">{formatDateTime(lead.updated_at)}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Created By</span>
                      <p className="font-medium">{createdByProfile?.full_name || '—'}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Updated By</span>
                      <p className="font-medium">{updatedByProfile?.full_name || '—'}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Priority</span>
                      <p className="font-medium">
                        <Badge variant={
                          lead.lead_priority === 'high' ? 'destructive' : 
                          lead.lead_priority === 'medium' ? 'default' : 'secondary'
                        }>
                          {LEAD_PRIORITY_LABELS[lead.lead_priority] || 'Medium'}
                        </Badge>
                      </p>
                    </div>
                    {lead.expected_amount && (
                      <div>
                        <span className="text-muted-foreground">Expected Value</span>
                        <p className="font-medium">
                          {formatCurrency(lead.expected_amount)}
                        </p>
                      </div>
                    )}
                    {lead.probability != null && (
                      <div>
                        <span className="text-muted-foreground">Probability</span>
                        <p className="font-medium">{lead.probability}%</p>
                      </div>
                    )}
                    {lead.next_followup_date && (
                      <div>
                        <span className="text-muted-foreground">Next Follow-up</span>
                        <p className="font-medium">{formatDate(lead.next_followup_date)}</p>
                      </div>
                    )}
                  </div>
                  {lead.remarks && (
                    <div className="pt-2 border-t">
                      <span className="text-sm text-muted-foreground">Remarks</span>
                      <p className="mt-1 text-sm">{lead.remarks}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Customer Requirement */}
              {lead.customer_requirement && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <ClipboardList className="w-4 h-4" />
                      Customer Requirement
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm whitespace-pre-wrap">{lead.customer_requirement}</p>
                  </CardContent>
                </Card>
              )}

              {/* Multi-user assignment */}
              <AssignedUsersSection entityType="lead" entityId={lead.id} />

              {/* Linked Agreements (read-only reference) */}
              <LinkedAgreementsPanel link="lead_id" entityId={lead.id} />
            </TabsContent>

            <TabsContent value="tasks" className="mt-4">
              <LeadTasksPanel
                leadId={lead.id}
                leadName={`Prospect #${lead.lead_number}: ${lead.business_name}`}
              />
            </TabsContent>

            <TabsContent value="comments" className="mt-4">
              <EntityComments entityType="lead" entityId={lead.id} relatedEntityId={lead.prospect_id} />
            </TabsContent>

            <TabsContent value="ai" className="mt-4">
              <AIConversationSummary
                entityType="lead"
                entityId={lead.id}
                entityName={lead.business_name}
                notes={lead.remarks}
                status={lead.call_status}
              />
            </TabsContent>

            <TabsContent value="assign" className="mt-4">
              <SmartAssignmentEngine
                leadId={lead.id}
                leadCity={lead.city}
                leadServiceCategory={lead.client_category}
                leadSource={lead.lead_source}
                currentAssigneeId={lead.assigned_to}
              />
            </TabsContent>

            <TabsContent value="emails" className="mt-4 space-y-4">
              <FollowUpAlerts />
              <AIReplySuggestions
                lastEmail={null}
                leadDetails={{ name: lead.contact_person, company: lead.business_name, status: lead.call_status }}
                onUseSuggestion={(s) => {
                  setShowEmailComposer(true);
                }}
              />
              <LeadEngagementScorecard leadId={lead.id} />
              <EmailSyncSetup />
              <EmailHistoryPanel entityType="lead" entityId={lead.id} />
            </TabsContent>

            <TabsContent value="visits" className="mt-4">
              <EntityVisitsPanel entityType="lead" entityId={lead.id} entityName={lead.business_name} clientId={lead.client_id} />
            </TabsContent>

            <TabsContent value="history" className="mt-4">
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  <Calendar className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>Activity history coming soon</p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>

      <AdvancedEmailComposer
        open={showEmailComposer}
        onOpenChange={setShowEmailComposer}
        defaultTo={lead.email || ''}
        entityType="lead"
        entityId={lead.id}
        entityName={lead.business_name}
        contactName={lead.contact_person}
        onSent={() => {}}
      />
    </Sheet>
  );
};

export default LeadDetailSheet;
