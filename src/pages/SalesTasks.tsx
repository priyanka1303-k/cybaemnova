import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTasks, TaskStatus, TaskPriority } from '@/hooks/useTasks';
import { useUsers } from '@/hooks/useUsers';
import { useLeads } from '@/hooks/useLeads';
import { useClosures } from '@/hooks/useClosures';
import { UnifiedListToolbar } from '@/components/common/UnifiedListToolbar';
import { useTableFilters } from '@/hooks/useTableFilters';
import type { FilterConfig } from '@/hooks/useTableFilters';
import { SmartFilterBar, getTaskSmartFilters } from '@/components/common/SmartFilterBar';
import { BulkActionBar } from '@/components/common/BulkActionBar';
import TaskKanbanBoard from '@/components/tasks/TaskKanbanBoard';
import EntityTimeTracker from '@/components/shared/EntityTimeTracker';
import {
  Plus, CheckCircle2, Clock, AlertTriangle, ListTodo, Calendar,
  LayoutGrid, List, UserPlus, TrendingUp, Target, Handshake, Users, FileText, BarChart3
} from 'lucide-react';
import { format } from 'date-fns';
import { useBulkDelete } from '@/hooks/useBulkDelete';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { exportToExcel, exportToCSV } from '@/utils/exportUtils';

const SALES_ENTITY_TYPES = ['lead', 'prospect', 'closure'];

const SalesTasks = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('kanban');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [smartFilterType, setSmartFilterType] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');
  const [newTask, setNewTask] = useState({
    title: '', description: '', due_date: '', priority: 'medium' as TaskPriority,
    owner_id: '', linked_entity_type: '', linked_entity_id: '',
  });

  const filters = useTableFilters({
    defaultSort: { field: 'created_at', direction: 'desc' },
    searchableFields: ['title', 'description'],
  });

  const statusFilter = useMemo(() => {
    const f = filters.state.filters.find(f => f.field === 'status');
    return f ? (Array.isArray(f.value) ? f.value as TaskStatus[] : [f.value as TaskStatus]) : undefined;
  }, [filters.state.filters]);

  const priorityFilter = useMemo(() => {
    const f = filters.state.filters.find(f => f.field === 'priority');
    return f ? (Array.isArray(f.value) ? f.value as TaskPriority[] : [f.value as TaskPriority]) : undefined;
  }, [filters.state.filters]);

  const ownerFilter = useMemo(() => {
    const f = filters.state.filters.find(f => f.field === 'owner_id');
    return f ? String(f.value) : undefined;
  }, [filters.state.filters]);

  // Fetch all sales-related tasks
  const { data: salesTasks = [], isLoading } = useQuery({
    queryKey: ['sales_tasks', statusFilter, priorityFilter, ownerFilter],
    queryFn: async () => {
      let query = supabase
        .from('tasks')
        .select('*, owner:profiles!tasks_owner_id_fkey(full_name)')
        .in('linked_entity_type', SALES_ENTITY_TYPES)
        .is('parent_task_id', null)
        .order('due_date', { ascending: true, nullsFirst: false });

      if (statusFilter?.length) query = query.in('status', statusFilter);
      if (priorityFilter?.length) query = query.in('priority', priorityFilter);
      if (ownerFilter) query = query.eq('owner_id', ownerFilter);

      const { data, error } = await query;
      if (error) throw error;
      return data as any[];
    },
    enabled: !!user,
  });

  const { createTask, updateTask } = useTasks();
  const { users, activeUsers } = useUsers();
  const { leads } = useLeads();
  const { closures } = useClosures();
  const bulkDelete = useBulkDelete('tasks');

  // Prospects list
  const { data: prospects = [] } = useQuery({
    queryKey: ['prospects_for_sales_tasks'],
    queryFn: async () => {
      const { data } = await supabase.from('ai_prospects').select('id, company_name').order('company_name');
      return data || [];
    },
    enabled: !!user,
  });

  // Filter by tab (entity type)
  const tabFilteredTasks = useMemo(() => {
    if (activeTab === 'all') return salesTasks;
    return salesTasks.filter(t => t.linked_entity_type === activeTab);
  }, [salesTasks, activeTab]);

  const smartCounts = useMemo(() => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    return {
      overdue: tabFilteredTasks.filter(t => t.status === 'overdue' || (t.due_date && new Date(t.due_date) < now && t.status !== 'done')).length,
      today: tabFilteredTasks.filter(t => t.due_date?.startsWith(today)).length,
      highPriority: tabFilteredTasks.filter(t => t.priority === 'urgent' || t.priority === 'high').length,
    };
  }, [tabFilteredTasks]);

  const smartFilters = getTaskSmartFilters(smartCounts, (type) => {
    setSmartFilterType(prev => prev === type ? null : type);
  });

  const filteredTasks = useMemo(() => {
    let data = filters.filterData(tabFilteredTasks) as any[];
    if (smartFilterType === 'overdue') data = data.filter(t => t.status === 'overdue' || (t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done'));
    else if (smartFilterType === 'today') { const today = new Date().toISOString().split('T')[0]; data = data.filter(t => t.due_date?.startsWith(today)); }
    else if (smartFilterType === 'high_priority') data = data.filter(t => t.priority === 'urgent' || t.priority === 'high');
    return data;
  }, [tabFilteredTasks, filters, smartFilterType]);

  const taskStats = useMemo(() => ({
    total: tabFilteredTasks.length,
    open: tabFilteredTasks.filter(t => t.status === 'open').length,
    inProgress: tabFilteredTasks.filter(t => t.status === 'in_progress').length,
    overdue: tabFilteredTasks.filter(t => t.status === 'overdue' || (t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done')).length,
    done: tabFilteredTasks.filter(t => t.status === 'done').length,
  }), [tabFilteredTasks]);

  const filterConfigs: FilterConfig[] = useMemo(() => [
    { field: 'status', label: 'Status', type: 'multiselect', options: [
      { value: 'open', label: 'Open' }, { value: 'in_progress', label: 'In Progress' },
      { value: 'done', label: 'Done' }, { value: 'overdue', label: 'Overdue' },
    ]},
    { field: 'priority', label: 'Priority', type: 'multiselect', options: [
      { value: 'urgent', label: 'Urgent' }, { value: 'high', label: 'High' },
      { value: 'medium', label: 'Medium' }, { value: 'low', label: 'Low' },
    ]},
    { field: 'owner_id', label: 'Assignee', type: 'select', options: activeUsers.map(u => ({ value: u.id, label: u.full_name || u.email })) },
    { field: 'due_date', label: 'Due Date', type: 'date' },
  ], [activeUsers]);

  // Linked entity options for create form
  const linkedEntityOptions = useMemo(() => {
    if (newTask.linked_entity_type === 'lead') return leads.map((l: any) => ({ value: l.id, label: l.business_name || l.contact_person || 'Unnamed Lead' }));
    if (newTask.linked_entity_type === 'prospect') return prospects.map(p => ({ value: p.id, label: p.company_name || 'Unnamed Prospect' }));
    if (newTask.linked_entity_type === 'closure') return closures.map((c: any) => ({ value: c.id, label: c.closure_name || `Deal #${c.id.slice(0, 8)}` }));
    return [];
  }, [newTask.linked_entity_type, leads, prospects, closures]);

  const getEntityLabel = (type: string) => {
    switch (type) {
      case 'lead': return 'Lead';
      case 'prospect': return 'Prospect';
      case 'closure': return 'Deal';
      default: return type;
    }
  };

  const getEntityIcon = (type: string) => {
    switch (type) {
      case 'lead': return <Users className="h-3 w-3" />;
      case 'prospect': return <Target className="h-3 w-3" />;
      case 'closure': return <Handshake className="h-3 w-3" />;
      default: return <FileText className="h-3 w-3" />;
    }
  };

  const handleCreateTask = () => {
    if (!newTask.linked_entity_type || !newTask.linked_entity_id) return;
    createTask.mutate({
      title: newTask.title,
      description: newTask.description,
      due_date: newTask.due_date || undefined,
      priority: newTask.priority,
      owner_id: newTask.owner_id || user?.id || '',
      linked_entity_type: newTask.linked_entity_type,
      linked_entity_id: newTask.linked_entity_id,
    } as any, {
      onSuccess: () => {
        setIsCreateOpen(false);
        setNewTask({ title: '', description: '', due_date: '', priority: 'medium', owner_id: '', linked_entity_type: '', linked_entity_id: '' });
      },
    });
  };

  const handleStatusChange = (taskId: string, status: TaskStatus) => updateTask.mutate({ id: taskId, status });

  const handleExport = (type: 'excel' | 'csv') => {
    const rows = filteredTasks.map(t => ({
      Title: t.title,
      'Related To': getEntityLabel(t.linked_entity_type),
      Status: t.status,
      Priority: t.priority,
      'Assigned To': t.owner?.full_name || '',
      'Due Date': t.due_date ? format(new Date(t.due_date), 'yyyy-MM-dd') : '',
      'Created': format(new Date(t.created_at), 'yyyy-MM-dd'),
    }));
    if (type === 'excel') exportToExcel(rows, 'sales-tasks');
    else exportToCSV(rows, 'sales-tasks');
  };

  const getPriorityDot = (priority: TaskPriority) => {
    const colors: Record<TaskPriority, string> = { urgent: 'bg-destructive', high: 'bg-orange-500', medium: 'bg-primary', low: 'bg-muted-foreground' };
    return <div className={cn('w-1.5 h-1.5 rounded-full shrink-0', colors[priority])} />;
  };

  const getStatusIcon = (status: TaskStatus) => {
    switch (status) {
      case 'done': return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'in_progress': return <Clock className="h-4 w-4 text-primary" />;
      case 'overdue': return <AlertTriangle className="h-4 w-4 text-destructive" />;
      default: return <ListTodo className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const bulkActions = useMemo(() => [
    { key: 'status', label: 'Change Status', icon: CheckCircle2, field: 'status', type: 'select' as const, options: [
      { value: 'open', label: 'Open' }, { value: 'in_progress', label: 'In Progress' },
      { value: 'done', label: 'Done' }, { value: 'cancelled', label: 'Cancelled' },
    ]},
    { key: 'priority', label: 'Priority', icon: AlertTriangle, field: 'priority', type: 'select' as const, options: [
      { value: 'urgent', label: 'Urgent' }, { value: 'high', label: 'High' },
      { value: 'medium', label: 'Medium' }, { value: 'low', label: 'Low' },
    ]},
    { key: 'owner', label: 'Assign To', icon: UserPlus, field: 'owner_id', type: 'user' as const },
  ], []);

  const statCards = [
    { label: 'Total', value: taskStats.total, icon: ListTodo, color: 'text-foreground' },
    { label: 'Open', value: taskStats.open, icon: Clock, color: 'text-primary' },
    { label: 'In Progress', value: taskStats.inProgress, icon: TrendingUp, color: 'text-yellow-600 dark:text-yellow-400' },
    { label: 'Overdue', value: taskStats.overdue, icon: AlertTriangle, color: 'text-destructive' },
    { label: 'Completed', value: taskStats.done, icon: CheckCircle2, color: 'text-green-600 dark:text-green-400' },
  ];

  const entityTabCounts = useMemo(() => ({
    all: salesTasks.length,
    lead: salesTasks.filter(t => t.linked_entity_type === 'lead').length,
    prospect: salesTasks.filter(t => t.linked_entity_type === 'prospect').length,
    closure: salesTasks.filter(t => t.linked_entity_type === 'closure').length,
  }), [salesTasks]);

  return (
    <MainLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="page-header">Sales Tasks</h1>
            <p className="page-subtitle">Manage tasks for leads, prospects, deals, and sales activities</p>
          </div>
          <div className="flex items-center gap-2">
            <Select onValueChange={(v) => handleExport(v as 'excel' | 'csv')}>
              <SelectTrigger className="w-28 h-8 text-xs">
                <SelectValue placeholder="Export" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="excel">Excel (.xlsx)</SelectItem>
                <SelectItem value="csv">CSV</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex border rounded-md bg-muted/30">
              <Button variant={viewMode === 'kanban' ? 'default' : 'ghost'} size="sm" onClick={() => setViewMode('kanban')} className="rounded-r-none gap-1">
                <LayoutGrid className="h-3.5 w-3.5" /> Board
              </Button>
              <Button variant={viewMode === 'list' ? 'default' : 'ghost'} size="sm" onClick={() => setViewMode('list')} className="rounded-l-none gap-1">
                <List className="h-3.5 w-3.5" /> List
              </Button>
            </div>
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="h-3.5 w-3.5 mr-1.5" /> New Sales Task</Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader><DialogTitle>Create Sales Task</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div><Label>Task Title *</Label><Input value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} placeholder="e.g., Follow up with client" /></div>
                  <div><Label>Description</Label><Textarea value={newTask.description} onChange={(e) => setNewTask({ ...newTask, description: e.target.value })} placeholder="Task description" rows={3} /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Related To *</Label>
                      <Select value={newTask.linked_entity_type} onValueChange={(v) => setNewTask({ ...newTask, linked_entity_type: v, linked_entity_id: '' })}>
                        <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="lead">Lead</SelectItem>
                          <SelectItem value="prospect">Prospect</SelectItem>
                          <SelectItem value="closure">Deal</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Select Record *</Label>
                      <Select value={newTask.linked_entity_id} onValueChange={(v) => setNewTask({ ...newTask, linked_entity_id: v })} disabled={!newTask.linked_entity_type}>
                        <SelectTrigger><SelectValue placeholder="Select record" /></SelectTrigger>
                        <SelectContent>
                          {linkedEntityOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Due Date</Label><Input type="datetime-local" value={newTask.due_date} onChange={(e) => setNewTask({ ...newTask, due_date: e.target.value })} /></div>
                    <div>
                      <Label>Priority</Label>
                      <Select value={newTask.priority} onValueChange={(v) => setNewTask({ ...newTask, priority: v as TaskPriority })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem><SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem><SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label>Assign To</Label>
                    <Select value={newTask.owner_id} onValueChange={(v) => setNewTask({ ...newTask, owner_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
                      <SelectContent>{users.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <Button onClick={handleCreateTask} disabled={!newTask.title || !newTask.linked_entity_type || !newTask.linked_entity_id || createTask.isPending} className="w-full">
                    Create Sales Task
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {statCards.map(s => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                <Icon className={cn('h-5 w-5', s.color)} />
                <div>
                  <p className={cn('text-lg font-bold tabular-nums leading-none', s.color)}>{s.value}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{s.label}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Entity Type Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="all" className="gap-1.5">
              <BarChart3 className="h-3.5 w-3.5" /> All <Badge variant="secondary" className="ml-1 text-[10px] px-1.5">{entityTabCounts.all}</Badge>
            </TabsTrigger>
            <TabsTrigger value="lead" className="gap-1.5">
              <Users className="h-3.5 w-3.5" /> Leads <Badge variant="secondary" className="ml-1 text-[10px] px-1.5">{entityTabCounts.lead}</Badge>
            </TabsTrigger>
            <TabsTrigger value="prospect" className="gap-1.5">
              <Target className="h-3.5 w-3.5" /> Prospects <Badge variant="secondary" className="ml-1 text-[10px] px-1.5">{entityTabCounts.prospect}</Badge>
            </TabsTrigger>
            <TabsTrigger value="closure" className="gap-1.5">
              <Handshake className="h-3.5 w-3.5" /> Deals <Badge variant="secondary" className="ml-1 text-[10px] px-1.5">{entityTabCounts.closure}</Badge>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <SmartFilterBar filters={smartFilters} />
        <UnifiedListToolbar filters={filters} filterConfigs={filterConfigs} searchPlaceholder="Search sales tasks..." module="sales_tasks" showSavedViews />

        {/* Content */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16"><div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
        ) : viewMode === 'kanban' ? (
          <TaskKanbanBoard tasks={filteredTasks} onStatusChange={handleStatusChange} />
        ) : (
          <div className="bg-card border rounded-lg">
            <div className="px-4 py-3 border-b border-border/50 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Sales Tasks</h3>
              <span className="text-xs text-muted-foreground">{filteredTasks.length} tasks</span>
            </div>
            {filteredTasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mb-3">
                  <ListTodo className="w-6 h-6 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">No sales tasks found</p>
                <Button size="sm" variant="outline" className="mt-3" onClick={() => setIsCreateOpen(true)}>
                  <Plus className="h-3.5 w-3.5 mr-1" /> Create First Sales Task
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {filteredTasks.map((task: any) => (
                  <div
                    key={task.id}
                    className={cn(
                      'flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors',
                      bulkDelete.isSelected(task.id) && 'bg-primary/[0.03]'
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <Checkbox checked={bulkDelete.isSelected(task.id)} onCheckedChange={() => bulkDelete.toggleSelection(task.id)} />
                      {getStatusIcon(task.status)}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-medium cursor-pointer hover:text-primary transition-colors truncate" onClick={() => navigate(`/tasks/${task.id}`)}>{task.title}</h3>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          {getPriorityDot(task.priority)}
                          <span className="text-[10px] text-muted-foreground capitalize">{task.priority}</span>
                          {task.linked_entity_type && (
                            <Badge variant="outline" className="text-[9px] gap-1 px-1.5 py-0">
                              {getEntityIcon(task.linked_entity_type)}
                              {getEntityLabel(task.linked_entity_type)}
                            </Badge>
                          )}
                          {task.due_date && (
                            <span className={cn(
                              'text-[10px] flex items-center gap-0.5',
                              new Date(task.due_date) < new Date() && task.status !== 'done' ? 'text-destructive' : 'text-muted-foreground'
                            )}>
                              <Calendar className="h-2.5 w-2.5" />{format(new Date(task.due_date), 'MMM d')}
                            </span>
                          )}
                          {task.owner && <span className="text-[10px] text-muted-foreground">→ {task.owner.full_name}</span>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <EntityTimeTracker
                        entityType="task"
                        entityId={task.id}
                        entityName={task.title}
                        taskId={task.id}
                        compact
                      />
                      <Select value={task.status} onValueChange={(v) => handleStatusChange(task.id, v as TaskStatus)}>
                        <SelectTrigger className="w-28 h-7 text-[11px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="open">Open</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="done">Done</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <BulkActionBar
          selectedIds={bulkDelete.selectedIds}
          entityType="tasks"
          tableName="tasks"
          onClear={bulkDelete.clearSelection}
          onDelete={() => bulkDelete.softDelete.mutate(Array.from(bulkDelete.selectedIds))}
          isDeleting={bulkDelete.softDelete.isPending}
          canDelete={bulkDelete.canDelete}
          actions={bulkActions}
          queryKeyToInvalidate={['sales_tasks']}
        />
      </div>
    </MainLayout>
  );
};

export default SalesTasks;
