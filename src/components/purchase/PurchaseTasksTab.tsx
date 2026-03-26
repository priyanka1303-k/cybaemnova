import React, { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  usePurchaseActivities, useTeamMembers,
  PURCHASE_ACTIVITY_TYPES, PURCHASE_PRIORITY_OPTIONS,
  PURCHASE_ACTIVITY_STATUS_LABELS, PURCHASE_ACTIVITY_STATUS_COLORS,
  PurchaseActivity,
} from '@/hooks/usePurchaseActivities';
import { usePurchaseRequests } from '@/hooks/usePurchaseRequests';
import { usePurchaseOrders } from '@/hooks/usePurchaseOrders';
import { useVendors } from '@/hooks/useVendors';
import { useAuth } from '@/contexts/AuthContext';
import EntityTimeTracker from '@/components/shared/EntityTimeTracker';
import PurchaseTaskDetailDialog from '@/components/purchase/PurchaseTaskDetailDialog';
import PurchaseTaskKanban from '@/components/purchase/PurchaseTaskKanban';
import {
  Plus, Search, Clock, AlertTriangle, CheckCircle2, User, Calendar, Filter, LayoutGrid, List,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

const priorityColors: Record<string, string> = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  urgent: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

const isSLABreached = (a: PurchaseActivity) => {
  if (a.status === 'completed') return a.sla_breached;
  if (!a.created_at || !a.sla_hours) return false;
  return new Date() > new Date(new Date(a.created_at).getTime() + a.sla_hours * 3600000);
};

const getInitials = (name?: string) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

const PurchaseTasksTab: React.FC = () => {
  const { user } = useAuth();
  const { activities, isLoading, create, update } = usePurchaseActivities();
  const { data: members = [] } = useTeamMembers();
  const { requests } = usePurchaseRequests();
  const { orders } = usePurchaseOrders();
  const { vendors } = useVendors();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('kanban');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [selectedTask, setSelectedTask] = useState<PurchaseActivity | null>(null);
  const [form, setForm] = useState<Record<string, any>>({
    title: '', description: '', activity_type: 'general', priority: 'medium',
    assigned_to: '', purchase_request_id: '', purchase_order_id: '', vendor_id: '',
    due_date: '', sla_hours: 24,
  });

  const filtered = useMemo(() => {
    return activities.filter(a => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && a.priority !== priorityFilter) return false;
      if (assigneeFilter !== 'all' && a.assigned_to !== assigneeFilter) return false;
      if (search) {
        const s = search.toLowerCase();
        if (!a.title.toLowerCase().includes(s) && !a.assigned_user?.full_name?.toLowerCase().includes(s)) return false;
      }
      return true;
    });
  }, [activities, search, statusFilter, priorityFilter, assigneeFilter]);

  const stats = useMemo(() => {
    const total = activities.length;
    const completed = activities.filter(a => a.status === 'completed').length;
    const inProgress = activities.filter(a => a.status === 'in_progress').length;
    const overdue = activities.filter(a => isSLABreached(a) && a.status !== 'completed').length;
    return { total, completed, inProgress, overdue };
  }, [activities]);

  const handleCreate = () => {
    const payload: Record<string, any> = { ...form };
    if (!payload.assigned_to) delete payload.assigned_to;
    if (!payload.purchase_request_id) delete payload.purchase_request_id;
    if (!payload.purchase_order_id) delete payload.purchase_order_id;
    if (!payload.vendor_id) delete payload.vendor_id;
    if (!payload.due_date) delete payload.due_date;
    create.mutate(payload, {
      onSuccess: () => {
        setShowAdd(false);
        setForm({ title: '', description: '', activity_type: 'general', priority: 'medium', assigned_to: '', purchase_request_id: '', purchase_order_id: '', vendor_id: '', due_date: '', sla_hours: 24 });
      },
    });
  };

  const handleStatusChange = (id: string, status: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const updates: Record<string, any> = { status };
    if (status === 'in_progress') updates.started_at = new Date().toISOString();
    if (status === 'completed') updates.completed_at = new Date().toISOString();
    update.mutate({ id, ...updates });
  };

  // Keep selectedTask in sync with latest data
  const currentSelected = selectedTask ? activities.find(a => a.id === selectedTask.id) || selectedTask : null;

  return (
    <div className="space-y-4 mt-4">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border border-border/50">
          <CardContent className="p-3 flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10"><Clock className="w-4 h-4 text-primary" /></div>
            <div><p className="text-lg font-bold">{stats.total}</p><p className="text-[10px] text-muted-foreground">Total Tasks</p></div>
          </CardContent>
        </Card>
        <Card className="border border-border/50">
          <CardContent className="p-3 flex items-center gap-2">
            <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30"><Clock className="w-4 h-4 text-blue-600" /></div>
            <div><p className="text-lg font-bold">{stats.inProgress}</p><p className="text-[10px] text-muted-foreground">In Progress</p></div>
          </CardContent>
        </Card>
        <Card className="border border-border/50">
          <CardContent className="p-3 flex items-center gap-2">
            <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30"><CheckCircle2 className="w-4 h-4 text-green-600" /></div>
            <div><p className="text-lg font-bold">{stats.completed}</p><p className="text-[10px] text-muted-foreground">Completed</p></div>
          </CardContent>
        </Card>
        <Card className="border border-border/50">
          <CardContent className="p-3 flex items-center gap-2">
            <div className="p-2 rounded-lg bg-destructive/10"><AlertTriangle className="w-4 h-4 text-destructive" /></div>
            <div><p className="text-lg font-bold">{stats.overdue}</p><p className="text-[10px] text-muted-foreground">SLA Overdue</p></div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 w-full sm:w-auto flex-wrap">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search tasks..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[130px]"><Filter className="w-3.5 h-3.5 mr-1" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {Object.entries(PURCHASE_ACTIVITY_STATUS_LABELS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[120px]"><SelectValue placeholder="Priority" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priority</SelectItem>
              {PURCHASE_PRIORITY_OPTIONS.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
            <SelectTrigger className="w-[140px]"><User className="w-3.5 h-3.5 mr-1" /><SelectValue placeholder="Assignee" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Members</SelectItem>
              {members.map(m => <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center border rounded-md overflow-hidden">
            <Button
              variant={viewMode === 'kanban' ? 'default' : 'ghost'}
              size="sm"
              className="rounded-none h-8 px-2.5"
              onClick={() => setViewMode('kanban')}
            >
              <LayoutGrid className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              className="rounded-none h-8 px-2.5"
              onClick={() => setViewMode('list')}
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
          <Dialog open={showAdd} onOpenChange={setShowAdd}>
            <DialogTrigger asChild>
              <Button size="sm"><Plus className="w-4 h-4 mr-1" />New Task</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Create Purchase Task</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label>Title *</Label><Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
                <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Type</Label>
                    <Select value={form.activity_type} onValueChange={v => setForm(f => ({ ...f, activity_type: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{PURCHASE_ACTIVITY_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>Priority</Label>
                    <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{PURCHASE_PRIORITY_OPTIONS.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Assign To</Label>
                    <Select value={form.assigned_to} onValueChange={v => setForm(f => ({ ...f, assigned_to: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select member" /></SelectTrigger>
                      <SelectContent>{members.map(m => <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>SLA Hours</Label><Input type="number" value={form.sla_hours} onChange={e => setForm(f => ({ ...f, sla_hours: +e.target.value }))} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Purchase Request</Label>
                    <Select value={form.purchase_request_id} onValueChange={v => setForm(f => ({ ...f, purchase_request_id: v }))}>
                      <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
                      <SelectContent>{requests.map(r => <SelectItem key={r.id} value={r.id}>PR-{r.request_number} {r.item_name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>Purchase Order</Label>
                    <Select value={form.purchase_order_id} onValueChange={v => setForm(f => ({ ...f, purchase_order_id: v }))}>
                      <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
                      <SelectContent>{orders.map(o => <SelectItem key={o.id} value={o.id}>PO-{o.po_number}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Vendor</Label>
                    <Select value={form.vendor_id} onValueChange={v => setForm(f => ({ ...f, vendor_id: v }))}>
                      <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
                      <SelectContent>{vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.vendor_name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>Due Date</Label><Input type="datetime-local" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} /></div>
                </div>
                <Button onClick={handleCreate} disabled={!form.title || create.isPending} className="w-full">
                  {create.isPending ? 'Creating...' : 'Create Task'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Task View */}
      {isLoading ? (
        <p className="text-center py-12 text-muted-foreground">Loading tasks...</p>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No purchase tasks found. Create your first one.</CardContent></Card>
      ) : viewMode === 'kanban' ? (
        <PurchaseTaskKanban
          activities={filtered}
          onStatusChange={(id, status) => handleStatusChange(id, status)}
          onTaskClick={setSelectedTask}
        />
      ) : (
        <div className="grid gap-2">
          {filtered.map(activity => {
            const breached = isSLABreached(activity);
            return (
              <Card
                key={activity.id}
                className={cn(
                  'border transition-shadow hover:shadow-md cursor-pointer',
                  breached && activity.status !== 'completed' && 'border-destructive/40'
                )}
                onClick={() => setSelectedTask(activity)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-sm text-foreground">{activity.title}</h3>
                        <Badge className={cn('text-[10px]', PURCHASE_ACTIVITY_STATUS_COLORS[activity.status])}>{PURCHASE_ACTIVITY_STATUS_LABELS[activity.status]}</Badge>
                        <Badge className={cn('text-[10px]', priorityColors[activity.priority])}>{activity.priority}</Badge>
                        {breached && activity.status !== 'completed' && (
                          <Badge variant="destructive" className="text-[10px] gap-0.5"><AlertTriangle className="w-2.5 h-2.5" />SLA Breach</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                        {activity.assigned_user && (
                          <span className="flex items-center gap-1">
                            <Avatar className="h-4 w-4"><AvatarFallback className="text-[7px] bg-primary/10 text-primary">{getInitials(activity.assigned_user.full_name)}</AvatarFallback></Avatar>
                            {activity.assigned_user.full_name}
                          </span>
                        )}
                        {activity.purchase_request && <span>PR: {activity.purchase_request.item_name}</span>}
                        {activity.purchase_order && <span>PO-{activity.purchase_order.po_number}</span>}
                        {activity.vendor && <span>Vendor: {activity.vendor.vendor_name}</span>}
                        {activity.due_date && (
                          <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{format(parseISO(activity.due_date), 'dd MMM yyyy')}</span>
                        )}
                        {activity.time_spent_minutes > 0 && (
                          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{Math.floor(activity.time_spent_minutes / 60)}h {activity.time_spent_minutes % 60}m</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0" onClick={e => e.stopPropagation()}>
                      <EntityTimeTracker entityType="purchase_task" entityId={activity.id} entityName={activity.title} compact />
                      <Select value={activity.status} onValueChange={v => handleStatusChange(activity.id, v)}>
                        <SelectTrigger className="w-[120px] h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {Object.entries(PURCHASE_ACTIVITY_STATUS_LABELS).map(([k, v]) => (
                            <SelectItem key={k} value={k}>{v}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Task Detail Dialog */}
      <PurchaseTaskDetailDialog
        activity={currentSelected}
        open={!!selectedTask}
        onOpenChange={open => { if (!open) setSelectedTask(null); }}
      />
    </div>
  );
};

export default PurchaseTasksTab;
