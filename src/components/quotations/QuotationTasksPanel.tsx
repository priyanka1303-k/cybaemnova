import React, { useState } from 'react';
import { useTasks, Task, TaskStatus, TaskPriority } from '@/hooks/useTasks';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Plus, CheckCircle2, Clock, AlertCircle, Loader2,
  Calendar, User, MoreHorizontal, Pencil, Trash2, Link2, Unlink
} from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { formatDate } from '@/lib/formatters';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface QuotationTasksPanelProps {
  quotationId: string;
  quotationTitle: string;
}

const TASK_STATUS_CONFIG: Record<string, { label: string; icon: React.ReactNode; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  open: { label: 'Pending', icon: <Clock className="w-3 h-3" />, variant: 'secondary' },
  in_progress: { label: 'In Progress', icon: <Loader2 className="w-3 h-3" />, variant: 'default' },
  done: { label: 'Completed', icon: <CheckCircle2 className="w-3 h-3" />, variant: 'outline' },
  overdue: { label: 'Overdue', icon: <AlertCircle className="w-3 h-3" />, variant: 'destructive' },
};

const QuotationTasksPanel: React.FC<QuotationTasksPanelProps> = ({ quotationId, quotationTitle }) => {
  const { user } = useAuth();
  const { tasks, isLoading, createTask, updateTask, deleteTask } = useTasks({
    linkedEntityType: 'quotation',
    linkedEntityId: quotationId,
  });
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [showDependencyDialog, setShowDependencyDialog] = useState<string | null>(null);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    priority: 'medium' as TaskPriority,
    status: 'open' as TaskStatus,
    due_date: '',
    notes: '',
    dependency_task_id: '',
  });

  const { data: teamMembers = [] } = useQuery({
    queryKey: ['team-members-quotation-tasks'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('id, full_name').order('full_name');
      return data || [];
    },
  });

  const [assigneeId, setAssigneeId] = useState('');

  const handleCreateTask = async () => {
    if (!newTask.title.trim()) return;
    await createTask.mutateAsync({
      title: newTask.title,
      description: newTask.description || undefined,
      linked_entity_type: 'quotation',
      linked_entity_id: quotationId,
      priority: newTask.priority,
      status: newTask.status,
      due_date: newTask.due_date || undefined,
      notes: newTask.notes || undefined,
      owner_id: assigneeId || user?.id || '',
    });
    setNewTask({ title: '', description: '', priority: 'medium', status: 'open', due_date: '', notes: '', dependency_task_id: '' });
    setAssigneeId('');
    setShowAddDialog(false);
  };

  const handleUpdateStatus = async (taskId: string, status: TaskStatus) => {
    await updateTask.mutateAsync({ id: taskId, status });
  };

  const handleDeleteTask = async (taskId: string) => {
    await deleteTask.mutateAsync(taskId);
  };

  const handleSetDependency = async (taskId: string, dependencyId: string | null) => {
    await updateTask.mutateAsync({
      id: taskId,
      dependency_task_id: dependencyId || undefined,
      dependency_status: dependencyId ? 'done' : undefined,
    } as any);
    setShowDependencyDialog(null);
  };

  const handleSaveEdit = async () => {
    if (!editingTask) return;
    await updateTask.mutateAsync({
      id: editingTask.id,
      title: editingTask.title,
      description: editingTask.description,
      priority: editingTask.priority,
      status: editingTask.status,
      due_date: editingTask.due_date,
      notes: editingTask.notes,
    });
    setEditingTask(null);
  };

  const getDependencyTask = (dependencyId?: string) => {
    if (!dependencyId) return null;
    return tasks.find(t => t.id === dependencyId);
  };

  const isBlocked = (task: Task) => {
    if (!task.dependency_task_id) return false;
    const dep = getDependencyTask(task.dependency_task_id);
    return dep && dep.status !== 'done';
  };

  const pendingTasks = tasks.filter(t => t.status === 'open' || t.status === 'overdue');
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress');
  const completedTasks = tasks.filter(t => t.status === 'done');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Quotation Tasks & Dependencies</h3>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline">
              <Plus className="w-4 h-4 mr-1" /> Add Task
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Task for {quotationTitle}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Task Title *</Label>
                <Input
                  placeholder="e.g., Review pricing with manager"
                  value={newTask.title}
                  onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))}
                />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea
                  placeholder="Task details..."
                  value={newTask.description}
                  onChange={e => setNewTask(p => ({ ...p, description: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Priority</Label>
                  <Select value={newTask.priority} onValueChange={v => setNewTask(p => ({ ...p, priority: v as TaskPriority }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Due Date</Label>
                  <Input type="date" value={newTask.due_date} onChange={e => setNewTask(p => ({ ...p, due_date: e.target.value }))} />
                </div>
              </div>
              <div>
                <Label>Assign To</Label>
                <Select value={assigneeId} onValueChange={setAssigneeId}>
                  <SelectTrigger><SelectValue placeholder="Select assignee" /></SelectTrigger>
                  <SelectContent>
                    {teamMembers.map(m => (
                      <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {tasks.length > 0 && (
                <div>
                  <Label className="flex items-center gap-1">
                    <Link2 className="w-3 h-3" /> Depends On
                  </Label>
                  <Select value={newTask.dependency_task_id} onValueChange={v => setNewTask(p => ({ ...p, dependency_task_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="No dependency" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No dependency</SelectItem>
                      {tasks.map(t => (
                        <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">This task will be blocked until the dependency is completed</p>
                </div>
              )}
              <div>
                <Label>Notes</Label>
                <Textarea
                  placeholder="Additional notes..."
                  value={newTask.notes}
                  onChange={e => setNewTask(p => ({ ...p, notes: e.target.value }))}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
                <Button onClick={handleCreateTask} disabled={!newTask.title.trim() || createTask.isPending}>
                  {createTask.isPending && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
                  Create Task
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Task Stats */}
      <div className="grid grid-cols-3 gap-2">
        <Card className="p-3">
          <div className="text-xs text-muted-foreground">Pending</div>
          <div className="text-lg font-bold text-foreground">{pendingTasks.length}</div>
        </Card>
        <Card className="p-3">
          <div className="text-xs text-muted-foreground">In Progress</div>
          <div className="text-lg font-bold text-foreground">{inProgressTasks.length}</div>
        </Card>
        <Card className="p-3">
          <div className="text-xs text-muted-foreground">Completed</div>
          <div className="text-lg font-bold text-foreground">{completedTasks.length}</div>
        </Card>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {!isLoading && tasks.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <CheckCircle2 className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm">No tasks yet. Create tasks to track quotation dependencies and progress.</p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {tasks.map(task => {
          const statusConfig = TASK_STATUS_CONFIG[task.status] || TASK_STATUS_CONFIG.open;
          const blocked = isBlocked(task);
          const depTask = getDependencyTask(task.dependency_task_id);
          return (
            <Card key={task.id} className={`p-3 ${blocked ? 'opacity-70 border-dashed' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="font-medium text-sm text-foreground truncate">{task.title}</span>
                    <Badge variant={statusConfig.variant} className="text-xs flex items-center gap-1 shrink-0">
                      {statusConfig.icon} {statusConfig.label}
                    </Badge>
                    <Badge variant={
                      task.priority === 'urgent' ? 'destructive' :
                      task.priority === 'high' ? 'destructive' :
                      task.priority === 'medium' ? 'default' : 'secondary'
                    } className="text-xs shrink-0">
                      {task.priority}
                    </Badge>
                    {blocked && (
                      <Badge variant="outline" className="text-xs text-amber-600 border-amber-300">
                        <Link2 className="w-3 h-3 mr-1" /> Blocked
                      </Badge>
                    )}
                  </div>
                  {task.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-1">{task.description}</p>
                  )}
                  {depTask && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                      <Link2 className="w-3 h-3" />
                      <span>Depends on: <strong>{depTask.title}</strong></span>
                      <Badge variant={depTask.status === 'done' ? 'outline' : 'secondary'} className="text-xs ml-1">
                        {depTask.status === 'done' ? '✓ Done' : depTask.status}
                      </Badge>
                    </div>
                  )}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    {task.due_date && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {formatDate(task.due_date)}
                      </span>
                    )}
                    {task.owner?.full_name && (
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" /> {task.owner.full_name}
                      </span>
                    )}
                  </div>
                  {task.notes && (
                    <p className="text-xs text-muted-foreground mt-1 italic">Note: {task.notes}</p>
                  )}
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0">
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {task.status !== 'in_progress' && (
                      <DropdownMenuItem onClick={() => handleUpdateStatus(task.id, 'in_progress')}>
                        Mark In Progress
                      </DropdownMenuItem>
                    )}
                    {task.status !== 'done' && (
                      <DropdownMenuItem onClick={() => handleUpdateStatus(task.id, 'done')}>
                        Mark Completed
                      </DropdownMenuItem>
                    )}
                    {task.status === 'done' && (
                      <DropdownMenuItem onClick={() => handleUpdateStatus(task.id, 'open')}>
                        Reopen
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setShowDependencyDialog(task.id)}>
                      <Link2 className="w-3 h-3 mr-2" /> Set Dependency
                    </DropdownMenuItem>
                    {task.dependency_task_id && (
                      <DropdownMenuItem onClick={() => handleSetDependency(task.id, null)}>
                        <Unlink className="w-3 h-3 mr-2" /> Remove Dependency
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setEditingTask({ ...task })}>
                      <Pencil className="w-3 h-3 mr-2" /> Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive" onClick={() => handleDeleteTask(task.id)}>
                      <Trash2 className="w-3 h-3 mr-2" /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Set Dependency Dialog */}
      <Dialog open={!!showDependencyDialog} onOpenChange={open => !open && setShowDependencyDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set Task Dependency</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Select a task that must be completed before this task can proceed.
            </p>
            <Select onValueChange={v => showDependencyDialog && handleSetDependency(showDependencyDialog, v === 'none' ? null : v)}>
              <SelectTrigger><SelectValue placeholder="Select dependency..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No dependency</SelectItem>
                {tasks
                  .filter(t => t.id !== showDependencyDialog)
                  .map(t => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.title} ({TASK_STATUS_CONFIG[t.status]?.label || t.status})
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Task Dialog */}
      <Dialog open={!!editingTask} onOpenChange={open => !open && setEditingTask(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
          </DialogHeader>
          {editingTask && (
            <div className="space-y-4">
              <div>
                <Label>Title</Label>
                <Input value={editingTask.title} onChange={e => setEditingTask(p => p ? { ...p, title: e.target.value } : null)} />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea value={editingTask.description || ''} onChange={e => setEditingTask(p => p ? { ...p, description: e.target.value } : null)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Status</Label>
                  <Select value={editingTask.status} onValueChange={v => setEditingTask(p => p ? { ...p, status: v as TaskStatus } : null)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open">Pending</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="done">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Priority</Label>
                  <Select value={editingTask.priority} onValueChange={v => setEditingTask(p => p ? { ...p, priority: v as TaskPriority } : null)}>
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
                <Label>Due Date</Label>
                <Input type="date" value={editingTask.due_date || ''} onChange={e => setEditingTask(p => p ? { ...p, due_date: e.target.value } : null)} />
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea value={editingTask.notes || ''} onChange={e => setEditingTask(p => p ? { ...p, notes: e.target.value } : null)} />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditingTask(null)}>Cancel</Button>
                <Button onClick={handleSaveEdit} disabled={updateTask.isPending}>
                  {updateTask.isPending && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
                  Save Changes
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default QuotationTasksPanel;
