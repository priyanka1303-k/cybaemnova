import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  MapPin, Calendar, Clock, User, CheckCircle2, AlertCircle,
  Truck, Wrench, ArrowRight, Plus, Loader2, Pencil, Users,
} from 'lucide-react';
import { formatDate, formatDateTime } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MultiSelect } from '@/components/ui/multi-select';
import { toast } from 'sonner';

interface EntityVisitsPanelProps {
  entityType: 'lead' | 'deal' | 'client';
  entityId: string;
  entityName?: string;
  clientId?: string;
}

const STATUS_CONFIG: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ElementType }> = {
  scheduled: { label: 'Scheduled', variant: 'outline', icon: Calendar },
  assigned: { label: 'Assigned', variant: 'secondary', icon: User },
  in_transit: { label: 'In Transit', variant: 'default', icon: Truck },
  on_site: { label: 'On Site', variant: 'default', icon: MapPin },
  completed: { label: 'Completed', variant: 'secondary', icon: CheckCircle2 },
  cancelled: { label: 'Cancelled', variant: 'destructive', icon: AlertCircle },
  rescheduled: { label: 'Rescheduled', variant: 'outline', icon: Clock },
};

const PRIORITY_COLORS: Record<string, string> = {
  high: 'text-destructive',
  medium: 'text-amber-500',
  low: 'text-muted-foreground',
  urgent: 'text-destructive font-bold',
};

const VISIT_TYPES = [
  { value: 'installation', label: 'Installation' },
  { value: 'support', label: 'Support' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'demo', label: 'Demo' },
  { value: 'inspection', label: 'Inspection' },
];

const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

interface QuickVisitForm {
  visit_title: string;
  visit_type: string;
  priority: string;
  client_ids: string[];
  visit_date: string;
  scheduled_time: string;
  location: string;
  problem_description: string;
}

const emptyForm: QuickVisitForm = {
  visit_title: '',
  visit_type: 'support',
  priority: 'medium',
  client_ids: [],
  visit_date: new Date().toISOString().split('T')[0],
  scheduled_time: '',
  location: '',
  problem_description: '',
};

const EntityVisitsPanel: React.FC<EntityVisitsPanelProps> = ({ entityType, entityId, entityName, clientId }) => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<QuickVisitForm>({
    ...emptyForm,
    client_ids: entityType === 'client' ? [entityId] : (clientId ? [clientId] : []),
  });
  const [isCreating, setIsCreating] = useState(false);
  const [editVisit, setEditVisit] = useState<any | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [editAssignees, setEditAssignees] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const { data: clientsList = [] } = useQuery({
    queryKey: ['clients-for-entity-visits', tenant?.id],
    queryFn: async () => {
      if (!tenant?.id) return [];
      const { data } = await supabase.from('clients').select('id, business_name').order('business_name');
      return data || [];
    },
    enabled: !!tenant?.id,
  });

  // Tenant users for multi-assignment picker
  const { data: tenantUsers = [] } = useQuery({
    queryKey: ['tenant-users-for-visits', tenant?.id],
    queryFn: async () => {
      if (!tenant?.id) return [];
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, email, is_active, lifecycle_state, deleted_at')
        .eq('tenant_id', tenant.id)
        .order('full_name');
      const { filterActiveUsers } = await import('@/lib/itsm/filterDeletedUsers');
      return filterActiveUsers(data || []);
    },
    enabled: !!tenant?.id,
  });

  const { data: visits = [], isLoading } = useQuery({
    queryKey: ['entity-visits', entityType, entityId, tenant?.id],
    queryFn: async () => {
      if (!tenant?.id || !entityId) return [];

      const column = entityType === 'lead' ? 'lead_id' : entityType === 'deal' ? 'deal_id' : 'client_id';
      const { data, error } = await supabase
        .from('field_service_visits')
        .select('id, visit_title, visit_date, scheduled_time, status, priority, visit_type, location, assigned_user_id, check_in_time, check_out_time, problem_description, work_done_summary, issue_resolved')
        .eq('tenant_id', tenant.id)
        .eq(column, entityId)
        .order('visit_date', { ascending: false });

      if (error) throw error;

      const userIds = [...new Set((data || []).filter(v => v.assigned_user_id).map(v => v.assigned_user_id!))];
      const userMap = new Map<string, string>();
      if (userIds.length > 0) {
        const { data: profiles } = await supabase.from('profiles').select('id, full_name').in('id', userIds);
        (profiles || []).forEach(p => userMap.set(p.id, p.full_name || 'Unknown'));
      }

      return (data || []).map(v => ({
        ...v,
        engineer_name: v.assigned_user_id ? userMap.get(v.assigned_user_id) || null : null,
      }));
    },
    enabled: !!tenant?.id && !!entityId,
  });

  const handleCreateVisit = async () => {
    if (!form.visit_date) {
      toast.error('Visit date is required');
      return;
    }
    if (!tenant?.id) return;

    const targetClients = form.client_ids.length > 0
      ? form.client_ids
      : [entityType === 'client' ? entityId : (clientId || null)];

    setIsCreating(true);
    try {
      const rows = targetClients.map(cId => {
        const cObj = clientsList.find((c: any) => c.id === cId);
        return {
          visit_title: form.visit_title
            ? (targetClients.length > 1 && cObj ? `${form.visit_title} (${cObj.business_name})` : form.visit_title)
            : `${entityType === 'lead' ? 'Lead' : entityType === 'deal' ? 'Deal' : 'Client'} Visit${cObj ? ` - ${cObj.business_name}` : ''}`,
          visit_type: form.visit_type,
          priority: form.priority,
          visit_date: form.visit_date,
          scheduled_time: form.scheduled_time || null,
          location: form.location || null,
          problem_description: form.problem_description || null,
          status: 'scheduled',
          tenant_id: tenant.id,
          client_id: cId,
          lead_id: entityType === 'lead' ? entityId : null,
          deal_id: entityType === 'deal' ? entityId : null,
          assigned_user_id: user?.id || null,
          created_by: user?.id || null,
          assigned_by: user?.id || null,
        };
      });

      const { error } = await supabase
        .from('field_service_visits')
        .insert(rows as any);

      if (error) throw error;

      setShowCreate(false);
      setForm({ ...emptyForm, client_ids: entityType === 'client' ? [entityId] : (clientId ? [clientId] : []) });
      queryClient.invalidateQueries({ queryKey: ['entity-visits', entityType, entityId] });
      queryClient.invalidateQueries({ queryKey: ['field-service-visits'] });
      toast.success(`${rows.length} visit${rows.length > 1 ? 's' : ''} scheduled successfully`);
    } catch (e: any) {
      toast.error(e.message || 'Failed to schedule visit');
    } finally {
      setIsCreating(false);
    }
  };

  const openEdit = async (visit: any) => {
    setEditVisit(visit);
    setEditForm({
      visit_title: visit.visit_title || '',
      visit_type: visit.visit_type || 'support',
      priority: visit.priority || 'medium',
      visit_date: visit.visit_date || '',
      scheduled_time: visit.scheduled_time ? String(visit.scheduled_time).slice(11, 16) : '',
      location: visit.location || '',
      problem_description: visit.problem_description || '',
      status: visit.status || 'scheduled',
      work_done_summary: visit.work_done_summary || '',
    });
    // load current assignees
    const { data } = await supabase
      .from('visit_engineer_assignments')
      .select('engineer_id')
      .eq('visit_id', visit.id);
    const ids = (data || []).map((r: any) => r.engineer_id);
    if (visit.assigned_user_id && !ids.includes(visit.assigned_user_id)) ids.unshift(visit.assigned_user_id);
    setEditAssignees(ids);
  };

  const handleSaveEdit = async () => {
    if (!editVisit || !tenant?.id) return;
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('field_service_visits')
        .update({
          visit_title: editForm.visit_title || null,
          visit_type: editForm.visit_type,
          priority: editForm.priority,
          visit_date: editForm.visit_date,
          scheduled_time: editForm.scheduled_time
            ? new Date(`${editForm.visit_date}T${editForm.scheduled_time}`).toISOString()
            : null,
          location: editForm.location || null,
          problem_description: editForm.problem_description || null,
          work_done_summary: editForm.work_done_summary || null,
          status: editForm.status,
          assigned_user_id: editAssignees[0] || null,
        })
        .eq('id', editVisit.id);
      if (error) throw error;

      // Reconcile multi-assignees
      await supabase.from('visit_engineer_assignments').delete().eq('visit_id', editVisit.id);
      if (editAssignees.length > 0) {
        const rows = editAssignees.map(eid => ({
          visit_id: editVisit.id,
          engineer_id: eid,
          tenant_id: tenant.id,
          assigned_by: user?.id || null,
        }));
        const { error: insErr } = await supabase.from('visit_engineer_assignments').insert(rows);
        if (insErr) throw insErr;
      }

      toast.success('Visit updated');
      setEditVisit(null);
      queryClient.invalidateQueries({ queryKey: ['entity-visits', entityType, entityId] });
      queryClient.invalidateQueries({ queryKey: ['field-service-visits'] });
    } catch (e: any) {
      toast.error(e.message || 'Failed to update visit');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleAssignee = (uid: string) => {
    setEditAssignees(prev => prev.includes(uid) ? prev.filter(x => x !== uid) : [...prev, uid]);
  };


  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2].map(i => (
          <Card key={i}><CardContent className="p-4"><Skeleton className="h-20 w-full" /></CardContent></Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Header with create button */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {visits.length} visit{visits.length !== 1 ? 's' : ''} linked
        </p>
        <Button size="sm" onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4 mr-1" /> Schedule Visit
        </Button>
      </div>

      {visits.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            <Wrench className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No visits scheduled</p>
            <p className="text-xs mt-1">Schedule a visit for this {entityType}</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex gap-2 text-xs">
            <Badge variant="outline" className="text-xs">
              {visits.filter(v => v.status === 'completed').length} completed
            </Badge>
            <Badge variant="outline" className="text-xs">
              {visits.filter(v => !['completed', 'cancelled'].includes(v.status)).length} active
            </Badge>
          </div>

          {visits.map((visit) => {
            const config = STATUS_CONFIG[visit.status] || STATUS_CONFIG.scheduled;
            const StatusIcon = config.icon;

            return (
              <Card key={visit.id} className="overflow-hidden">
                <div className="flex items-stretch">
                  <div className={`w-1.5 shrink-0 ${
                    visit.status === 'completed' ? 'bg-emerald-500' :
                    visit.status === 'cancelled' ? 'bg-destructive' :
                    visit.status === 'in_transit' || visit.status === 'on_site' ? 'bg-primary' :
                    'bg-muted-foreground/30'
                  }`} />

                  <CardContent className="p-3 flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm truncate">
                          {visit.visit_title || 'Service Visit'}
                        </p>
                        {visit.visit_type && (
                          <span className="text-xs text-muted-foreground capitalize">{visit.visit_type.replace(/_/g, ' ')}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Badge variant={config.variant} className="text-xs gap-1">
                          <StatusIcon className="h-3 w-3" />
                          {config.label}
                        </Badge>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          onClick={() => openEdit(visit)}
                          title="Edit visit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(visit.visit_date)}
                      </span>
                      {visit.scheduled_time && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {visit.scheduled_time}
                        </span>
                      )}
                      {visit.engineer_name && (
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {visit.engineer_name}
                        </span>
                      )}
                      {visit.priority && (
                        <span className={`capitalize ${PRIORITY_COLORS[visit.priority] || ''}`}>
                          {visit.priority}
                        </span>
                      )}
                    </div>

                    {visit.location && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{visit.location}</span>
                      </p>
                    )}

                    {visit.status === 'completed' && (visit.problem_description || visit.work_done_summary) && (
                      <>
                        <Separator />
                        <div className="space-y-1 text-xs">
                          {visit.problem_description && (
                            <p><span className="font-medium text-foreground">Problem:</span> <span className="text-muted-foreground line-clamp-1">{visit.problem_description}</span></p>
                          )}
                          {visit.work_done_summary && (
                            <p><span className="font-medium text-foreground">Resolution:</span> <span className="text-muted-foreground line-clamp-1">{visit.work_done_summary}</span></p>
                          )}
                          {visit.issue_resolved !== null && (
                            <p className="flex items-center gap-1">
                              {visit.issue_resolved ? (
                                <><CheckCircle2 className="h-3 w-3 text-emerald-500" /> <span className="text-emerald-600">Issue Resolved</span></>
                              ) : (
                                <><AlertCircle className="h-3 w-3 text-amber-500" /> <span className="text-amber-600">Follow-up Required</span></>
                              )}
                            </p>
                          )}
                        </div>
                      </>
                    )}

                    {(visit.check_in_time || visit.check_out_time) && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
                        <span>In: {visit.check_in_time ? formatDateTime(visit.check_in_time) : '—'}</span>
                        <ArrowRight className="h-3 w-3" />
                        <span>Out: {visit.check_out_time ? formatDateTime(visit.check_out_time) : '—'}</span>
                      </div>
                    )}
                  </CardContent>
                </div>
              </Card>
            );
          })}
        </>
      )}

      {/* Quick Create Visit Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Schedule Visit {entityName ? `for ${entityName}` : ''}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label>Visit Title</Label>
              <Input
                placeholder="e.g. Site inspection"
                value={form.visit_title}
                onChange={e => setForm(f => ({ ...f, visit_title: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Type</Label>
                <Select value={form.visit_type} onValueChange={v => setForm(f => ({ ...f, visit_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {VISIT_TYPES.map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map(p => (
                      <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Visit Date *</Label>
                <Input
                  type="date"
                  value={form.visit_date}
                  onChange={e => setForm(f => ({ ...f, visit_date: e.target.value }))}
                />
              </div>
              <div>
                <Label>Time</Label>
                <Input
                  type="time"
                  value={form.scheduled_time}
                  onChange={e => setForm(f => ({ ...f, scheduled_time: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <Label>Location</Label>
              <Input
                placeholder="Visit location/address"
                value={form.location}
                onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
              />
            </div>

            <div>
              <Label>Client(s) *</Label>
              <MultiSelect
                options={clientsList.map((c: any) => ({ value: c.id, label: c.business_name }))}
                selected={form.client_ids}
                onChange={selectedIds => setForm(f => ({ ...f, client_ids: selectedIds }))}
                placeholder="Select one or multiple clients..."
              />
            </div>

            <div>
              <Label>Problem / Purpose</Label>
              <Textarea
                placeholder="Describe the purpose of this visit..."
                value={form.problem_description}
                onChange={e => setForm(f => ({ ...f, problem_description: e.target.value }))}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreateVisit} disabled={isCreating}>
              {isCreating ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Plus className="h-4 w-4 mr-1" />}
              Schedule Visit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Visit Dialog */}
      <Dialog open={!!editVisit} onOpenChange={(o) => !o && setEditVisit(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="h-5 w-5" />
              Edit Visit
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label>Visit Title</Label>
              <Input
                value={editForm.visit_title || ''}
                onChange={e => setEditForm((f: any) => ({ ...f, visit_title: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Type</Label>
                <Select value={editForm.visit_type} onValueChange={v => setEditForm((f: any) => ({ ...f, visit_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {VISIT_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Priority</Label>
                <Select value={editForm.priority} onValueChange={v => setEditForm((f: any) => ({ ...f, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Visit Date *</Label>
                <Input
                  type="date"
                  value={editForm.visit_date || ''}
                  onChange={e => setEditForm((f: any) => ({ ...f, visit_date: e.target.value }))}
                />
              </div>
              <div>
                <Label>Time</Label>
                <Input
                  type="time"
                  value={editForm.scheduled_time || ''}
                  onChange={e => setEditForm((f: any) => ({ ...f, scheduled_time: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <Label>Status</Label>
              <Select value={editForm.status} onValueChange={v => setEditForm((f: any) => ({ ...f, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(STATUS_CONFIG).map(([val, cfg]) => (
                    <SelectItem key={val} value={val}>{cfg.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Location</Label>
              <Input
                value={editForm.location || ''}
                onChange={e => setEditForm((f: any) => ({ ...f, location: e.target.value }))}
              />
            </div>

            <div>
              <Label className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Assigned To ({editAssignees.length})</Label>
              <ScrollArea className="h-40 border rounded-md p-2 mt-1">
                <div className="space-y-1">
                  {tenantUsers.map((u: any) => (
                    <label
                      key={u.id}
                      className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-muted cursor-pointer text-sm"
                    >
                      <Checkbox
                        checked={editAssignees.includes(u.id)}
                        onCheckedChange={() => toggleAssignee(u.id)}
                      />
                      <span className="flex-1 truncate">
                        <span className="font-medium">{u.full_name || 'Unknown'}</span>
                        {u.email && <span className="text-xs text-muted-foreground ml-1">· {u.email}</span>}
                      </span>
                    </label>
                  ))}
                  {tenantUsers.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-4">No users available</p>
                  )}
                </div>
              </ScrollArea>
              <p className="text-xs text-muted-foreground mt-1">First selected user is the primary assignee.</p>
            </div>

            <div>
              <Label>Problem / Purpose</Label>
              <Textarea
                value={editForm.problem_description || ''}
                onChange={e => setEditForm((f: any) => ({ ...f, problem_description: e.target.value }))}
                rows={2}
              />
            </div>

            {editForm.status === 'completed' && (
              <div>
                <Label>Work Done Summary</Label>
                <Textarea
                  value={editForm.work_done_summary || ''}
                  onChange={e => setEditForm((f: any) => ({ ...f, work_done_summary: e.target.value }))}
                  rows={2}
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditVisit(null)}>Cancel</Button>
            <Button onClick={handleSaveEdit} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Pencil className="h-4 w-4 mr-1" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EntityVisitsPanel;
