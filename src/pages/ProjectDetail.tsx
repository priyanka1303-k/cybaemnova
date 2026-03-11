import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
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
import { useProjectCategories } from '@/hooks/useProjectCategories';
import { useAuth } from '@/contexts/AuthContext';
import { EmptyState } from '@/components/common/EmptyState';
import ProjectAssignmentsPanel from '@/components/projects/ProjectAssignmentsPanel';
import EntityTimeTracker from '@/components/shared/EntityTimeTracker';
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
import { cn } from '@/lib/utils';

const statusConfig: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: any; color: string }> = {
  draft: { variant: 'secondary', icon: FolderKanban, color: 'text-muted-foreground' },
  active: { variant: 'default', icon: Activity, color: 'text-primary' },
  on_hold: { variant: 'secondary', icon: Pause, color: 'text-warning' },
  at_risk: { variant: 'destructive', icon: AlertTriangle, color: 'text-destructive' },
  delayed: { variant: 'destructive', icon: Clock, color: 'text-destructive' },
  completed: { variant: 'outline', icon: CheckCircle2, color: 'text-success' },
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
  const { activeCategories } = useProjectCategories();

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
      title: newTask.title, description: newTask.description,
      due_date: newTask.due_date || undefined, priority: newTask.priority,
      owner_id: newTask.owner_id, project_id: id,
    } as any, {
      onSuccess: () => { setIsAddTaskOpen(false); setNewTask({ title: '', description: '', due_date: '', priority: 'medium', owner_id: '', estimated_hours: '', is_billable: true }); },
    });
  };

  const handleStartTimer = () => { if (id) startTimer.mutate({ project_id: id, module_type: 'delivery', related_record_id: id, related_record_name: project?.project_name }); };
  const handleStopTimer = () => { if (activeTimer?.id) stopTimer.mutate(activeTimer.id); };

  const handleManualEntry = () => {
    if (id) {
      createManualEntry.mutate({
        project_id: id, task_id: manualEntry.task_id || undefined,
        start_time: manualEntry.start_time, end_time: manualEntry.end_time,
        is_billable: manualEntry.is_billable, notes: manualEntry.notes,
        manual_reason: manualEntry.manual_reason,
        module_type: 'delivery', related_record_id: id, related_record_name: project?.project_name,
      }, {
        onSuccess: () => { setIsManualTimeOpen(false); setManualEntry({ start_time: '', end_time: '', notes: '', is_billable: true, manual_reason: '', task_id: '' }); },
      });
    }
  };

  const handleStatusChange = (newStatus: string) => { if (id) updateProject.mutate({ id, status: newStatus as ProjectStatus }); };
  const handleCategoryChange = (categoryId: string) => { if (id) updateProject.mutate({ id, category_id: categoryId === '_none' ? null : categoryId } as any); };
  const handlePriorityChange = (priority: string) => { if (id) updateProject.mutate({ id, priority } as any); };

  const sc = statusConfig[project.status] || statusConfig.active;
  const StatusIcon = sc.icon;
  const completionPercent = dashboard?.taskCompletionPercent ?? 0;
  const totalHours = Math.round((dashboard?.totalTimeMinutes || 0) / 60 * 10) / 10;

  const getTaskStatusIcon = (status: TaskStatus) => {
    switch (status) {
      case 'done': return <CheckCircle2 className="h-3.5 w-3.5 text-success" />;
      case 'in_progress': return <Clock className="h-3.5 w-3.5 text-primary" />;
      case 'overdue': return <AlertTriangle className="h-3.5 w-3.5 text-destructive" />;
      case 'cancelled': return <XCircle className="h-3.5 w-3.5 text-muted-foreground" />;
      default: return <ListTodo className="h-3.5 w-3.5 text-muted-foreground" />;
    }
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        {/* ─── HEADER ─── */}
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon" className="mt-0.5 shrink-0 h-8 w-8" onClick={() => navigate('/projects')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h1 className="text-lg font-bold truncate">{project.project_name}</h1>
                <p className="text-[11px] text-muted-foreground">{project.client?.business_name} • PM: {project.manager?.full_name || 'Unassigned'}</p>
              </div>
              <Select value={project.status} onValueChange={handleStatusChange}>
                <SelectTrigger className="h-8 w-[130px] text-xs">
                  <Badge variant={sc.variant} className="gap-1 text-[10px]">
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
                          <Icon className={cn('h-3 w-3', cfg.color)} />
                          {key.replace('_', ' ')}
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-muted-foreground">
              {project.start_date && <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{format(new Date(project.start_date), 'MMM d, yyyy')}</span>}
              {project.end_date && <span>– {format(new Date(project.end_date), 'MMM d, yyyy')}</span>}
              <span className="flex items-center gap-1"><Target className="h-3 w-3" />{project.billable_type.replace('_', ' & ')}</span>
              {project.budget && <span>{project.currency} {project.budget.toLocaleString()}</span>}
            </div>
          </div>
        </div>

        {/* ─── KPI STRIP ─── */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {[
            { label: 'Tasks', value: dashboard?.totalTasks || 0 },
            { label: 'Done', value: dashboard?.completedTasks || 0, className: 'text-success' },
            { label: 'Overdue', value: dashboard?.overdueTasks || 0, className: (dashboard?.overdueTasks || 0) > 0 ? 'text-destructive' : '' },
            { label: 'Hours', value: `${totalHours}h` },
            { label: 'Utilization', value: `${dashboard?.utilizationPercent || 0}%`, className: 'text-primary' },
            { label: 'SLA', value: `${dashboard?.slaCompliance ?? 100}%`, className: (dashboard?.slaCompliance ?? 100) < 80 ? 'text-destructive' : 'text-success' },
          ].map(k => (
            <div key={k.label} className="bg-card border rounded-lg p-3">
              <p className={cn('text-base font-bold tabular-nums', k.className)}>{k.value}</p>
              <p className="text-[10px] text-muted-foreground">{k.label}</p>
            </div>
          ))}
        </div>

        {/* Progress */}
        <div className="bg-card border rounded-lg p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium">Completion</span>
            <span className="text-xs font-bold tabular-nums">{completionPercent}%</span>
          </div>
          <Progress value={completionPercent} className="h-1.5" />
          <div className="flex justify-between mt-1.5 text-[10px] text-muted-foreground">
            <span>{dashboard?.openTasks || 0} open</span>
            <span>{dashboard?.inProgressTasks || 0} in progress</span>
            <span>{dashboard?.completedTasks || 0} done</span>
          </div>
        </div>

        {/* Team */}
        {dashboard?.teamMembers && dashboard.teamMembers.length > 0 && (
          <div className="bg-card border rounded-lg px-4 py-3">
            <div className="flex items-center gap-2 mb-2">
              <Users className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-xs font-semibold">Team ({dashboard.teamMembers.length})</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {dashboard.teamMembers.map(m => (
                <Badge key={m.id} variant="outline" className="text-[10px]">{m.full_name} ({m.taskCount})</Badge>
              ))}
            </div>
          </div>
        )}

        {id && <ProjectAssignmentsPanel projectId={id} projectManagerId={project.project_manager_id} />}

        {/* Active Timer */}
        {activeTimer && activeTimer.project_id === id && (
          <div className="bg-card border border-primary/30 rounded-lg px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-2.5 w-2.5 rounded-full bg-destructive animate-pulse" />
              <span className="text-sm font-medium">Timer running</span>
              <span className="text-[11px] text-muted-foreground">Started {format(new Date(activeTimer.start_time), 'h:mm a')}</span>
            </div>
            <Button variant="destructive" size="sm" onClick={handleStopTimer}><Square className="h-3.5 w-3.5 mr-1" />Stop</Button>
          </div>
        )}

        {/* ─── TABS ─── */}
        <Tabs defaultValue="sprints">
          <TabsList className="h-9">
            <TabsTrigger value="sprints" className="text-xs"><Zap className="h-3.5 w-3.5 mr-1" />Sprints</TabsTrigger>
            <TabsTrigger value="burndown" className="text-xs"><TrendingUp className="h-3.5 w-3.5 mr-1" />Analytics</TabsTrigger>
            <TabsTrigger value="tasks" className="text-xs"><ListTodo className="h-3.5 w-3.5 mr-1" />Tasks</TabsTrigger>
            <TabsTrigger value="time" className="text-xs"><Timer className="h-3.5 w-3.5 mr-1" />Time</TabsTrigger>
            <TabsTrigger value="approvals" className="text-xs"><Shield className="h-3.5 w-3.5 mr-1" />Approvals</TabsTrigger>
            <TabsTrigger value="profitability" className="text-xs"><DollarSign className="h-3.5 w-3.5 mr-1" />Finance</TabsTrigger>
            <TabsTrigger value="utilization" className="text-xs"><BarChart3 className="h-3.5 w-3.5 mr-1" />Utilization</TabsTrigger>
            <TabsTrigger value="details" className="text-xs"><FolderKanban className="h-3.5 w-3.5 mr-1" />Details</TabsTrigger>
          </TabsList>

          <TabsContent value="sprints" className="mt-3">
            {id && <EnterpriseSprintBoard projectId={id} />}
          </TabsContent>

          <TabsContent value="burndown" className="mt-3 space-y-4">
            {id && (
              <>
                <DeliveryKPIBadge projectId={id} />
                <BurndownChart projectId={id} />
                <VelocityChart projectId={id} />
              </>
            )}
          </TabsContent>

          <TabsContent value="tasks" className="space-y-3 mt-3">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-semibold">Tasks ({projectTasks.length})</h2>
              <div className="flex gap-2">
                {!activeTimer && (
                  <Button variant="outline" size="sm" onClick={handleStartTimer}>
                    <Play className="h-3.5 w-3.5 mr-1" />Start Timer
                  </Button>
                )}
                <Dialog open={isAddTaskOpen} onOpenChange={setIsAddTaskOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm"><Plus className="h-3.5 w-3.5 mr-1" />Add Task</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Add Task</DialogTitle></DialogHeader>
                    <div className="space-y-4">
                      <div><Label>Title *</Label><Input value={newTask.title} onChange={e => setNewTask({ ...newTask, title: e.target.value })} /></div>
                      <div><Label>Description</Label><Textarea value={newTask.description} onChange={e => setNewTask({ ...newTask, description: e.target.value })} /></div>
                      <div className="grid grid-cols-2 gap-3">
                        <div><Label>Due Date</Label><Input type="datetime-local" value={newTask.due_date} onChange={e => setNewTask({ ...newTask, due_date: e.target.value })} /></div>
                        <div><Label>Priority</Label>
                          <Select value={newTask.priority} onValueChange={v => setNewTask({ ...newTask, priority: v as TaskPriority })}>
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
                      <div><Label>Assign To *</Label>
                        <Select value={newTask.owner_id} onValueChange={v => setNewTask({ ...newTask, owner_id: v })}>
                          <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
                          <SelectContent>{activeUsers.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <Button onClick={handleAddTask} disabled={!newTask.title || !newTask.owner_id} className="w-full">Add Task</Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {projectTasks.length === 0 ? (
              <EmptyState icon={ListTodo} title="No tasks yet" description="Add a task to get started." />
            ) : (
              <div className="bg-card border rounded-lg p-2 space-y-1">
                {projectTasks.map(task => (
                  <div key={task.id} className="flex items-center justify-between px-3 py-2 rounded-md hover:bg-muted/40 cursor-pointer transition-colors" onClick={() => navigate(`/tasks/${task.id}`)}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      {getTaskStatusIcon(task.status)}
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{task.title}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {task.due_date && <p className="text-[10px] text-muted-foreground">{format(new Date(task.due_date), 'MMM d')}</p>}
                          {task.owner && <span className="text-[10px] text-muted-foreground">→ {task.owner.full_name}</span>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <EntityTimeTracker
                        entityType="task"
                        entityId={task.id}
                        entityName={task.title}
                        projectId={id}
                        taskId={task.id}
                        compact
                      />
                      <Select value={task.status} onValueChange={v => updateTask.mutate({ id: task.id, status: v as TaskStatus })}>
                        <SelectTrigger className="w-[100px] h-7 text-[11px]" onClick={e => e.stopPropagation()}><SelectValue /></SelectTrigger>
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
          </TabsContent>

          <TabsContent value="time" className="space-y-3 mt-3">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-semibold">Time Logs ({timeEntries.length})</h2>
              <Dialog open={isManualTimeOpen} onOpenChange={setIsManualTimeOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="outline"><Plus className="h-3.5 w-3.5 mr-1" />Manual</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Manual Time Entry</DialogTitle></DialogHeader>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div><Label>Start *</Label><Input type="datetime-local" value={manualEntry.start_time} onChange={e => setManualEntry({ ...manualEntry, start_time: e.target.value })} /></div>
                      <div><Label>End *</Label><Input type="datetime-local" value={manualEntry.end_time} onChange={e => setManualEntry({ ...manualEntry, end_time: e.target.value })} /></div>
                    </div>
                    <div><Label>Task</Label>
                      <Select value={manualEntry.task_id} onValueChange={v => setManualEntry({ ...manualEntry, task_id: v })}>
                        <SelectTrigger><SelectValue placeholder="Select task" /></SelectTrigger>
                        <SelectContent>{projectTasks.map(t => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div><Label>Notes</Label><Textarea value={manualEntry.notes} onChange={e => setManualEntry({ ...manualEntry, notes: e.target.value })} /></div>
                    <Button onClick={handleManualEntry} disabled={!manualEntry.start_time || !manualEntry.end_time} className="w-full">Add Entry</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {timeEntries.length === 0 ? (
              <EmptyState icon={Clock} title="No time entries" description="Start tracking or add a manual entry." />
            ) : (
              <div className="bg-card border rounded-lg p-2 space-y-1">
                {timeEntries.map(entry => (
                  <div key={entry.id} className="flex items-center justify-between px-3 py-2 rounded-md hover:bg-muted/40">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{entry.user?.full_name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {format(new Date(entry.start_time), 'MMM d, h:mm a')}
                        {entry.end_time && ` — ${format(new Date(entry.end_time), 'h:mm a')}`}
                      </p>
                      {entry.task && <p className="text-[10px] text-muted-foreground mt-0.5">{entry.task.title}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={entry.is_billable ? 'default' : 'secondary'} className="text-[10px]">
                        {entry.is_billable ? 'Bill' : 'Non-bill'}
                      </Badge>
                      <span className="text-xs font-mono tabular-nums text-muted-foreground">
                        {entry.duration_minutes ? `${Math.floor(entry.duration_minutes / 60)}h ${entry.duration_minutes % 60}m` : 'Running'}
                      </span>
                      {entry.is_running && <div className="h-2 w-2 rounded-full bg-destructive animate-pulse" />}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="approvals" className="mt-3">
            {id && <TimeApproval projectId={id} />}
          </TabsContent>

          <TabsContent value="profitability" className="mt-3">
            {id && <ProjectProfitabilityCard projectId={id} />}
          </TabsContent>

          <TabsContent value="utilization" className="mt-3">
            <UtilizationReport />
          </TabsContent>

          <TabsContent value="details" className="mt-3">
            <div className="bg-card border rounded-lg p-4 space-y-4">
              {/* Editable Category & Priority */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide mb-1">Category</p>
                  <Select value={(project as any).category_id || '_none'} onValueChange={handleCategoryChange}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Select category" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="_none">— None —</SelectItem>
                      {activeCategories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide mb-1">Priority</p>
                  <Select value={(project as any).priority || 'medium'} onValueChange={handlePriorityChange}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {[
                  { label: 'Client', value: project.client?.business_name },
                  { label: 'Project Manager', value: project.manager?.full_name },
                  { label: 'Billable Type', value: project.billable_type.replace('_', ' & ') },
                  { label: 'Currency', value: project.currency },
                  project.budget != null ? { label: 'Budget', value: `${project.currency} ${project.budget.toLocaleString()}` } : null,
                  project.estimated_hours != null ? { label: 'Estimated Hours', value: `${project.estimated_hours}h` } : null,
                  project.start_date ? { label: 'Start', value: format(new Date(project.start_date), 'MMM d, yyyy') } : null,
                  project.end_date ? { label: 'End', value: format(new Date(project.end_date), 'MMM d, yyyy') } : null,
                ].filter(Boolean).map(d => (
                  <div key={d!.label}>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{d!.label}</p>
                    <p className="text-sm font-medium mt-0.5">{d!.value}</p>
                  </div>
                ))}
              </div>
              {project.description && (
                <div className="border-t border-border/50 pt-3">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide mb-1">Description</p>
                  <p className="text-sm">{project.description}</p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default ProjectDetail;
