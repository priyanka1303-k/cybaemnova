import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useWorkOrders, WorkOrder } from '@/hooks/useWorkOrders';
import { useDeliveryTeams } from '@/hooks/useDeliveryTeams';
import { Plus } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

const PRIORITIES = ['low', 'medium', 'high', 'critical'];
const STATUSES = ['open', 'in_progress', 'on_hold', 'completed', 'cancelled'];
const WORK_TYPES = ['support', 'installation', 'maintenance', 'deployment', 'consultation', 'other'];

const priorityColor = (p: string) => p === 'critical' ? 'destructive' : p === 'high' ? 'default' : 'secondary';
const statusColor = (s: string) => s === 'completed' ? 'default' : s === 'in_progress' ? 'secondary' : 'outline';

const WorkOrdersTab: React.FC = () => {
  const { workOrders, isLoading, createWorkOrder, updateWorkOrder } = useWorkOrders();
  const { teams } = useDeliveryTeams();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<Partial<WorkOrder>>({ title: '', work_type: 'support', priority: 'medium', sla_hours: 24 });
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data: clients = [] } = useQuery({
    queryKey: ['clients-for-wo'],
    queryFn: async () => {
      const { data } = await supabase.from('clients').select('id, business_name').order('business_name');
      return data || [];
    },
  });

  const filtered = statusFilter === 'all' ? workOrders : workOrders.filter(w => w.status === statusFilter);

  const handleCreate = () => {
    createWorkOrder.mutate(form, {
      onSuccess: () => {
        setShowCreate(false);
        setForm({ title: '', work_type: 'support', priority: 'medium', sla_hours: 24 });
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex gap-2 items-center">
          <h2 className="text-lg font-semibold">Work Orders</h2>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {STATUSES.map(s => <SelectItem key={s} value={s}>{s.replace('_', ' ')}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button size="sm" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4 mr-1" />New Work Order</Button>
      </div>

      <div className="space-y-2">
        {filtered.map(wo => (
          <Card key={wo.id}>
            <CardContent className="p-4 flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-sm truncate">{wo.title}</span>
                  <Badge variant={priorityColor(wo.priority) as any} className="text-[10px]">{wo.priority}</Badge>
                  <Badge variant="outline" className="text-[10px]">{wo.work_type}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {wo.client_name || 'No client'} · {wo.team_name || 'Unassigned'} · {wo.assigned_user_name || 'No assignee'}
                  {wo.sla_deadline && ` · SLA: ${format(new Date(wo.sla_deadline), 'MMM dd, HH:mm')}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Select value={wo.status} onValueChange={v => updateWorkOrder.mutate({
                  id: wo.id,
                  status: v,
                  ...(v === 'in_progress' && !wo.started_at ? { started_at: new Date().toISOString() } : {}),
                  ...(v === 'completed' ? { completed_at: new Date().toISOString() } : {}),
                } as any)}>
                  <SelectTrigger className="w-28 h-7 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s}>{s.replace('_', ' ')}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        ))}
        {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No work orders found</p>}
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Create Work Order</DialogTitle></DialogHeader>
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            <div><Label>Title</Label><Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Type</Label>
                <Select value={form.work_type} onValueChange={v => setForm(f => ({ ...f, work_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{WORK_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PRIORITIES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Client</Label>
              <Select value={form.client_id || ''} onValueChange={v => setForm(f => ({ ...f, client_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                <SelectContent>{clients.map(c => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Assign Team</Label>
              <Select value={form.assigned_team_id || ''} onValueChange={v => setForm(f => ({ ...f, assigned_team_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select team" /></SelectTrigger>
                <SelectContent>{teams.map(t => <SelectItem key={t.id} value={t.id}>{t.team_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>SLA Hours</Label><Input type="number" value={form.sla_hours || ''} onChange={e => setForm(f => ({ ...f, sla_hours: parseInt(e.target.value) || null }))} /></div>
            <div><Label>Description</Label><Textarea value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
          </div>
          <DialogFooter><Button onClick={handleCreate} disabled={!form.title}>Create</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WorkOrdersTab;
