import { useParams, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ArrowLeft, Calendar, Clock, User, FolderOpen, AlertTriangle, Link2, Edit, UserPlus as UserPlusIcon, CalendarDays, FileText, Paperclip } from 'lucide-react';
import EntityTimeTracker from '@/components/shared/EntityTimeTracker';
import TaskAttachments from '@/components/tasks/TaskAttachments';
import { useTaskAttachments } from '@/hooks/useTaskAttachments';
import { useTaskDetail } from '@/hooks/useTaskDetail';
import { useTasks, TaskStatus, TaskPriority } from '@/hooks/useTasks';
import { useTimeEntries } from '@/hooks/useTimeEntries';
import { useTaskAssignments } from '@/hooks/useTaskAssignments';
import { useUsers } from '@/hooks/useUsers';
import { useProjects } from '@/hooks/useProjects';
import SubtaskList from '@/components/tasks/SubtaskList';
import TaskComments from '@/components/tasks/TaskComments';
import TaskActivityTimeline from '@/components/tasks/TaskActivityTimeline';
import TaskTimeLogs from '@/components/tasks/TaskTimeLogs';
import TaskUserAssignment from '@/components/tasks/TaskUserAssignment';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';

const TaskDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { updateTask } = useTasks();
  const { activeTimer, startTimer } = useTimeEntries();
  const { assignments, assignUser, removeAssignment } = useTaskAssignments(id);
  const { attachments, uploadAttachment, deleteAttachment } = useTaskAttachments(id);
  const { users } = useUsers();
  const { projects } = useProjects();
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    notes: '',
    due_date: '',
    priority: 'medium' as TaskPriority,
    estimated_hours: '',
    project_id: '',
    owner_id: '',
  });

  const {
    task, taskLoading, subtasks, comments, activities, activitiesLoading,
    dependencies, timeEntries, timeStats, subtaskProgress,
    createSubtask, updateSubtask, deleteSubtask,
    addComment, updateComment, deleteComment,
    addDependency, removeDependency,
  } = useTaskDetail(id || '');

  // Real-time comments subscription
  useEffect(() => {
    if (!id) return;
    const channel = supabase
      .channel(`task_comments_${id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'task_comments',
        filter: `task_id=eq.${id}`,
      }, () => {
        queryClient.invalidateQueries({ queryKey: ['task_comments', id] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [id, queryClient]);

  const openEditDialog = () => {
    if (!task) return;
    setEditForm({
      title: task.title || '',
      description: task.description || '',
      notes: task.notes || '',
      due_date: task.due_date ? task.due_date.slice(0, 16) : '',
      priority: task.priority || 'medium',
      estimated_hours: task.estimated_hours?.toString() || '',
      project_id: task.project_id || '',
      owner_id: task.owner_id || '',
    });
    setShowEditDialog(true);
  };

  const handleSaveEdit = () => {
    if (!task) return;
    updateTask.mutate({
      id: task.id,
      title: editForm.title,
      description: editForm.description || undefined,
      notes: editForm.notes || undefined,
      due_date: editForm.due_date || undefined,
      priority: editForm.priority,
      estimated_hours: editForm.estimated_hours ? parseFloat(editForm.estimated_hours) : undefined,
      project_id: editForm.project_id || undefined,
      owner_id: editForm.owner_id || undefined,
    } as any, {
      onSuccess: () => {
        setShowEditDialog(false);
        queryClient.invalidateQueries({ queryKey: ['task_detail', id] });
      },
    });
  };

  if (taskLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center py-20 text-muted-foreground">Loading task...</div>
      </MainLayout>
    );
  }

  if (!task) {
    return (
      <MainLayout>
        <div className="text-center py-20">
          <p className="text-muted-foreground">Task not found</p>
          <Button variant="link" onClick={() => navigate('/tasks')}>Back to Tasks</Button>
        </div>
      </MainLayout>
    );
  }

  const getPriorityColor = (p: string) => {
    switch (p) {
      case 'urgent': return 'destructive';
      case 'high': return 'default';
      case 'medium': return 'secondary';
      default: return 'outline';
    }
  };

  const hasBlockingDeps = dependencies.some(d => d.depends_on?.status !== 'done');

  const handleStartTimer = () => {
    if (!task.project_id) return;
    startTimer.mutate({ project_id: task.project_id, task_id: id });
  };

  const handleStartSubtaskTimer = (subtaskId: string) => {
    if (!task.project_id) return;
    startTimer.mutate({ project_id: task.project_id, task_id: id });
  };

  const assignedUsersForDisplay = assignments.map(a => ({
    id: a.id,
    user_id: a.user_id,
    full_name: (a as any).full_name || (a.user as any)?.full_name,
  }));

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold">{task.title}</h1>
              <Badge variant={getPriorityColor(task.priority)}>{task.priority}</Badge>
              {task.is_auto_created && <Badge variant="outline">Auto</Badge>}
              {hasBlockingDeps && (
                <Badge variant="destructive" className="flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" /> Blocked
                </Badge>
              )}
            </div>
            {task.description && <p className="text-muted-foreground mt-1">{task.description}</p>}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={openEditDialog}>
              <Edit className="h-4 w-4 mr-1" /> Edit
            </Button>
            <Select
              value={task.status}
              onValueChange={(v) => updateTask.mutate({ id: task.id, status: v as TaskStatus })}
            >
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="done">Done</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <EntityTimeTracker
            entityType="task"
            entityId={task.id}
            entityName={task.title}
            projectId={task.project_id}
            taskId={task.id}
          />
        </div>

        {/* Assigned Users */}
        <Card>
          <CardContent className="p-4">
            <TaskUserAssignment
              assignedUsers={assignedUsersForDisplay}
              onAssign={(userId) => assignUser.mutate(userId)}
              onRemove={(assignmentId) => removeAssignment.mutate(assignmentId)}
            />
          </CardContent>
        </Card>

        {/* Meta cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <Card>
            <CardContent className="p-3 flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Owner</p>
                <p className="text-sm font-medium">{task.owner?.full_name || '—'}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 flex items-center gap-2">
              <UserPlusIcon className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Created By</p>
                <p className="text-sm font-medium">{task.assigner?.full_name || '—'}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 flex items-center gap-2">
              <FolderOpen className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Project</p>
                <p className="text-sm font-medium cursor-pointer hover:underline" onClick={() => task.project_id && navigate(`/projects/${task.project_id}`)}>
                  {task.project?.project_name || '—'}
                </p>
              </div>
            </CardContent>
          </Card>
          {task.linkedEntity && (
            <Card>
              <CardContent className="p-3 flex items-center gap-2">
                <Link2 className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground capitalize">Linked {task.linkedEntity.type}</p>
                  <p className="text-sm font-medium cursor-pointer hover:underline" onClick={() => {
                    if (task.linkedEntity.type === 'lead') navigate(`/leads/${task.linked_entity_id}`);
                    else if (task.linkedEntity.type === 'prospect') navigate(`/prospects/${task.linked_entity_id}`);
                  }}>
                    {task.linkedEntity.name}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
          <Card>
            <CardContent className="p-3 flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Created</p>
                <p className="text-sm font-medium">
                  {task.created_at ? format(new Date(task.created_at), 'MMM d, yyyy') : '—'}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Deadline</p>
                <p className={`text-sm font-medium ${task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done' ? 'text-destructive' : ''}`}>
                  {task.due_date ? format(new Date(task.due_date), 'MMM d, yyyy') : '—'}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground mb-1">Progress</p>
              <div className="flex items-center gap-2">
                <Progress value={subtaskProgress} className="flex-1" />
                <span className="text-sm font-medium">{subtaskProgress}%</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Notes section */}
        {task.notes && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Notes</span>
              </div>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{task.notes}</p>
            </CardContent>
          </Card>
        )}

        {/* Time Stats */}
        {(timeStats.totalHours > 0 || task.estimated_hours) && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Time Tracking</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Estimated</p>
                  <p className="text-lg font-semibold">{task.estimated_hours || '—'}h</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Logged</p>
                  <p className="text-lg font-semibold">{timeStats.totalHours}h</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Billable</p>
                  <p className="text-lg font-semibold">{timeStats.billableHours}h</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Efficiency</p>
                  <p className="text-lg font-semibold">{timeStats.efficiency ? `${timeStats.efficiency}%` : '—'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Dependencies warning */}
        {hasBlockingDeps && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Link2 className="h-4 w-4 text-destructive" />
                <span className="font-medium text-destructive">Blocked by incomplete tasks:</span>
              </div>
              <div className="space-y-1">
                {dependencies.filter(d => d.depends_on?.status !== 'done').map(d => (
                  <div key={d.id} className="flex items-center gap-2 text-sm">
                    <Badge variant="outline" className="text-xs">{d.depends_on?.status}</Badge>
                    <span>{d.depends_on?.title}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-5 text-xs ml-auto"
                      onClick={() => removeDependency.mutate(d.id)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs defaultValue="subtasks" className="space-y-4">
          <TabsList>
            <TabsTrigger value="subtasks">Subtasks ({subtasks.length})</TabsTrigger>
            <TabsTrigger value="time">Time Logs ({timeEntries.length})</TabsTrigger>
            <TabsTrigger value="conversation">Conversation ({comments.length})</TabsTrigger>
            <TabsTrigger value="attachments">Attachments ({attachments.length})</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
          </TabsList>

          <TabsContent value="subtasks">
            <Card>
              <CardContent className="p-6">
                <SubtaskList
                  subtasks={subtasks}
                  progress={subtaskProgress}
                  onCreateSubtask={(s) => createSubtask.mutate(s)}
                  onUpdateSubtask={(s) => updateSubtask.mutate(s)}
                  onDeleteSubtask={(id) => deleteSubtask.mutate(id)}
                  onStartTimer={handleStartSubtaskTimer}
                  isCreating={createSubtask.isPending}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="time">
            <Card>
              <CardContent className="p-6">
                <TaskTimeLogs
                  timeEntries={timeEntries}
                  timeStats={timeStats}
                  onStartTimer={task.project_id ? handleStartTimer : undefined}
                  hasActiveTimer={!!activeTimer}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="conversation">
            <Card>
              <CardContent className="p-6">
                <TaskComments
                  comments={comments}
                  onAddComment={(c) => addComment.mutate({ content: c })}
                  onUpdateComment={(id, content) => updateComment.mutate({ id, content })}
                  onDeleteComment={(id) => deleteComment.mutate(id)}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="attachments">
            <Card>
              <CardContent className="p-6">
                <TaskAttachments
                  attachments={attachments}
                  onUpload={(file) => uploadAttachment.mutate(file)}
                  onDelete={(id) => deleteAttachment.mutate(id)}
                  isUploading={uploadAttachment.isPending}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="activity">
            <Card>
              <CardContent className="p-6">
                <TaskActivityTimeline activities={activities} isLoading={activitiesLoading} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit Task Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2 max-h-[60vh] overflow-y-auto">
            <div>
              <Label>Title</Label>
              <Input value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} rows={3} />
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} rows={3} placeholder="Internal notes..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Due Date</Label>
                <Input type="datetime-local" value={editForm.due_date} onChange={(e) => setEditForm({ ...editForm, due_date: e.target.value })} />
              </div>
              <div>
                <Label>Priority</Label>
                <Select value={editForm.priority} onValueChange={(v) => setEditForm({ ...editForm, priority: v as TaskPriority })}>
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
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Estimated Hours</Label>
                <Input type="number" step="0.5" value={editForm.estimated_hours} onChange={(e) => setEditForm({ ...editForm, estimated_hours: e.target.value })} />
              </div>
              <div>
                <Label>Owner</Label>
                <Select value={editForm.owner_id} onValueChange={(v) => setEditForm({ ...editForm, owner_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select owner" /></SelectTrigger>
                  <SelectContent>
                    {users.map(u => (<SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Project</Label>
              <Select value={editForm.project_id} onValueChange={(v) => setEditForm({ ...editForm, project_id: v })}>
                <SelectTrigger><SelectValue placeholder="Select project (optional)" /></SelectTrigger>
                <SelectContent>
                  {projects.map(p => (<SelectItem key={p.id} value={p.id}>{p.project_name}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>Cancel</Button>
            <Button onClick={handleSaveEdit} disabled={!editForm.title || updateTask.isPending}>
              {updateTask.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default TaskDetail;
