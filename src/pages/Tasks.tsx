import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Plus, CheckCircle2, Clock, AlertTriangle, ListTodo, Calendar, FolderOpen, LayoutGrid, List, UserPlus } from 'lucide-react';
import { format } from 'date-fns';
import { useBulkDelete } from '@/hooks/useBulkDelete';

const Tasks = () => {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('kanban');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [smartFilterType, setSmartFilterType] = useState<string | null>(null);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    due_date: '',
    priority: 'medium' as TaskPriority,
    owner_id: '',
    project_id: '',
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
    status: statusFilter,
    priority: priorityFilter,
    projectId: projectFilter,
    ownerId: ownerFilter,
  });
  const { users, activeUsers } = useUsers();
  const { projects } = useProjects();
  const bulkDelete = useBulkDelete('tasks');
  const { tagsByEntity } = useEntityTags('tasks');

  // Smart filter counts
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

  const filteredTasks = useMemo(() => {
    let data = filters.filterData(tasks as any[]) as any[];
    
    if (smartFilterType === 'overdue') {
      data = data.filter((t: any) => t.status === 'overdue' || (t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done'));
    } else if (smartFilterType === 'today') {
      const today = new Date().toISOString().split('T')[0];
      data = data.filter((t: any) => t.due_date?.startsWith(today));
    } else if (smartFilterType === 'high_priority') {
      data = data.filter((t: any) => t.priority === 'urgent' || t.priority === 'high');
    }
    
    return data;
  }, [tasks, filters, smartFilterType]);

  const filterConfigs: FilterConfig[] = useMemo(() => [
    {
      field: 'status',
      label: 'Status',
      type: 'multiselect',
      options: [
        { value: 'open', label: 'Open' },
        { value: 'in_progress', label: 'In Progress' },
        { value: 'done', label: 'Done' },
        { value: 'overdue', label: 'Overdue' },
      ],
    },
    {
      field: 'priority',
      label: 'Priority',
      type: 'multiselect',
      options: [
        { value: 'urgent', label: 'Urgent' },
        { value: 'high', label: 'High' },
        { value: 'medium', label: 'Medium' },
        { value: 'low', label: 'Low' },
      ],
    },
    {
      field: 'owner_id',
      label: 'Assignee',
      type: 'select',
      options: activeUsers.map(u => ({ value: u.id, label: u.full_name || u.email })),
    },
    {
      field: 'project_id',
      label: 'Project',
      type: 'select',
      options: projects.map(p => ({ value: p.id, label: p.project_name })),
    },
    { field: 'due_date', label: 'Due Date', type: 'date' },
    { field: 'created_at', label: 'Created Date', type: 'date' },
  ], [projects, activeUsers]);

  const handleCreateTask = () => {
    createTask.mutate({
      ...newTask,
      project_id: newTask.project_id || undefined,
    } as any, {
      onSuccess: () => {
        setIsCreateOpen(false);
        setNewTask({ title: '', description: '', due_date: '', priority: 'medium', owner_id: '', project_id: '' });
      },
    });
  };

  const handleStatusChange = (taskId: string, status: TaskStatus) => {
    updateTask.mutate({ id: taskId, status });
  };

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case 'urgent': return 'destructive';
      case 'high': return 'default';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
    }
  };

  const getStatusIcon = (status: TaskStatus) => {
    switch (status) {
      case 'done': return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'in_progress': return <Clock className="h-4 w-4 text-blue-500" />;
      case 'overdue': return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default: return <ListTodo className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const bulkActions = useMemo(() => [
    {
      key: 'status',
      label: 'Change Status',
      icon: CheckCircle2,
      field: 'status',
      type: 'select' as const,
      options: [
        { value: 'open', label: 'Open' },
        { value: 'in_progress', label: 'In Progress' },
        { value: 'done', label: 'Done' },
        { value: 'cancelled', label: 'Cancelled' },
      ],
    },
    {
      key: 'priority',
      label: 'Priority',
      icon: AlertTriangle,
      field: 'priority',
      type: 'select' as const,
      options: [
        { value: 'urgent', label: 'Urgent' },
        { value: 'high', label: 'High' },
        { value: 'medium', label: 'Medium' },
        { value: 'low', label: 'Low' },
      ],
    },
    {
      key: 'owner',
      label: 'Assign To',
      icon: UserPlus,
      field: 'owner_id',
      type: 'user' as const,
    },
  ], []);

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Tasks</h1>
            <p className="text-muted-foreground">Manage your tasks and activities</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex border rounded-md">
              <Button variant={viewMode === 'kanban' ? 'default' : 'ghost'} size="sm" onClick={() => setViewMode('kanban')} className="rounded-r-none">
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button variant={viewMode === 'list' ? 'default' : 'ghost'} size="sm" onClick={() => setViewMode('list')} className="rounded-l-none">
                <List className="h-4 w-4" />
              </Button>
            </div>
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button><Plus className="h-4 w-4 mr-2" /> New Task</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create New Task</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div><Label>Title</Label><Input value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} placeholder="Task title" /></div>
                  <div><Label>Description</Label><Textarea value={newTask.description} onChange={(e) => setNewTask({ ...newTask, description: e.target.value })} placeholder="Task description" /></div>
                  <div className="grid grid-cols-2 gap-4">
                    <div><Label>Due Date</Label><Input type="datetime-local" value={newTask.due_date} onChange={(e) => setNewTask({ ...newTask, due_date: e.target.value })} /></div>
                    <div>
                      <Label>Priority</Label>
                      <Select value={newTask.priority} onValueChange={(v) => setNewTask({ ...newTask, priority: v as TaskPriority })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label>Assign To</Label>
                    <Select value={newTask.owner_id} onValueChange={(v) => setNewTask({ ...newTask, owner_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
                      <SelectContent>{users.map((user) => (<SelectItem key={user.id} value={user.id}>{user.full_name}</SelectItem>))}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Project</Label>
                    <Select value={newTask.project_id} onValueChange={(v) => setNewTask({ ...newTask, project_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Select project (optional)" /></SelectTrigger>
                      <SelectContent>{projects.map((p) => (<SelectItem key={p.id} value={p.id}>{p.project_name}</SelectItem>))}</SelectContent>
                    </Select>
                  </div>
                  <Button onClick={handleCreateTask} disabled={!newTask.title || createTask.isPending}>Create Task</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label: 'Total', value: taskStats.total, color: '' },
            { label: 'Open', value: taskStats.open, color: 'text-blue-500' },
            { label: 'In Progress', value: taskStats.inProgress, color: 'text-yellow-500' },
            { label: 'Overdue', value: taskStats.overdue, color: 'text-red-500' },
            { label: 'Completed', value: taskStats.done, color: 'text-green-500' },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="pt-4">
                <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
                <p className="text-muted-foreground text-sm">{s.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Smart Filters */}
        <SmartFilterBar filters={smartFilters} />

        {/* Unified Filters */}
        <UnifiedListToolbar
          filters={filters}
          filterConfigs={filterConfigs}
          searchPlaceholder="Search tasks..."
          module="tasks"
          showSavedViews
        />

        {/* Kanban or List View */}
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading tasks...</div>
        ) : viewMode === 'kanban' ? (
          <TaskKanbanBoard tasks={filteredTasks} onStatusChange={handleStatusChange} />
        ) : (
          <Card>
            <CardHeader><CardTitle>Task List</CardTitle></CardHeader>
            <CardContent>
              {filteredTasks.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No tasks found</div>
              ) : (
                <div className="space-y-3">
                  {filteredTasks.map((task: any) => (
                    <div
                      key={task.id}
                      className={`flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors ${bulkDelete.isSelected(task.id) ? 'bg-muted/50' : ''}`}
                    >
                      <div className="flex items-center gap-4">
                        <Checkbox checked={bulkDelete.isSelected(task.id)} onCheckedChange={() => bulkDelete.toggleSelection(task.id)} />
                        {getStatusIcon(task.status)}
                        <div>
                          <h3 className="font-medium cursor-pointer hover:underline" onClick={() => navigate(`/tasks/${task.id}`)}>{task.title}</h3>
                          {task.description && <p className="text-sm text-muted-foreground line-clamp-1">{task.description}</p>}
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant={getPriorityColor(task.priority)}>{task.priority}</Badge>
                            {task.project && (
                              <Badge variant="outline" className="text-xs flex items-center gap-1">
                                <FolderOpen className="h-3 w-3" />{task.project.project_name}
                              </Badge>
                            )}
                            {task.is_auto_created && <Badge variant="outline" className="text-xs">Auto</Badge>}
                            {task.due_date && (
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <Calendar className="h-3 w-3" />{format(new Date(task.due_date), 'MMM d, h:mm a')}
                              </span>
                            )}
                            {task.owner && <span className="text-xs text-muted-foreground">→ {task.owner.full_name}</span>}
                            {tagsByEntity[task.id]?.map(tag => (
                              <TagBadge key={tag.id} name={tag.name} color={tag.color} />
                            ))}
                          </div>
                        </div>
                      </div>
                      <Select value={task.status} onValueChange={(v) => handleStatusChange(task.id, v as TaskStatus)}>
                        <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="open">Open</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="done">Done</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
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
