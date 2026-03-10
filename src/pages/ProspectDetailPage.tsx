import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import {
  ArrowLeft, Building2, Phone, Mail, MapPin, Calendar, User, Edit, UserCheck,
  Clock, FileText, MessageSquare, Activity, Timer,
} from 'lucide-react';
import EntityTimeTracker from '@/components/shared/EntityTimeTracker';
import { format, formatDistanceToNow } from 'date-fns';
import { useProspects, PROSPECT_STATUS_LABELS, type ProspectStatus } from '@/hooks/useProspects';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/contexts/AuthContext';
import TaskUserAssignment from '@/components/tasks/TaskUserAssignment';
import { ProspectHistoryDialog } from '@/components/prospects/ProspectHistoryDialog';
import { EntityComments } from '@/components/shared/EntityComments';
import { AssignedUsersSection } from '@/components/shared/AssignedUsersSection';
import { SERVICE_CATEGORY_OPTIONS } from '@/hooks/useProspects';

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

const ProspectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { role } = useAuth();
  const { prospects, isLoading, updateProspect } = useProspects();
  const { users = [] } = useUsers();
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [assignUserId, setAssignUserId] = useState('');

  const isAdmin = role === 'admin' || role === 'branch_manager' || role === 'sales_manager' || role === 'tenant_admin';

  const prospect = prospects.find(p => p.id === id);

  const [editForm, setEditForm] = useState({
    business_name: '',
    contact_person: '',
    mobile: '',
    email: '',
    city: '',
    notes: '',
    description: '',
    status: '' as ProspectStatus,
  });

  const openEditDialog = () => {
    if (!prospect) return;
    setEditForm({
      business_name: prospect.business_name,
      contact_person: prospect.contact_person || '',
      mobile: prospect.mobile,
      email: prospect.email || '',
      city: prospect.city || '',
      notes: prospect.notes || '',
      description: prospect.description || '',
      status: prospect.status,
    });
    setShowEditDialog(true);
  };

  const confirmEdit = async () => {
    if (!prospect) return;
    await updateProspect.mutateAsync({
      id: prospect.id,
      business_name: editForm.business_name,
      contact_person: editForm.contact_person || null,
      mobile: editForm.mobile,
      email: editForm.email || null,
      city: editForm.city || null,
      notes: editForm.notes || null,
      description: editForm.description || null,
      status: editForm.status,
    });
    setShowEditDialog(false);
  };

  const openAssignDialog = () => {
    if (!prospect) return;
    setAssignUserId(prospect.assigned_sales_executive_id || '');
    setShowAssignDialog(true);
  };

  const confirmAssign = async () => {
    if (!prospect) return;
    await updateProspect.mutateAsync({
      id: prospect.id,
      assigned_sales_executive_id: assignUserId || null,
    });
    setShowAssignDialog(false);
  };

  const salesUsers = users.filter(u =>
    u.role === 'sales_executive' || u.role === 'sales_manager' || u.role === 'branch_manager'
  );

  const creatorName = prospect?.created_by_user_id
    ? users.find(u => u.id === prospect.created_by_user_id)?.full_name || '—'
    : '—';

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </MainLayout>
    );
  }

  if (!prospect) {
    return (
      <MainLayout>
        <div className="text-center py-20">
          <Building2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-lg font-semibold mb-2">Prospect Not Found</h2>
          <Button variant="outline" onClick={() => navigate('/prospect-intelligence')}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Prospects
          </Button>
        </div>
      </MainLayout>
    );
  }

  const aiLabel = prospect.ai_score !== null
    ? prospect.ai_score >= 80 ? 'HOT' : prospect.ai_score >= 50 ? 'WARM' : 'COLD'
    : null;

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-bold">{prospect.business_name}</h1>
                <Badge variant={statusVariants[prospect.status] || 'secondary'}>
                  {PROSPECT_STATUS_LABELS[prospect.status]}
                </Badge>
                {prospect.ai_score !== null && aiLabel && (
                  <Badge variant={aiLabel === 'HOT' ? 'destructive' : aiLabel === 'WARM' ? 'default' : 'secondary'}>
                    {aiLabel} ({prospect.ai_score})
                  </Badge>
                )}
                <Badge variant="outline" className="text-xs">#{prospect.prospect_number}</Badge>
              </div>
              {prospect.contact_person && (
                <p className="text-muted-foreground mt-1 flex items-center gap-2">
                  <User className="w-4 h-4" /> {prospect.contact_person}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={openEditDialog}>
              <Edit className="w-4 h-4 mr-1" /> Edit
            </Button>
            {isAdmin && (
              <Button variant="outline" size="sm" onClick={openAssignDialog}>
                <UserCheck className="w-4 h-4 mr-1" /> Assign
              </Button>
            )}
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <Card>
            <CardContent className="p-3 flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Mobile</p>
                <p className="text-sm font-medium">{prospect.mobile || '—'}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 flex items-center gap-2">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="text-sm font-medium truncate max-w-[150px]">{prospect.email || '—'}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">City</p>
                <p className="text-sm font-medium">{prospect.city || '—'}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Assigned To</p>
                <p className="text-sm font-medium">{prospect.assigned_user?.full_name || 'Unassigned'}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Created By</p>
                <p className="text-sm font-medium">{creatorName}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Created</p>
                <p className="text-sm font-medium">{format(new Date(prospect.created_at), 'MMM d, yyyy')}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabbed Content */}
        <Tabs defaultValue="details" className="space-y-4">
          <TabsList>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="history">Call History</TabsTrigger>
            <TabsTrigger value="time" className="gap-1"><Timer className="h-3 w-3" />Time</TabsTrigger>
            <TabsTrigger value="comments">Comments</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
          </TabsList>

          <TabsContent value="time">
            {prospect && (
              <EntityTimeTracker
                entityType="prospect"
                entityId={prospect.id}
                entityName={`${prospect.business_name}`}
              />
            )}
          </TabsContent>

          <TabsContent value="details">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader><CardTitle className="text-sm">Prospect Information</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground">Business Name</p>
                      <p className="font-medium">{prospect.business_name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Contact Person</p>
                      <p className="font-medium">{prospect.contact_person || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Source</p>
                      <p className="font-medium capitalize">{prospect.source.replace(/_/g, ' ')}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Status</p>
                      <Badge variant={statusVariants[prospect.status] || 'secondary'} className="mt-0.5">
                        {PROSPECT_STATUS_LABELS[prospect.status]}
                      </Badge>
                    </div>
                    {(prospect as any).service_category && (
                      <div>
                        <p className="text-xs text-muted-foreground">Service Category</p>
                        <p className="font-medium">
                          {SERVICE_CATEGORY_OPTIONS.find(o => o.value === (prospect as any).service_category)?.label || (prospect as any).service_category}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-xs text-muted-foreground">Call Attempts</p>
                      <p className="font-medium">{prospect.call_attempt_count}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Last Called</p>
                      <p className="font-medium">
                        {prospect.last_call_date
                          ? format(new Date(prospect.last_call_date), 'MMM d, yyyy')
                          : '—'}
                      </p>
                    </div>
                    {prospect.next_callback_date && (
                      <div className="col-span-2">
                        <p className="text-xs text-muted-foreground">Next Callback</p>
                        <p className="font-medium text-primary">
                          {format(new Date(prospect.next_callback_date), 'MMM d, yyyy HH:mm')}
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-sm">Notes & Description</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  {prospect.description && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Description</p>
                      <p className="text-sm whitespace-pre-wrap">{prospect.description}</p>
                    </div>
                  )}
                  {prospect.notes && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Notes</p>
                      <p className="text-sm whitespace-pre-wrap">{prospect.notes}</p>
                    </div>
                  )}
                  {!prospect.description && !prospect.notes && (
                    <p className="text-sm text-muted-foreground italic">No notes or description added</p>
                  )}
                </CardContent>
              </Card>

              {/* Tags */}
              {prospect.tags && prospect.tags.length > 0 && (
                <Card>
                  <CardHeader><CardTitle className="text-sm">Tags</CardTitle></CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {prospect.tags.map((tag, i) => (
                        <Badge key={i} variant="outline">{tag}</Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Assigned Users */}
              <AssignedUsersSection entityType="prospect" entityId={prospect.id} />

              {/* AI Score */}
              {prospect.ai_score !== null && (
                <Card>
                  <CardHeader><CardTitle className="text-sm">AI Intelligence</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="text-3xl font-bold">{prospect.ai_score}</div>
                      <div>
                        <Badge variant={aiLabel === 'HOT' ? 'destructive' : aiLabel === 'WARM' ? 'default' : 'secondary'}>
                          {aiLabel}
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">AI Score / 100</p>
                      </div>
                    </div>
                    {prospect.intent_signal && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Intent Signal</p>
                        <p className="text-sm">{prospect.intent_signal}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Conversion Info */}
              {prospect.converted_lead_id && (
                <Card className="border-green-200 bg-green-50/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 text-green-700">
                      <FileText className="h-4 w-4" />
                      <span className="font-medium text-sm">Converted to Lead</span>
                    </div>
                    {prospect.converted_at && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Converted on {format(new Date(prospect.converted_at), 'MMM d, yyyy')}
                      </p>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-2"
                      onClick={() => navigate('/leads')}
                    >
                      View Lead
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="history">
            <Card>
              <CardContent className="p-6">
                <Button variant="outline" onClick={() => setShowHistoryDialog(true)}>
                  <Clock className="w-4 h-4 mr-2" /> View Full Call History
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="comments">
            <EntityComments entityType="prospect" entityId={prospect.id} />
          </TabsContent>

          <TabsContent value="activity">
            <Card>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Activity className="h-4 w-4" /> Activity Timeline
                  </h3>
                  <div className="relative">
                    <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
                    <div className="space-y-3">
                      <div className="flex items-start gap-3 relative">
                        <div className="h-8 w-8 rounded-full bg-background border flex items-center justify-center z-10 shrink-0">
                          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                        </div>
                        <div className="flex-1 pt-1">
                          <p className="text-sm">Prospect created</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(prospect.created_at), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                      {prospect.last_call_date && (
                        <div className="flex items-start gap-3 relative">
                          <div className="h-8 w-8 rounded-full bg-background border flex items-center justify-center z-10 shrink-0">
                            <Phone className="h-3.5 w-3.5 text-blue-500" />
                          </div>
                          <div className="flex-1 pt-1">
                            <p className="text-sm">Last called</p>
                            <p className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(prospect.last_call_date), { addSuffix: true })}
                            </p>
                          </div>
                        </div>
                      )}
                      {prospect.converted_at && (
                        <div className="flex items-start gap-3 relative">
                          <div className="h-8 w-8 rounded-full bg-background border flex items-center justify-center z-10 shrink-0">
                            <FileText className="h-3.5 w-3.5 text-green-500" />
                          </div>
                          <div className="flex-1 pt-1">
                            <p className="text-sm">Converted to Lead</p>
                            <p className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(prospect.converted_at), { addSuffix: true })}
                            </p>
                          </div>
                        </div>
                      )}
                      <div className="flex items-start gap-3 relative">
                        <div className="h-8 w-8 rounded-full bg-background border flex items-center justify-center z-10 shrink-0">
                          <Edit className="h-3.5 w-3.5 text-muted-foreground" />
                        </div>
                        <div className="flex-1 pt-1">
                          <p className="text-sm">Last updated</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(prospect.updated_at), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Prospect</DialogTitle>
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
              <Label>Status</Label>
              <Select value={editForm.status} onValueChange={v => setEditForm(f => ({ ...f, status: v as ProspectStatus }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PROSPECT_STATUS_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} rows={2} />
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

      {/* Assign Dialog */}
      <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{prospect.assigned_sales_executive_id ? 'Reassign' : 'Assign'} Prospect</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Select a user to assign <strong>{prospect.business_name}</strong> to:
            </p>
            <Select value={assignUserId} onValueChange={setAssignUserId}>
              <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
              <SelectContent>
                {salesUsers.map(u => (
                  <SelectItem key={u.id} value={u.id}>{u.full_name} ({u.role})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAssignDialog(false)}>Cancel</Button>
            <Button onClick={confirmAssign} disabled={updateProspect.isPending}>
              {updateProspect.isPending ? 'Assigning...' : 'Assign'}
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
    </MainLayout>
  );
};

export default ProspectDetailPage;
