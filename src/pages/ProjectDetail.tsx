import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useProjects } from '@/hooks/useProjects';
import { useTasks, TaskPriority, TaskStatus } from '@/hooks/useTasks';
import { useTimeEntries } from '@/hooks/useTimeEntries';
import { useUsers } from '@/hooks/useUsers';
import { ArrowLeft, Plus, Clock, Play, Square, CheckCircle2, AlertTriangle, ListTodo } from 'lucide-react';
import { format } from 'date-fns';

const ProjectDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { projects } = useProjects();
  const project = projects.find(p => p.id === id);
  const { tasks, createTask, updateTask } = useTasks({ projectId: id });
  const { timeEntries, activeTimer, startTimer, stopTimer, createManualEntry, stats } = useTimeEntries({ projectId: id });
  const { activeUsers } = useUsers();

  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);
  const [isManualTimeOpen, setIsManualTimeOpen] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', due_date: '', priority: 'medium' as TaskPriority, owner_id: '', estimated_hours: '', is_billable: true });
  const [manualEntry, setManualEntry] = useState({ start_time: '', end_time: '', notes: '', is_billable: true, manual_reason: '', task_id: '' });

  // Also fetch tasks linked via project_id column
  const projectTasks = useMemo(() => tasks, [tasks]);

  if (!project) {
    return (
      <MainLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Project not found</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate('/projects')}>Back to Projects</Button>
        </div>
      </MainLayout>
    );
  }

  const handleAddTask = () => {
    createTask.mutate({
      title: newTask.title,
      description: newTask.description,
      due_date: newTask.due_date || undefined,
      priority: newTask.priority,
      owner_id: newTask.owner_id,
      project_id: id,
    } as any, {
      onSuccess: () => {
        setIsAddTaskOpen(false);
        setNewTask({ title: '', description: '', due_date: '', priority: 'medium', owner_id: '', estimated_hours: '', is_billable: true });
      },
    });
  };

  const handleStartTimer = () => {
    if (id) startTimer.mutate({ project_id: id });
  };

  const handleStopTimer = () => {
    if (activeTimer?.id) stopTimer.mutate(activeTimer.id);
  };

  const handleManualEntry = () => {
    if (id) {
      createManualEntry.mutate({
        project_id: id,
        task_id: manualEntry.task_id || undefined,
        start_time: manualEntry.start_time,
        end_time: manualEntry.end_time,
        is_billable: manualEntry.is_billable,
        notes: manualEntry.notes,
        manual_reason: manualEntry.manual_reason,
      }, {
        onSuccess: () => {
          setIsManualTimeOpen(false);
          setManualEntry({ start_time: '', end_time: '', notes: '', is_billable: true, manual_reason: '', task_id: '' });
        },
      });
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

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/projects')}><ArrowLeft className="h-5 w-5" /></Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">{project.project_name}</h1>
            <p className="text-muted-foreground">{project.client?.business_name} • {project.billable_type.replace('_', ' & ')}</p>
          </div>
          <Badge variant={project.status === 'active' ? 'default' : 'secondary'}>{project.status}</Badge>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card><CardContent className="pt-4"><div className="text-2xl font-bold">{projectTasks.length}</div><p className="text-muted-foreground text-sm">Tasks</p></CardContent></Card>
          <Card><CardContent className="pt-4"><div className="text-2xl font-bold text-green-500">{projectTasks.filter(t => t.status === 'done').length}</div><p className="text-muted-foreground text-sm">Completed</p></CardContent></Card>
          <Card><CardContent className="pt-4"><div className="text-2xl font-bold">{stats.totalHours}h</div><p className="text-muted-foreground text-sm">Total Hours</p></CardContent></Card>
          <Card><CardContent className="pt-4"><div className="text-2xl font-bold text-blue-500">{stats.billableHours}h</div><p className="text-muted-foreground text-sm">Billable Hours</p></CardContent></Card>
          <Card><CardContent className="pt-4"><div className="text-2xl font-bold">{stats.utilizationPercent}%</div><p className="text-muted-foreground text-sm">Utilization</p></CardContent></Card>
        </div>

        {/* Active Timer */}
        {activeTimer && activeTimer.project_id === id && (
          <Card className="border-primary">
            <CardContent className="pt-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-red-500 animate-pulse" />
                <span className="font-medium">Timer running</span>
                <span className="text-muted-foreground text-sm">Started {format(new Date(activeTimer.start_time), 'h:mm a')}</span>
              </div>
              <Button variant="destructive" size="sm" onClick={handleStopTimer}><Square className="h-4 w-4 mr-1" /> Stop</Button>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="tasks">
          <TabsList>
            <TabsTrigger value="tasks">Tasks</TabsTrigger>
            <TabsTrigger value="time">Time Logs</TabsTrigger>
            <TabsTrigger value="details">Details</TabsTrigger>
          </TabsList>

          <TabsContent value="tasks" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold">Tasks</h2>
              <div className="flex gap-2">
                {!activeTimer && (
                  <Button variant="outline" size="sm" onClick={handleStartTimer}><Play className="h-4 w-4 mr-1" /> Start Timer</Button>
                )}
                <Dialog open={isAddTaskOpen} onOpenChange={setIsAddTaskOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Task</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Add Task</DialogTitle></DialogHeader>
                    <div className="space-y-4">
                      <div><Label>Title *</Label><Input value={newTask.title} onChange={e => setNewTask({ ...newTask, title: e.target.value })} /></div>
                      <div><Label>Description</Label><Textarea value={newTask.description} onChange={e => setNewTask({ ...newTask, description: e.target.value })} /></div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Due Date</Label>
                          <Input type="datetime-local" value={newTask.due_date} onChange={e => setNewTask({ ...newTask, due_date: e.target.value })} />
                        </div>
                        <div>
                          <Label>Priority</Label>
                          <Select value={newTask.priority} onValueChange={v => setNewTask({ ...newTask, priority: v as TaskPriority })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="low">🟢 Low</SelectItem>
                              <SelectItem value="medium">🟡 Medium</SelectItem>
                              <SelectItem value="high">🔴 High</SelectItem>
                              <SelectItem value="urgent">🚨 Urgent</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div>
                        <Label>Assign To *</Label>
                        <Select value={newTask.owner_id} onValueChange={v => setNewTask({ ...newTask, owner_id: v })}>
                          <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
                          <SelectContent>
                            {activeUsers.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <Button onClick={handleAddTask} disabled={!newTask.title || !newTask.owner_id} className="w-full">Add Task</Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {projectTasks.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No tasks yet. Add a task to get started.</div>
            ) : (
              <div className="space-y-2">
                {projectTasks.map(task => (
                  <div key={task.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 cursor-pointer" onClick={() => navigate(`/tasks/${task.id}`)}>
                    <div className="flex items-center gap-3">
                      {getStatusIcon(task.status)}
                      <div>
                        <p className="font-medium text-sm hover:underline">{task.title}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {task.due_date && <p className="text-xs text-muted-foreground">{format(new Date(task.due_date), 'MMM d, h:mm a')}</p>}
                          {task.owner && <span className="text-xs text-muted-foreground">→ {task.owner.full_name}</span>}
                        </div>
                      </div>
                    </div>
                    <Select value={task.status} onValueChange={v => updateTask.mutate({ id: task.id, status: v as TaskStatus })}>
                      <SelectTrigger className="w-28 h-8 text-xs" onClick={e => e.stopPropagation()}><SelectValue /></SelectTrigger>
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
          </TabsContent>

          <TabsContent value="time" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold">Time Logs</h2>
              <Dialog open={isManualTimeOpen} onOpenChange={setIsManualTimeOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="outline"><Plus className="h-4 w-4 mr-1" /> Manual Entry</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Manual Time Entry</DialogTitle></DialogHeader>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div><Label>Start Time *</Label><Input type="datetime-local" value={manualEntry.start_time} onChange={e => setManualEntry({ ...manualEntry, start_time: e.target.value })} /></div>
                      <div><Label>End Time *</Label><Input type="datetime-local" value={manualEntry.end_time} onChange={e => setManualEntry({ ...manualEntry, end_time: e.target.value })} /></div>
                    </div>
                    <div><Label>Task (optional)</Label>
                      <Select value={manualEntry.task_id} onValueChange={v => setManualEntry({ ...manualEntry, task_id: v })}>
                        <SelectTrigger><SelectValue placeholder="Select task" /></SelectTrigger>
                        <SelectContent>
                          {projectTasks.map(t => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div><Label>Notes</Label><Textarea value={manualEntry.notes} onChange={e => setManualEntry({ ...manualEntry, notes: e.target.value })} /></div>
                    <div><Label>Reason (required if &gt; 8h)</Label><Input value={manualEntry.manual_reason} onChange={e => setManualEntry({ ...manualEntry, manual_reason: e.target.value })} /></div>
                    <Button onClick={handleManualEntry} disabled={!manualEntry.start_time || !manualEntry.end_time} className="w-full">Add Entry</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {timeEntries.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No time entries yet.</div>
            ) : (
              <div className="space-y-2">
                {timeEntries.map(entry => (
                  <div key={entry.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium text-sm">{entry.user?.full_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(entry.start_time), 'MMM d, h:mm a')}
                        {entry.end_time && ` — ${format(new Date(entry.end_time), 'h:mm a')}`}
                      </p>
                      {entry.notes && <p className="text-xs text-muted-foreground mt-1">{entry.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={entry.is_billable ? 'default' : 'secondary'}>{entry.is_billable ? 'Billable' : 'Non-billable'}</Badge>
                      <span className="text-sm font-medium">{entry.duration_minutes ? `${Math.floor(entry.duration_minutes / 60)}h ${entry.duration_minutes % 60}m` : 'Running'}</span>
                      {entry.is_running && <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="details">
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label className="text-muted-foreground">Client</Label><p className="font-medium">{project.client?.business_name}</p></div>
                  <div><Label className="text-muted-foreground">Project Manager</Label><p className="font-medium">{project.manager?.full_name}</p></div>
                  <div><Label className="text-muted-foreground">Billable Type</Label><p className="font-medium capitalize">{project.billable_type.replace('_', ' & ')}</p></div>
                  <div><Label className="text-muted-foreground">Currency</Label><p className="font-medium">{project.currency}</p></div>
                  {project.budget && <div><Label className="text-muted-foreground">Budget</Label><p className="font-medium">{project.currency} {project.budget.toLocaleString()}</p></div>}
                  {project.estimated_hours && <div><Label className="text-muted-foreground">Estimated Hours</Label><p className="font-medium">{project.estimated_hours}h</p></div>}
                  {project.start_date && <div><Label className="text-muted-foreground">Start Date</Label><p className="font-medium">{format(new Date(project.start_date), 'MMM d, yyyy')}</p></div>}
                  {project.end_date && <div><Label className="text-muted-foreground">End Date</Label><p className="font-medium">{format(new Date(project.end_date), 'MMM d, yyyy')}</p></div>}
                </div>
                {project.description && <div><Label className="text-muted-foreground">Description</Label><p className="mt-1">{project.description}</p></div>}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default ProjectDetail;
