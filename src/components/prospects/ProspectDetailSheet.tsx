import React, { useState, useEffect } from 'react';
import ClassificationPanel from '@/components/classification/ClassificationPanel';
import EntityMeetingsPanel from '@/components/meetings/EntityMeetingsPanel';
import { format, formatDistanceToNow } from 'date-fns';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Phone, Mail, MapPin, Calendar, User, Edit, UserCheck,
  Clock, FileText, Activity, Timer, Send, Globe, Download,
} from 'lucide-react';
import { downloadProspectPDF } from '@/lib/entityPdf';
import EntityTimeTracker from '@/components/shared/EntityTimeTracker';
import { type Prospect, PROSPECT_STATUS_LABELS, type ProspectStatus, useProspects, SERVICE_CATEGORY_OPTIONS } from '@/hooks/useProspects';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/contexts/AuthContext';
import { ProspectHistoryDialog } from '@/components/prospects/ProspectHistoryDialog';
import { EntityComments } from '@/components/shared/EntityComments';
import { AssignedUsersSection } from '@/components/shared/AssignedUsersSection';
import AdvancedEmailComposer from '@/components/email/AdvancedEmailComposer';
import EmailHistoryPanel from '@/components/email/EmailHistoryPanel';
import FollowUpAlerts from '@/components/email/FollowUpAlerts';
import AIReplySuggestions from '@/components/email/AIReplySuggestions';
import EmailSyncSetup from '@/components/email/EmailSyncSetup';

const statusVariants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  not_called: 'secondary',
  call_attempted: 'outline',
  connected: 'default',
  contacted: 'default',
  not_reachable: 'destructive',
  interested: 'default',
  not_interested: 'destructive',
  callback_scheduled: 'outline',
  converted_to_lead: 'default',
  do_not_call: 'destructive',
  mail_sent: 'outline',
  follow_up_required: 'outline',
  meeting_scheduled: 'default',
  proposal_sent: 'default',
};

interface ProspectDetailSheetProps {
  prospect: Prospect | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ProspectDetailSheet: React.FC<ProspectDetailSheetProps> = ({ prospect, open, onOpenChange }) => {
  const { role } = useAuth();
  const { updateProspect } = useProspects();
  const { users = [] } = useUsers();
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);
  const [showEmailComposer, setShowEmailComposer] = useState(false);



  const isAdmin = role === 'admin' || role === 'branch_manager' || role === 'sales_manager' || role === 'tenant_admin';

  const [editForm, setEditForm] = useState({
    business_name: '',
    contact_person: '',
    mobile: '',
    email: '',
    city: '',
    website: '',
    notes: '',
    description: '',
    status: '' as ProspectStatus,
  });

  useEffect(() => {
    if (prospect) {
      setEditForm({
        business_name: prospect.business_name,
        contact_person: prospect.contact_person || '',
        mobile: prospect.mobile,
        email: prospect.email || '',
        city: prospect.city || '',
        website: prospect.website || '',
        notes: prospect.notes || '',
        description: prospect.description || '',
        status: prospect.status,
      });
    }
  }, [prospect?.id]);

  if (!prospect) return null;

  const salesUsers = users.filter(u =>
    u.role === 'sales_executive' || u.role === 'sales_manager' || u.role === 'branch_manager'
  );

  const creatorName = prospect.created_by_user_id
    ? users.find(u => u.id === prospect.created_by_user_id)?.full_name || '—'
    : '—';

  const aiLabel = prospect.ai_score !== null
    ? prospect.ai_score >= 80 ? 'HOT' : prospect.ai_score >= 50 ? 'WARM' : 'COLD'
    : null;

  const openEditDialog = () => {
    setEditForm({
      business_name: prospect.business_name,
      contact_person: prospect.contact_person || '',
      mobile: prospect.mobile,
      email: prospect.email || '',
      city: prospect.city || '',
      website: prospect.website || '',
      notes: prospect.notes || '',
      description: prospect.description || '',
      status: prospect.status,
    });
    setShowEditDialog(true);
  };

  const confirmEdit = async () => {
    const websiteFormatted = editForm.website
      ? (editForm.website.startsWith('http') ? editForm.website : `https://${editForm.website}`)
      : null;
    await updateProspect.mutateAsync({
      id: prospect.id,
      business_name: editForm.business_name,
      contact_person: editForm.contact_person || null,
      mobile: editForm.mobile,
      email: editForm.email || null,
      city: editForm.city || null,
      website: websiteFormatted,
      notes: editForm.notes || null,
      description: editForm.description || null,
      status: editForm.status,
    });
    setShowEditDialog(false);
  };



  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-2xl p-0 flex flex-col">
          <SheetHeader className="px-6 pt-6 pb-4 border-b shrink-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <SheetTitle className="text-lg flex items-center gap-2 flex-wrap">
                  {prospect.business_name}
                  <Badge variant="outline" className="text-xs font-mono">#{prospect.prospect_number}</Badge>
                </SheetTitle>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <Badge variant={statusVariants[prospect.status] || 'secondary'}>
                    {PROSPECT_STATUS_LABELS[prospect.status]}
                  </Badge>
                  {prospect.ai_score !== null && aiLabel && (
                    <Badge variant={aiLabel === 'HOT' ? 'destructive' : aiLabel === 'WARM' ? 'default' : 'secondary'}>
                      {aiLabel} ({prospect.ai_score})
                    </Badge>
                  )}
                </div>
                {prospect.contact_person && (
                  <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" /> {prospect.contact_person}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button variant="outline" size="sm" onClick={() => setShowEmailComposer(true)}>
                  <Send className="w-3.5 h-3.5 mr-1" /> Email
                </Button>
                <Button variant="outline" size="sm" onClick={() => downloadProspectPDF(prospect)}>
                  <Download className="w-3.5 h-3.5 mr-1" /> PDF
                </Button>
                <Button variant="outline" size="sm" onClick={openEditDialog}>
                  <Edit className="w-3.5 h-3.5 mr-1" /> Edit
                </Button>
              </div>
            </div>
          </SheetHeader>

          <ScrollArea className="flex-1">
            <div className="px-6 py-4 space-y-4">
              {/* Quick Info Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div className="rounded-lg border p-2.5 flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-muted-foreground">Mobile</p>
                    <p className="text-xs font-medium truncate">{prospect.mobile || '—'}</p>
                  </div>
                </div>
                <div className="rounded-lg border p-2.5 flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-muted-foreground">Email</p>
                    <p className="text-xs font-medium truncate">{prospect.email || '—'}</p>
                  </div>
                </div>
                <div className="rounded-lg border p-2.5 flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-muted-foreground">City</p>
                    <p className="text-xs font-medium truncate">{prospect.city || '—'}</p>
                  </div>
                </div>
                {prospect.website && (
                  <div className="rounded-lg border p-2.5 flex items-center gap-2">
                    <Globe className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] text-muted-foreground">Website</p>
                      <a href={prospect.website} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-primary hover:underline truncate block">
                        {prospect.website.replace(/^https?:\/\//, '')}
                      </a>
                    </div>
                  </div>
                )}
                <div className="rounded-lg border p-2.5 flex items-center gap-2">
                  <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-muted-foreground">Assigned To</p>
                    <p className="text-xs font-medium truncate">
                      {prospect.assigned_user?.full_name
                        || (prospect.prospect_assignments && prospect.prospect_assignments.length > 0
                          ? prospect.prospect_assignments.map(a => a.full_name).join(', ')
                          : 'Unassigned')}
                    </p>
                  </div>
                </div>
                <div className="rounded-lg border p-2.5 flex items-center gap-2">
                  <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-muted-foreground">Created By</p>
                    <p className="text-xs font-medium truncate">{creatorName}</p>
                  </div>
                </div>
                <div className="rounded-lg border p-2.5 flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-muted-foreground">Created</p>
                    <p className="text-xs font-medium">{format(new Date(prospect.created_at), 'MMM d, yyyy')}</p>
                  </div>
                </div>
              </div>

              {/* Tabbed Content */}
              <Tabs defaultValue="details" className="space-y-3">
                <TabsList className="w-full justify-start">
                  <TabsTrigger value="details" className="text-xs">Details</TabsTrigger>
                  <TabsTrigger value="emails" className="text-xs gap-1"><Mail className="h-3 w-3" />Emails</TabsTrigger>
                  <TabsTrigger value="history" className="text-xs">History</TabsTrigger>
                  <TabsTrigger value="time" className="text-xs gap-1"><Timer className="h-3 w-3" />Time</TabsTrigger>
                  <TabsTrigger value="comments" className="text-xs">Comments</TabsTrigger>
                  <TabsTrigger value="activity" className="text-xs">Activity</TabsTrigger>
                  <TabsTrigger value="classify" className="text-xs">Classify</TabsTrigger>
                  <TabsTrigger value="meetings" className="text-xs">Meetings</TabsTrigger>
                </TabsList>
                <TabsContent value="classify" className="mt-0">
                  <ClassificationPanel entityType="prospect" entityId={prospect.id} />
                </TabsContent>
                <TabsContent value="meetings" className="mt-0">
                  <EntityMeetingsPanel entityType="prospect" entityId={prospect.id} entityName={prospect.business_name} />
                </TabsContent>

                <TabsContent value="emails" className="mt-0 space-y-4">
                  <FollowUpAlerts />
                  <AIReplySuggestions
                    lastEmail={null}
                    leadDetails={{ name: prospect.contact_person, company: prospect.business_name }}
                    onUseSuggestion={() => setShowEmailComposer(true)}
                  />
                  <EmailSyncSetup />
                  <EmailHistoryPanel entityType="prospect" entityId={prospect.id} />
                </TabsContent>

                <TabsContent value="details" className="space-y-3 mt-0">
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm">Lead Information</CardTitle></CardHeader>
                    <CardContent className="space-y-2">
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <p className="text-[10px] text-muted-foreground">Business Name</p>
                          <p className="text-xs font-medium">{prospect.business_name}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground">Contact Person</p>
                          <p className="text-xs font-medium">{prospect.contact_person || '—'}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground">Source</p>
                          <p className="text-xs font-medium capitalize">{prospect.source.replace(/_/g, ' ')}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground">Status</p>
                          <Badge variant={statusVariants[prospect.status] || 'secondary'} className="mt-0.5 text-[10px]">
                            {PROSPECT_STATUS_LABELS[prospect.status]}
                          </Badge>
                        </div>
                        {(prospect as any).service_category && (
                          <div>
                            <p className="text-[10px] text-muted-foreground">Service Category</p>
                            <p className="text-xs font-medium">
                              {SERVICE_CATEGORY_OPTIONS.find(o => o.value === (prospect as any).service_category)?.label || (prospect as any).service_category}
                            </p>
                          </div>
                        )}
                        <div>
                          <p className="text-[10px] text-muted-foreground">Call Attempts</p>
                          <p className="text-xs font-medium">{prospect.call_attempt_count}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground">Last Called</p>
                          <p className="text-xs font-medium">
                            {prospect.last_call_date ? format(new Date(prospect.last_call_date), 'MMM d, yyyy') : '—'}
                          </p>
                        </div>
                        {prospect.next_callback_date && (
                          <div className="col-span-2">
                            <p className="text-[10px] text-muted-foreground">Next Callback</p>
                            <p className="text-xs font-medium text-primary">
                              {format(new Date(prospect.next_callback_date), 'MMM d, yyyy HH:mm')}
                            </p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Notes */}
                  {(prospect.description || prospect.notes) && (
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm">Notes & Description</CardTitle></CardHeader>
                      <CardContent className="space-y-2">
                        {prospect.description && (
                          <div>
                            <p className="text-[10px] text-muted-foreground mb-0.5">Description</p>
                            <p className="text-xs whitespace-pre-wrap">{prospect.description}</p>
                          </div>
                        )}
                        {prospect.notes && (
                          <div>
                            <p className="text-[10px] text-muted-foreground mb-0.5">Notes</p>
                            <p className="text-xs whitespace-pre-wrap">{prospect.notes}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* Tags */}
                  {prospect.tags && prospect.tags.length > 0 && (
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm">Tags</CardTitle></CardHeader>
                      <CardContent>
                        <div className="flex flex-wrap gap-1.5">
                          {prospect.tags.map((tag, i) => (
                            <Badge key={i} variant="outline" className="text-[10px]">{tag}</Badge>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  <AssignedUsersSection entityType="prospect" entityId={prospect.id} />

                  {/* AI Score */}
                  {prospect.ai_score !== null && (
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm">AI Intelligence</CardTitle></CardHeader>
                      <CardContent className="space-y-2">
                        <div className="flex items-center gap-3">
                          <div className="text-2xl font-bold">{prospect.ai_score}</div>
                          <div>
                            <Badge variant={aiLabel === 'HOT' ? 'destructive' : aiLabel === 'WARM' ? 'default' : 'secondary'}>
                              {aiLabel}
                            </Badge>
                            <p className="text-[10px] text-muted-foreground mt-0.5">AI Score / 100</p>
                          </div>
                        </div>
                        {prospect.intent_signal && (
                          <div>
                            <p className="text-[10px] text-muted-foreground mb-0.5">Intent Signal</p>
                            <p className="text-xs">{prospect.intent_signal}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* Conversion Info */}
                  {prospect.converted_lead_id && (
                    <Card className="border-green-200 dark:border-green-800">
                      <CardContent className="p-3">
                        <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                          <FileText className="h-4 w-4" />
                          <span className="font-medium text-xs">Converted to Prospect</span>
                        </div>
                        {prospect.converted_at && (
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            Converted on {format(new Date(prospect.converted_at), 'MMM d, yyyy')}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="history" className="mt-0">
                  <Card>
                    <CardContent className="p-4">
                      <Button variant="outline" size="sm" onClick={() => setShowHistoryDialog(true)}>
                        <Clock className="w-3.5 h-3.5 mr-1.5" /> View Full Call History
                      </Button>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="time" className="mt-0">
                  <EntityTimeTracker
                    entityType="prospect"
                    entityId={prospect.id}
                    entityName={prospect.business_name}
                  />
                </TabsContent>

                <TabsContent value="comments" className="mt-0">
                  <EntityComments entityType="prospect" entityId={prospect.id} relatedEntityId={prospect.converted_lead_id} />
                </TabsContent>

                <TabsContent value="activity" className="mt-0">
                  <Card>
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-sm flex items-center gap-2 mb-3">
                        <Activity className="h-3.5 w-3.5" /> Activity Timeline
                      </h3>
                      <div className="relative">
                        <div className="absolute left-3.5 top-0 bottom-0 w-px bg-border" />
                        <div className="space-y-3">
                          <div className="flex items-start gap-2.5 relative">
                            <div className="h-7 w-7 rounded-full bg-background border flex items-center justify-center z-10 shrink-0">
                              <Calendar className="h-3 w-3 text-muted-foreground" />
                            </div>
                            <div className="flex-1 pt-0.5">
                              <p className="text-xs">Lead created</p>
                              <p className="text-[10px] text-muted-foreground">
                                {formatDistanceToNow(new Date(prospect.created_at), { addSuffix: true })}
                              </p>
                            </div>
                          </div>
                          {prospect.last_call_date && (
                            <div className="flex items-start gap-2.5 relative">
                              <div className="h-7 w-7 rounded-full bg-background border flex items-center justify-center z-10 shrink-0">
                                <Phone className="h-3 w-3 text-blue-500" />
                              </div>
                              <div className="flex-1 pt-0.5">
                                <p className="text-xs">Last called</p>
                                <p className="text-[10px] text-muted-foreground">
                                  {formatDistanceToNow(new Date(prospect.last_call_date), { addSuffix: true })}
                                </p>
                              </div>
                            </div>
                          )}
                          {prospect.converted_at && (
                            <div className="flex items-start gap-2.5 relative">
                              <div className="h-7 w-7 rounded-full bg-background border flex items-center justify-center z-10 shrink-0">
                                <FileText className="h-3 w-3 text-green-500" />
                              </div>
                              <div className="flex-1 pt-0.5">
                                <p className="text-xs">Converted to Prospect</p>
                                <p className="text-[10px] text-muted-foreground">
                                  {formatDistanceToNow(new Date(prospect.converted_at), { addSuffix: true })}
                                </p>
                              </div>
                            </div>
                          )}
                          <div className="flex items-start gap-2.5 relative">
                            <div className="h-7 w-7 rounded-full bg-background border flex items-center justify-center z-10 shrink-0">
                              <Edit className="h-3 w-3 text-muted-foreground" />
                            </div>
                            <div className="flex-1 pt-0.5">
                              <p className="text-xs">Last updated</p>
                              <p className="text-[10px] text-muted-foreground">
                                {formatDistanceToNow(new Date(prospect.updated_at), { addSuffix: true })}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Lead</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2 max-h-[60vh] overflow-y-auto">
            <div>
              <Label>Business Name *</Label>
              <Input value={editForm.business_name} onChange={e => setEditForm(f => ({ ...f, business_name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Contact Person</Label>
                <Input value={editForm.contact_person} onChange={e => setEditForm(f => ({ ...f, contact_person: e.target.value }))} />
              </div>
              <div>
                <Label>Mobile *</Label>
                <Input value={editForm.mobile} onChange={e => setEditForm(f => ({ ...f, mobile: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Email</Label>
                <Input value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div>
                <Label>City</Label>
                <Input value={editForm.city} onChange={e => setEditForm(f => ({ ...f, city: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Website</Label>
              <Input value={editForm.website} onChange={e => setEditForm(f => ({ ...f, website: e.target.value }))} placeholder="www.example.com" />
            </div>
            <div>
              <Label>Status</Label>
              <Select value={editForm.status} onValueChange={v => setEditForm(f => ({ ...f, status: v as ProspectStatus }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PROSPECT_STATUS_LABELS).map(([val, label]) => (
                    <SelectItem key={val} value={val}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} rows={3} />
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea value={editForm.notes} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>Cancel</Button>
            <Button onClick={confirmEdit} disabled={!editForm.business_name || !editForm.mobile || updateProspect.isPending}>
              {updateProspect.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>




      {/* History Dialog */}
      <ProspectHistoryDialog
        open={showHistoryDialog}
        onOpenChange={setShowHistoryDialog}
        prospectId={prospect.id}
        prospectName={prospect.business_name}
      />

      <AdvancedEmailComposer
        open={showEmailComposer}
        onOpenChange={setShowEmailComposer}
        defaultTo={prospect.email || ''}
        entityType="prospect"
        entityId={prospect.id}
        entityName={prospect.business_name}
        contactName={prospect.contact_person || ''}
        onSent={() => {}}
      />
    </>
  );
};

export default ProspectDetailSheet;
