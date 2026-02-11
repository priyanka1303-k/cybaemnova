import { useParams, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { ArrowLeft, Calendar, Clock, User, FolderOpen, AlertTriangle, Link2 } from 'lucide-react';
import { useTaskDetail } from '@/hooks/useTaskDetail';
import { useTasks, TaskStatus } from '@/hooks/useTasks';
import { useTimeEntries } from '@/hooks/useTimeEntries';
import { useTaskAssignments } from '@/hooks/useTaskAssignments';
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
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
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
              <FolderOpen className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Project</p>
                <p className="text-sm font-medium">{task.project?.project_name || '—'}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Deadline</p>
                <p className="text-sm font-medium">
                  {task.due_date ? format(new Date(task.due_date), 'MMM d, yyyy') : '—'}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Est. Hours</p>
                <p className="text-sm font-medium">{task.estimated_hours || '—'}</p>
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

          <TabsContent value="activity">
            <Card>
              <CardContent className="p-6">
                <TaskActivityTimeline activities={activities} isLoading={activitiesLoading} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default TaskDetail;
