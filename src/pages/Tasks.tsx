import { useState, useMemo, useCallback } from 'react';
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
import { useTasks, TaskStatus, TaskPriority } from '@/hooks/useTasks';
import { useUsers } from '@/hooks/useUsers';
import { useProjects } from '@/hooks/useProjects';
import { UnifiedListToolbar } from '@/components/common/UnifiedListToolbar';
import { useTableFilters } from '@/hooks/useTableFilters';
import type { FilterConfig } from '@/hooks/useTableFilters';
import { SmartFilterBar, getTaskSmartFilters } from '@/components/common/SmartFilterBar';
import { BulkActionBar } from '@/components/common/BulkActionBar';
import { TagBadge } from '@/components/tags/TagBadge';
import { useEntityTags } from '@/hooks/useTags';
import TaskKanbanBoard from '@/components/tasks/TaskKanbanBoard';
import EntityTimeTracker from '@/components/shared/EntityTimeTracker';
import { Plus, CheckCircle2, Clock, AlertTriangle, ListTodo, Calendar, FolderOpen, LayoutGrid, List, UserPlus, Timer, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';
import { useBulkDelete } from '@/hooks/useBulkDelete';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useOwnershipAccess } from '@/hooks/useOwnershipAccess';

type TaskScope = 'mine' | 'team' | 'all';

const Tasks = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { canViewAllData } = useOwnershipAccess();
  const [scope, setScope] = useState<TaskScope>(canViewAllData ? 'all' : 'mine');
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('kanban');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [smartFilterType, setSmartFilterType] = useState<string | null>(null);
  const [newTask, setNewTask] = useState({
    title: '', description: '', due_date: '', priority: 'medium' as TaskPriority, owner_id: '', project_id: '',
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

  const projectFilter = useMemo(() => {
    const f = filters.state.filters.find(f => f.field === 'project_id');
    return f ? String(f.value) : undefined;
  }, [filters.state.filters]);

  const ownerFilter = useMemo(() => {
    const f = filters.state.filters.find(f => f.field === 'owner_id');
    return f ? String(f.value) : undefined;
  }, [filters.state.filters]);

  const { tasks, isLoading, createTask, updateTask, taskStats } = useTasks({
    status: statusFilter, priority: priorityFilter, projectId: projectFilter, ownerId: ownerFilter,
  });
  const { users, activeUsers } = useUsers();
  const { projects } = useProjects();
  const bulkDelete = useBulkDelete('tasks');
  const { tagsByEntity } = useEntityTags('tasks');

  const smartCounts = useMemo(() => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    return {
      overdue: tasks.filter((t: any) => t.status === 'overdue' || (t.due_date && new Date(t.due_date) < now && t.status !== 'done')).length,
      today: tasks.filter((t: any) => t.due_date?.startsWith(today)).length,
      highPriority: tasks.filter((t: any) => t.priority === 'urgent' || t.priority === 'high').length,
    };
  }, [tasks]);

  const smartFilters = getTaskSmartFilters(smartCounts, (type) => {
    setSmartFilterType(prev => prev === type ? null : type);
  });

  const isMyTask = useCallback((t: any) => {
    if (!user) return false;
    return t.owner_id === user.id || t.assigned_by === user.id;
  }, [user]);

  const filteredTasks = useMemo(() => {
    let data = filters.filterData(tasks as any[]) as any[];
    if (scope === 'mine') data = data.filter(isMyTask);
    else if (scope === 'team') data = data.filter((t: any) => !isMyTask(t));
    if (smartFilterType === 'overdue') data = data.filter((t: any) => t.status === 'overdue' || (t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done'));
    else if (smartFilterType === 'today') { const today = new Date().toISOString().split('T')[0]; data = data.filter((t: any) => t.due_date?.startsWith(today)); }
    else if (smartFilterType === 'high_priority') data = data.filter((t: any) => t.priority === 'urgent' || t.priority === 'high');
    return data;
  }, [tasks, filters, smartFilterType, scope, isMyTask]);

  const myTaskCount = useMemo(() => (tasks as any[]).filter(isMyTask).length, [tasks, isMyTask]);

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
    { field: 'project_id', label: 'Project', type: 'select', options: projects.map(p => ({ value: p.id, label: p.project_name })) },
    { field: 'due_date', label: 'Due Date', type: 'date' },
    { field: 'created_at', label: 'Created Date', type: 'date' },
  ], [projects, activeUsers]);

  const handleCreateTask = () => {
    createTask.mutate({ ...newTask, project_id: newTask.project_id || undefined } as any, {
      onSuccess: () => { setIsCreateOpen(false); setNewTask({ title: '', description: '', due_date: '', priority: 'medium', owner_id: '', project_id: '' }); },
    });
  };

  const handleStatusChange = (taskId: string, status: TaskStatus) => updateTask.mutate({ id: taskId, status });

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

  return (
    <MainLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="page-header">Tasks</h1>
            <p className="page-subtitle">Manage tasks, assignments, and track progress</p>
          </div>
          <div className="flex items-center gap-2">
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
                <Button size="sm"><Plus className="h-3.5 w-3.5 mr-1.5" /> New Task</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create New Task</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div><Label>Title</Label><Input value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} placeholder="Task title" /></div>
                  <div><Label>Description</Label><Textarea value={newTask.description} onChange={(e) => setNewTask({ ...newTask, description: e.target.value })} placeholder="Task description" /></div>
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
                  <div>
                    <Label>Project</Label>
                    <Select value={newTask.project_id} onValueChange={(v) => setNewTask({ ...newTask, project_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Select project (optional)" /></SelectTrigger>
                      <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.project_name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <Button onClick={handleCreateTask} disabled={!newTask.title || createTask.isPending} className="w-full">Create Task</Button>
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

        {/* Scope tabs */}
        <div className="flex items-center gap-1.5 mb-2">
          {([
            { key: 'mine' as TaskScope, label: 'My Tasks', count: myTaskCount },
            { key: 'team' as TaskScope, label: 'Team Tasks', count: undefined },
            ...(canViewAllData ? [{ key: 'all' as TaskScope, label: 'All Tasks', count: tasks.length }] : []),
          ]).map(s => (
            <button
              key={s.key}
              onClick={() => setScope(s.key)}
              className={cn(
                'px-3 py-1.5 text-xs rounded-md border transition-colors flex items-center gap-1.5',
                scope === s.key ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground/70 border-border hover:bg-muted'
              )}
            >
              {s.label}
              {s.count !== undefined && (
                <span className={cn('text-[10px] px-1.5 rounded', scope === s.key ? 'bg-primary-foreground/20' : 'bg-muted')}>{s.count}</span>
              )}
            </button>
          ))}
        </div>
        <SmartFilterBar filters={smartFilters} />

        <UnifiedListToolbar filters={filters} filterConfigs={filterConfigs} searchPlaceholder="Search tasks..." module="tasks" showSavedViews />

        {/* Content */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16"><div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
        ) : viewMode === 'kanban' ? (
          <TaskKanbanBoard tasks={filteredTasks} onStatusChange={handleStatusChange} />
        ) : (
          <div className="bg-card border rounded-lg">
            <div className="px-4 py-3 border-b border-border/50 flex items-center justify-between">
              <h3 className="text-sm font-semibold">All Tasks</h3>
              <span className="text-xs text-muted-foreground">{filteredTasks.length} tasks</span>
            </div>
            {filteredTasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mb-3">
                  <ListTodo className="w-6 h-6 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">No tasks found</p>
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
                          {task.is_auto_created && <Badge variant="outline" className="text-[9px] shrink-0">Auto</Badge>}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          {getPriorityDot(task.priority)}
                          <span className="text-[10px] text-muted-foreground capitalize">{task.priority}</span>
                          {task.project && (
                            <Badge variant="outline" className="text-[9px] gap-1 px-1.5 py-0">
                              <FolderOpen className="h-2.5 w-2.5" />{task.project.project_name}
                            </Badge>
                          )}
                          {task.due_date && (
                            <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                              <Calendar className="h-2.5 w-2.5" />{format(new Date(task.due_date), 'MMM d')}
                            </span>
                          )}
                          {task.owner && <span className="text-[10px] text-muted-foreground">→ {task.owner.full_name}</span>}
                          {tagsByEntity[task.id]?.map(tag => <TagBadge key={tag.id} name={tag.name} color={tag.color} />)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <EntityTimeTracker
                        entityType="task"
                        entityId={task.id}
                        entityName={task.title}
                        projectId={task.project_id}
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
          queryKeyToInvalidate={['tasks']}
        />
      </div>
    </MainLayout>
  );
};

export default Tasks;
