import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useWorkOrders, WorkOrder } from '@/hooks/useWorkOrders';
import { useWorkOrderTasks } from '@/hooks/useWorkOrderTasks';
import { useDeliveryTeams } from '@/hooks/useDeliveryTeams';
import { Plus, ChevronDown, ChevronRight, FolderOpen, ListTodo, Clock } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

const PRIORITIES = ['low', 'medium', 'high', 'critical'];
const STATUSES = ['open', 'in_progress', 'on_hold', 'completed', 'cancelled'];
const WORK_TYPES = ['support', 'installation', 'maintenance', 'deployment', 'consultation', 'other'];

const priorityColor = (p: string) => p === 'critical' ? 'destructive' : p === 'high' ? 'default' : 'secondary';
const statusColor = (s: string) => s === 'completed' ? 'default' : s === 'in_progress' ? 'secondary' : 'outline';

const WorkOrderTaskList: React.FC<{ workOrderId: string; projectId?: string | null }> = ({ workOrderId, projectId }) => {
  const { tasks, isLoading, createTask } = useWorkOrderTasks(workOrderId);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('medium');

  const handleAdd = () => {
    createTask.mutate({ title, priority, project_id: projectId || undefined }, {
      onSuccess: () => { setShowAdd(false); setTitle(''); setPriority('medium'); },
    });
  };

  return (
    <div className="pl-6 py-2 space-y-1.5 border-l-2 border-primary/20 ml-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
          <ListTodo className="h-3 w-3" /> Tasks ({tasks.length})
        </span>
        <Button variant="ghost" size="sm" className="h-6 text-[10px]" onClick={() => setShowAdd(!showAdd)}>
          <Plus className="h-3 w-3 mr-0.5" />Add Task
        </Button>
      </div>

      {showAdd && (
        <div className="flex gap-2 items-end bg-muted/30 p-2 rounded">
          <div className="flex-1">
            <Input placeholder="Task title" value={title} onChange={e => setTitle(e.target.value)} className="h-7 text-xs" />
          </div>
          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger className="w-24 h-7 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>{PRIORITIES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
          </Select>
          <Button size="sm" className="h-7 text-xs" onClick={handleAdd} disabled={!title}>Add</Button>
        </div>
      )}

      {tasks.map(task => (
        <div key={task.id} className="flex items-center justify-between p-2 rounded bg-muted/20 hover:bg-muted/40 transition-colors">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium truncate">{task.title}</p>
            <p className="text-[10px] text-muted-foreground">{task.owner_name}{task.due_date && ` · Due: ${format(new Date(task.due_date), 'MMM dd')}`}</p>
          </div>
          <div className="flex items-center gap-1">
            <Badge variant={priorityColor(task.priority) as any} className="text-[9px]">{task.priority}</Badge>
            <Badge variant={statusColor(task.status) as any} className="text-[9px]">{task.status?.replace('_', ' ')}</Badge>
          </div>
        </div>
      ))}

      {tasks.length === 0 && !showAdd && (
        <p className="text-[10px] text-muted-foreground py-1">No tasks yet</p>
      )}
    </div>
  );
};

const WorkOrderRow: React.FC<{ wo: WorkOrder; onStatusChange: (id: string, status: string) => void }> = ({ wo, onStatusChange }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card>
      <Collapsible open={expanded} onOpenChange={setExpanded}>
        <CardContent className="p-0">
          <CollapsibleTrigger asChild>
            <div className="p-4 flex items-center justify-between gap-3 cursor-pointer hover:bg-muted/30 transition-colors">
              <div className="flex items-center gap-2 shrink-0">
                {expanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                  <span className="font-medium text-sm truncate">{wo.title}</span>
                  <Badge variant={priorityColor(wo.priority) as any} className="text-[10px]">{wo.priority}</Badge>
                  <Badge variant="outline" className="text-[10px]">{wo.work_type}</Badge>
                  {wo.task_count ? (
                    <Badge variant="secondary" className="text-[10px] gap-0.5">
                      <ListTodo className="h-2.5 w-2.5" />{wo.task_count}
                    </Badge>
                  ) : null}
                </div>
                <p className="text-xs text-muted-foreground">
                  {wo.project_name && <><FolderOpen className="h-3 w-3 inline mr-0.5" />{wo.project_name} · </>}
                  {wo.client_name || 'No client'} · {wo.team_name || 'Unassigned'}
                  {wo.sla_deadline && <> · <Clock className="h-3 w-3 inline mr-0.5" />{format(new Date(wo.sla_deadline), 'MMM dd, HH:mm')}</>}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0" onClick={e => e.stopPropagation()}>
                <Select value={wo.status} onValueChange={v => onStatusChange(wo.id, v)}>
                  <SelectTrigger className="w-28 h-7 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s}>{s.replace('_', ' ')}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
          </CollapsibleTrigger>
          <CollapsibleContent>
            {wo.description && <p className="text-xs text-muted-foreground px-4 pb-2">{wo.description}</p>}
            <WorkOrderTaskList workOrderId={wo.id} projectId={wo.linked_project_id} />
          </CollapsibleContent>
        </CardContent>
      </Collapsible>
    </Card>
  );
};

const WorkOrdersTab: React.FC = () => {
  const { workOrders, isLoading, createWorkOrder, updateWorkOrder } = useWorkOrders();
  const { teams } = useDeliveryTeams();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<Partial<WorkOrder>>({ title: '', work_type: 'support', priority: 'medium', sla_hours: 24 });
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');

  const { data: clients = [] } = useQuery({
    queryKey: ['clients-for-wo'],
    queryFn: async () => {
      const { data } = await supabase.from('clients').select('id, business_name').order('business_name');
      return data || [];
    },
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects-for-wo'],
    queryFn: async () => {
      const { data } = await supabase.from('projects').select('id, project_name').in('status', ['active', 'draft', 'at_risk']).order('project_name');
      return data || [];
    },
  });

  let filtered = statusFilter === 'all' ? workOrders : workOrders.filter(w => w.status === statusFilter);
  if (projectFilter !== 'all') {
    filtered = filtered.filter(w => w.linked_project_id === projectFilter);
  }

  // Group by project
  const grouped = new Map<string, { projectName: string; orders: typeof filtered }>();
  const unlinked: typeof filtered = [];
  filtered.forEach(wo => {
    if (wo.linked_project_id) {
      const key = wo.linked_project_id;
      if (!grouped.has(key)) {
        grouped.set(key, { projectName: wo.project_name || 'Unknown Project', orders: [] });
      }
      grouped.get(key)!.orders.push(wo);
    } else {
      unlinked.push(wo);
    }
  });

  const handleCreate = () => {
    createWorkOrder.mutate(form, {
      onSuccess: () => {
        setShowCreate(false);
        setForm({ title: '', work_type: 'support', priority: 'medium', sla_hours: 24 });
      },
    });
  };

  const handleStatusChange = (id: string, status: string) => {
    const wo = workOrders.find(w => w.id === id);
    updateWorkOrder.mutate({
      id,
      status,
      ...(status === 'in_progress' && !wo?.started_at ? { started_at: new Date().toISOString() } : {}),
      ...(status === 'completed' ? { completed_at: new Date().toISOString() } : {}),
    } as any);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex gap-2 items-center flex-wrap">
          <h2 className="text-lg font-semibold">Work Orders</h2>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {STATUSES.map(s => <SelectItem key={s} value={s}>{s.replace('_', ' ')}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={projectFilter} onValueChange={setProjectFilter}>
            <SelectTrigger className="w-40 h-8 text-xs"><SelectValue placeholder="All Projects" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Projects</SelectItem>
              {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.project_name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button size="sm" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4 mr-1" />New Work Order</Button>
      </div>

      {/* Grouped by Project */}
      {Array.from(grouped.entries()).map(([projId, group]) => (
        <div key={projId} className="space-y-2">
          <div className="flex items-center gap-2 px-1">
            <FolderOpen className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-primary">{group.projectName}</span>
            <Badge variant="secondary" className="text-[10px]">{group.orders.length} WO</Badge>
          </div>
          {group.orders.map(wo => (
            <WorkOrderRow key={wo.id} wo={wo} onStatusChange={handleStatusChange} />
          ))}
        </div>
      ))}

      {/* Unlinked work orders */}
      {unlinked.length > 0 && (
        <div className="space-y-2">
          {grouped.size > 0 && (
            <div className="flex items-center gap-2 px-1">
              <span className="text-sm font-semibold text-muted-foreground">Unlinked Work Orders</span>
              <Badge variant="outline" className="text-[10px]">{unlinked.length}</Badge>
            </div>
          )}
          {unlinked.map(wo => (
            <WorkOrderRow key={wo.id} wo={wo} onStatusChange={handleStatusChange} />
          ))}
        </div>
      )}

      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No work orders found</p>}

      {/* Create Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Create Work Order</DialogTitle></DialogHeader>
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            <div><Label>Title</Label><Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
            <div>
              <Label>Link to Project</Label>
              <Select value={form.linked_project_id || ''} onValueChange={v => setForm(f => ({ ...f, linked_project_id: v || null }))}>
                <SelectTrigger><SelectValue placeholder="Select project (optional)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">No Project</SelectItem>
                  {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.project_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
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
