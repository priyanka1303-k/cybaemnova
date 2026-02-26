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
import { Progress } from '@/components/ui/progress';
import { useProjects, ProjectStatus } from '@/hooks/useProjects';
import { useTasks, TaskPriority, TaskStatus } from '@/hooks/useTasks';
import { useTimeEntries } from '@/hooks/useTimeEntries';
import { useUsers } from '@/hooks/useUsers';
import { useProjectDashboard } from '@/hooks/useProjectDashboard';
import { useAuth } from '@/contexts/AuthContext';
import ProjectAssignmentsPanel from '@/components/projects/ProjectAssignmentsPanel';
import EnterpriseSprintBoard from '@/components/delivery/EnterpriseSprintBoard';
import BurndownChart from '@/components/delivery/BurndownChart';
import VelocityChart from '@/components/delivery/VelocityChart';
import DeliveryKPIBadge from '@/components/delivery/DeliveryKPIBadge';
import TimeApproval from '@/components/delivery/TimeApproval';
import ProjectProfitabilityCard from '@/components/delivery/ProjectProfitabilityCard';
import UtilizationReport from '@/components/delivery/UtilizationReport';
import {
  ArrowLeft, Plus, Clock, Play, Square, CheckCircle2, AlertTriangle,
  ListTodo, Users, Shield, Calendar, FolderKanban, Timer, Target,
  TrendingUp, Activity, XCircle, Pause, BarChart3, DollarSign, Zap
} from 'lucide-react';
import { format } from 'date-fns';

const statusConfig: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: any; color: string }> = {
  draft: { variant: 'secondary', icon: FolderKanban, color: 'text-muted-foreground' },
  active: { variant: 'default', icon: Activity, color: 'text-primary' },
  on_hold: { variant: 'secondary', icon: Pause, color: 'text-yellow-500' },
  at_risk: { variant: 'destructive', icon: AlertTriangle, color: 'text-destructive' },
  delayed: { variant: 'destructive', icon: Clock, color: 'text-destructive' },
  completed: { variant: 'outline', icon: CheckCircle2, color: 'text-green-600' },
  cancelled: { variant: 'destructive', icon: XCircle, color: 'text-muted-foreground' },
};

const ProjectDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { projects, updateProject } = useProjects();
  const project = projects.find(p => p.id === id);
  const { tasks, createTask, updateTask } = useTasks({ projectId: id });
  const { timeEntries, activeTimer, startTimer, stopTimer, createManualEntry, stats } = useTimeEntries({ projectId: id });
  const { activeUsers } = useUsers();
  const { dashboard } = useProjectDashboard(id);

  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);
  const [isManualTimeOpen, setIsManualTimeOpen] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', due_date: '', priority: 'medium' as TaskPriority, owner_id: '', estimated_hours: '', is_billable: true });
  const [manualEntry, setManualEntry] = useState({ start_time: '', end_time: '', notes: '', is_billable: true, manual_reason: '', task_id: '' });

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

  const handleStatusChange = (newStatus: string) => {
    if (id) {
      updateProject.mutate({ id, status: newStatus as ProjectStatus });
    }
  };

  const sc = statusConfig[project.status] || statusConfig.active;
  const StatusIcon = sc.icon;
  const completionPercent = dashboard?.taskCompletionPercent ?? 0;
  const totalHours = Math.round((dashboard?.totalTimeMinutes || 0) / 60 * 10) / 10;
  const billableHours = Math.round((dashboard?.billableTimeMinutes || 0) / 60 * 10) / 10;

  const getTaskStatusIcon = (status: TaskStatus) => {
    switch (status) {
      case 'done': return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case 'in_progress': return <Clock className="h-4 w-4 text-primary" />;
      case 'overdue': return <AlertTriangle className="h-4 w-4 text-destructive" />;
      case 'cancelled': return <XCircle className="h-4 w-4 text-muted-foreground" />;
      default: return <ListTodo className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <MainLayout>
      <div className="space-y-5">
        {/* === TOP SECTION: Header === */}
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon" className="mt-1 shrink-0" onClick={() => navigate('/projects')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h1 className="text-xl font-bold truncate">{project.project_name}</h1>
                <p className="text-sm text-muted-foreground">{project.client?.business_name} • PM: {project.manager?.full_name || 'Unassigned'}</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Select value={project.status} onValueChange={handleStatusChange}>
                  <SelectTrigger className="h-8 w-[130px] text-xs">
                    <Badge variant={sc.variant} className="gap-1">
                      <StatusIcon className="h-3 w-3" />
                      {project.status.replace('_', ' ')}
                    </Badge>
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(statusConfig).map(([key, cfg]) => {
                      const Icon = cfg.icon;
                      return (
                        <SelectItem key={key} value={key}>
                          <span className="flex items-center gap-1.5">
                            <Icon className={`h-3 w-3 ${cfg.color}`} />
                            {key.replace('_', ' ')}
                          </span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
              {project.start_date && (
                <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />Start: {format(new Date(project.start_date), 'MMM d, yyyy')}</span>
              )}
              {project.end_date && (
                <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />End: {format(new Date(project.end_date), 'MMM d, yyyy')}</span>
              )}
              <span className="flex items-center gap-1"><Target className="h-3 w-3" />{project.billable_type.replace('_', ' & ')}</span>
              {project.budget && <span className="flex items-center gap-1">{project.currency} {project.budget.toLocaleString()} budget</span>}
            </div>
          </div>
        </div>

        {/* === MIDDLE SECTION: KPI Cards === */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <Card>
            <CardContent className="pt-3 pb-3 px-3">
              <div className="text-lg font-bold">{dashboard?.totalTasks || 0}</div>
              <p className="text-xs text-muted-foreground">Total Tasks</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-3 pb-3 px-3">
              <div className="text-lg font-bold text-green-600">{dashboard?.completedTasks || 0}</div>
              <p className="text-xs text-muted-foreground">Completed</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-3 pb-3 px-3">
              <div className="text-lg font-bold text-destructive">{dashboard?.overdueTasks || 0}</div>
              <p className="text-xs text-muted-foreground">Overdue</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-3 pb-3 px-3">
              <div className="text-lg font-bold">{totalHours}h</div>
              <p className="text-xs text-muted-foreground">Time Logged</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-3 pb-3 px-3">
              <div className="text-lg font-bold text-primary">{dashboard?.utilizationPercent || 0}%</div>
              <p className="text-xs text-muted-foreground">Utilization</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-3 pb-3 px-3">
              <div className={`text-lg font-bold ${(dashboard?.slaCompliance ?? 100) < 80 ? 'text-destructive' : 'text-green-600'}`}>
                {dashboard?.slaCompliance ?? 100}%
              </div>
              <p className="text-xs text-muted-foreground">SLA</p>
            </CardContent>
          </Card>
        </div>

        {/* Progress Bar */}
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Task Completion</span>
              <span className="text-sm font-bold">{completionPercent}%</span>
            </div>
            <Progress value={completionPercent} className="h-2.5" />
            <div className="flex justify-between mt-2 text-xs text-muted-foreground">
              <span>{dashboard?.openTasks || 0} open</span>
              <span>{dashboard?.inProgressTasks || 0} in progress</span>
              <span>{dashboard?.completedTasks || 0} done</span>
            </div>
          </CardContent>
        </Card>

        {/* Team Members */}
        {dashboard?.teamMembers && dashboard.teamMembers.length > 0 && (
          <Card>
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm flex items-center gap-1.5"><Users className="h-4 w-4" />Team ({dashboard.teamMembers.length})</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-3">
              <div className="flex flex-wrap gap-2">
                {dashboard.teamMembers.map(m => (
                  <Badge key={m.id} variant="outline" className="text-xs">{m.full_name} ({m.taskCount} tasks)</Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Assigned Users */}
        {id && <ProjectAssignmentsPanel projectId={id} projectManagerId={project.project_manager_id} />}

        {/* Active Timer */}
        {activeTimer && activeTimer.project_id === id && (
          <Card className="border-primary">
            <CardContent className="pt-3 pb-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-destructive animate-pulse" />
                <span className="font-medium text-sm">Timer running</span>
                <span className="text-muted-foreground text-xs">Started {format(new Date(activeTimer.start_time), 'h:mm a')}</span>
              </div>
              <Button variant="destructive" size="sm" onClick={handleStopTimer}><Square className="h-3.5 w-3.5 mr-1" />Stop</Button>
            </CardContent>
          </Card>
        )}

        {/* === BOTTOM SECTION: Tabs === */}
        <Tabs defaultValue="sprints">
          <TabsList className="h-9 flex-wrap">
            <TabsTrigger value="sprints" className="text-xs"><Zap className="h-3.5 w-3.5 mr-1" />Sprints</TabsTrigger>
            <TabsTrigger value="burndown" className="text-xs"><TrendingUp className="h-3.5 w-3.5 mr-1" />Burndown</TabsTrigger>
            <TabsTrigger value="tasks" className="text-xs"><ListTodo className="h-3.5 w-3.5 mr-1" />Tasks</TabsTrigger>
            <TabsTrigger value="time" className="text-xs"><Timer className="h-3.5 w-3.5 mr-1" />Time Logs</TabsTrigger>
            <TabsTrigger value="approvals" className="text-xs"><Shield className="h-3.5 w-3.5 mr-1" />Approvals</TabsTrigger>
            <TabsTrigger value="profitability" className="text-xs"><DollarSign className="h-3.5 w-3.5 mr-1" />Profitability</TabsTrigger>
            <TabsTrigger value="utilization" className="text-xs"><BarChart3 className="h-3.5 w-3.5 mr-1" />Utilization</TabsTrigger>
            <TabsTrigger value="details" className="text-xs"><FolderKanban className="h-3.5 w-3.5 mr-1" />Details</TabsTrigger>
          </TabsList>

          {/* --- Sprints Tab --- */}
          <TabsContent value="sprints" className="mt-3">
            {id && <EnterpriseSprintBoard projectId={id} />}
          </TabsContent>

          {/* --- Burndown & Analytics Tab --- */}
          <TabsContent value="burndown" className="mt-3 space-y-4">
            {id && (
              <>
                <DeliveryKPIBadge projectId={id} />
                <BurndownChart projectId={id} />
                <VelocityChart projectId={id} />
              </>
            )}
          </TabsContent>

          {/* --- Tasks Tab --- */}
          <TabsContent value="tasks" className="space-y-3 mt-3">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-semibold">Tasks ({projectTasks.length})</h2>
              <div className="flex gap-2">
                {!activeTimer && (
                  <Button variant="outline" size="sm" className="h-7 text-xs" onClick={handleStartTimer}>
                    <Play className="h-3.5 w-3.5 mr-1" />Start Timer
                  </Button>
                )}
                <Dialog open={isAddTaskOpen} onOpenChange={setIsAddTaskOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="h-7 text-xs"><Plus className="h-3.5 w-3.5 mr-1" />Add Task</Button>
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
              <div className="text-center py-8 text-muted-foreground text-sm">No tasks yet. Add a task to get started.</div>
            ) : (
              <div className="space-y-1.5">
                {projectTasks.map(task => (
                  <div key={task.id} className="flex items-center justify-between p-2.5 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors" onClick={() => navigate(`/tasks/${task.id}`)}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      {getTaskStatusIcon(task.status)}
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{task.title}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {task.due_date && <p className="text-[11px] text-muted-foreground">{format(new Date(task.due_date), 'MMM d, h:mm a')}</p>}
                          {task.owner && <span className="text-[11px] text-muted-foreground">→ {task.owner.full_name}</span>}
                        </div>
                      </div>
                    </div>
                    <Select value={task.status} onValueChange={v => updateTask.mutate({ id: task.id, status: v as TaskStatus })}>
                      <SelectTrigger className="w-28 h-7 text-xs" onClick={e => e.stopPropagation()}><SelectValue /></SelectTrigger>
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

          {/* --- Time Logs Tab --- */}
          <TabsContent value="time" className="space-y-3 mt-3">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-semibold">Time Logs ({timeEntries.length})</h2>
              <Dialog open={isManualTimeOpen} onOpenChange={setIsManualTimeOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="outline" className="h-7 text-xs"><Plus className="h-3.5 w-3.5 mr-1" />Manual Entry</Button>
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
              <div className="text-center py-8 text-muted-foreground text-sm">No time entries yet.</div>
            ) : (
              <div className="space-y-1.5">
                {timeEntries.map(entry => (
                  <div key={entry.id} className="flex items-center justify-between p-2.5 border rounded-lg">
                    <div className="min-w-0">
                      <p className="font-medium text-sm">{entry.user?.full_name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {format(new Date(entry.start_time), 'MMM d, h:mm a')}
                        {entry.end_time && ` — ${format(new Date(entry.end_time), 'h:mm a')}`}
                      </p>
                      {entry.task && <p className="text-[11px] text-muted-foreground mt-0.5">Task: {entry.task.title}</p>}
                      {entry.notes && <p className="text-[11px] text-muted-foreground mt-0.5">{entry.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={entry.is_billable ? 'default' : 'secondary'} className="text-[10px]">
                        {entry.is_billable ? 'Billable' : 'Non-billable'}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">{(entry as any).approval_status || 'pending'}</Badge>
                      <span className="text-xs font-medium">{entry.duration_minutes ? `${Math.floor(entry.duration_minutes / 60)}h ${entry.duration_minutes % 60}m` : 'Running'}</span>
                      {entry.is_running && <div className="h-2 w-2 rounded-full bg-destructive animate-pulse" />}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* --- Approvals Tab --- */}
          <TabsContent value="approvals" className="mt-3">
            {id && <TimeApproval projectId={id} />}
          </TabsContent>

          {/* --- Profitability Tab --- */}
          <TabsContent value="profitability" className="mt-3">
            {id && <ProjectProfitabilityCard projectId={id} />}
          </TabsContent>

          {/* --- Utilization Tab --- */}
          <TabsContent value="utilization" className="mt-3">
            <UtilizationReport />
          </TabsContent>

          {/* --- Details Tab --- */}
          <TabsContent value="details" className="mt-3">
            <Card>
              <CardContent className="pt-5 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div><Label className="text-muted-foreground text-xs">Client</Label><p className="font-medium text-sm">{project.client?.business_name}</p></div>
                  <div><Label className="text-muted-foreground text-xs">Project Manager</Label><p className="font-medium text-sm">{project.manager?.full_name}</p></div>
                  <div><Label className="text-muted-foreground text-xs">Billable Type</Label><p className="font-medium text-sm capitalize">{project.billable_type.replace('_', ' & ')}</p></div>
                  <div><Label className="text-muted-foreground text-xs">Currency</Label><p className="font-medium text-sm">{project.currency}</p></div>
                  {project.budget != null && <div><Label className="text-muted-foreground text-xs">Budget</Label><p className="font-medium text-sm">{project.currency} {project.budget.toLocaleString()}</p></div>}
                  {project.estimated_hours != null && <div><Label className="text-muted-foreground text-xs">Estimated Hours</Label><p className="font-medium text-sm">{project.estimated_hours}h</p></div>}
                  {project.start_date && <div><Label className="text-muted-foreground text-xs">Start Date</Label><p className="font-medium text-sm">{format(new Date(project.start_date), 'MMM d, yyyy')}</p></div>}
                  {project.end_date && <div><Label className="text-muted-foreground text-xs">End Date</Label><p className="font-medium text-sm">{format(new Date(project.end_date), 'MMM d, yyyy')}</p></div>}
                </div>
                {project.description && (
                  <div><Label className="text-muted-foreground text-xs">Description</Label><p className="mt-1 text-sm">{project.description}</p></div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default ProjectDetail;
