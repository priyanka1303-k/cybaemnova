import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useUsers } from '@/hooks/useUsers';
import { useProjects } from '@/hooks/useProjects';
import { isManagerRole } from '@/types/crm';
import { format, isAfter, isBefore, parseISO } from 'date-fns';
import {
  Users, ChevronDown, ChevronRight, FolderKanban, CheckCircle2,
  Clock, AlertTriangle, ListTodo, Loader2,
} from 'lucide-react';

type TaskStatus = 'open' | 'in_progress' | 'done' | 'overdue' | 'cancelled';
type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

interface TaskRow {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  project_id: string | null;
  estimated_hours: number | null;
  progress_percent: number | null;
  project?: { project_name: string } | null;
}

interface AssignmentRow {
  project_id: string;
  project: { id: string; project_name: string; status: string; project_category: string | null } | null;
}

const STATUS_CONFIG: Record<TaskStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ReactNode }> = {
  open: { label: 'Pending', variant: 'secondary', icon: <Clock className="h-3 w-3" /> },
  in_progress: { label: 'In Progress', variant: 'default', icon: <Loader2 className="h-3 w-3" /> },
  done: { label: 'Completed', variant: 'outline', icon: <CheckCircle2 className="h-3 w-3" /> },
  overdue: { label: 'Overdue', variant: 'destructive', icon: <AlertTriangle className="h-3 w-3" /> },
  cancelled: { label: 'Cancelled', variant: 'secondary', icon: <ListTodo className="h-3 w-3" /> },
};

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-primary/10 text-primary',
  high: 'bg-warning/10 text-warning',
  urgent: 'bg-destructive/10 text-destructive',
};

const UserWorkloadView: React.FC = () => {
  const { user, role } = useAuth();
  const { activeUsers } = useUsers();
  const { projects } = useProjects();
  const isManager = isManagerRole(role);

  const [selectedUserId, setSelectedUserId] = useState<string>('all');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [expandedUser, setExpandedUser] = useState<string | null>(null);

  // Fetch all tasks with project info
  const { data: allTasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ['user-workload-tasks'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tasks')
        .select('id, title, status, priority, due_date, project_id, estimated_hours, progress_percent, owner_id, project:projects!tasks_project_id_fkey(project_name)')
        .is('deleted_at', null)
        .is('parent_task_id', null)
        .order('due_date', { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data ?? []) as (TaskRow & { owner_id: string })[];
    },
    enabled: !!user,
  });

  // Fetch all project assignments
  const { data: allAssignments = [] } = useQuery({
    queryKey: ['user-workload-assignments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('project_assignments')
        .select('user_id, project_id, project:projects!project_assignments_project_id_fkey(id, project_name, status, project_category)')
        .is('project.deleted_at', null);
      if (error) throw error;
      return (data ?? []) as (AssignmentRow & { user_id: string })[];
    },
    enabled: !!user,
  });

  // Build user workload data
  const userWorkloadData = useMemo(() => {
    const usersToShow = isManager
      ? (selectedUserId === 'all' ? activeUsers : activeUsers.filter(u => u.id === selectedUserId))
      : activeUsers.filter(u => u.id === user?.id);

    return usersToShow.map(u => {
      // Projects assigned to this user
      const userAssignments = allAssignments.filter(a => a.user_id === u.id && a.project);
      const userProjectIds = new Set(userAssignments.map(a => a.project_id));

      // Tasks owned by this user
      let userTasks = allTasks.filter(t => t.owner_id === u.id);

      // Apply project filter
      if (selectedProjectId !== 'all') {
        userTasks = userTasks.filter(t => t.project_id === selectedProjectId);
      }

      // Apply date filter
      if (dateFrom) {
        userTasks = userTasks.filter(t => t.due_date && !isBefore(parseISO(t.due_date), parseISO(dateFrom)));
      }
      if (dateTo) {
        userTasks = userTasks.filter(t => t.due_date && !isAfter(parseISO(t.due_date), parseISO(dateTo)));
      }

      const openTasks = userTasks.filter(t => t.status === 'open').length;
      const inProgressTasks = userTasks.filter(t => t.status === 'in_progress').length;
      const doneTasks = userTasks.filter(t => t.status === 'done').length;
      const overdueTasks = userTasks.filter(t => t.status === 'overdue').length;
      const totalTasks = userTasks.length;
      const completionRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
      const totalEstHours = userTasks.reduce((sum, t) => sum + (t.estimated_hours || 0), 0);

      // Filter assignments by project filter
      const filteredAssignments = selectedProjectId !== 'all'
        ? userAssignments.filter(a => a.project_id === selectedProjectId)
        : userAssignments;

      return {
        userId: u.id,
        userName: u.full_name,
        projectCount: selectedProjectId !== 'all' ? filteredAssignments.length : userProjectIds.size,
        assignments: filteredAssignments,
        tasks: userTasks,
        openTasks,
        inProgressTasks,
        doneTasks,
        overdueTasks,
        totalTasks,
        completionRate,
        totalEstHours,
      };
    }).sort((a, b) => b.totalTasks - a.totalTasks);
  }, [activeUsers, allTasks, allAssignments, selectedUserId, selectedProjectId, dateFrom, dateTo, isManager, user]);

  // Summary KPIs
  const summary = useMemo(() => {
    const totalUsers = userWorkloadData.length;
    const totalTasks = userWorkloadData.reduce((s, u) => s + u.totalTasks, 0);
    const totalOverdue = userWorkloadData.reduce((s, u) => s + u.overdueTasks, 0);
    const avgCompletion = totalUsers > 0
      ? Math.round(userWorkloadData.reduce((s, u) => s + u.completionRate, 0) / totalUsers)
      : 0;
    return { totalUsers, totalTasks, totalOverdue, avgCompletion };
  }, [userWorkloadData]);

  if (tasksLoading) {
    return <div className="flex items-center justify-center h-48 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading workload data…</div>;
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card className="border-dashed">
        <CardContent className="pt-4 pb-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {isManager && (
              <div>
                <Label className="text-[10px] text-muted-foreground mb-1 block">User</Label>
                <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Users</SelectItem>
                    {activeUsers.map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div>
              <Label className="text-[10px] text-muted-foreground mb-1 block">Project</Label>
              <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Projects</SelectItem>
                  {projects.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.project_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[10px] text-muted-foreground mb-1 block">From Date</Label>
              <Input type="date" className="h-8 text-xs" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
            </div>
            <div>
              <Label className="text-[10px] text-muted-foreground mb-1 block">To Date</Label>
              <Input type="date" className="h-8 text-xs" value={dateTo} onChange={e => setDateTo(e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1"><Users className="h-4 w-4 text-primary" /><span className="text-xs font-medium text-muted-foreground">Users</span></div>
            <div className="text-2xl font-bold">{summary.totalUsers}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1"><ListTodo className="h-4 w-4 text-primary" /><span className="text-xs font-medium text-muted-foreground">Total Tasks</span></div>
            <div className="text-2xl font-bold">{summary.totalTasks}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1"><AlertTriangle className="h-4 w-4 text-destructive" /><span className="text-xs font-medium text-muted-foreground">Overdue</span></div>
            <div className="text-2xl font-bold text-destructive">{summary.totalOverdue}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1"><CheckCircle2 className="h-4 w-4 text-success" /><span className="text-xs font-medium text-muted-foreground">Avg Completion</span></div>
            <div className="text-2xl font-bold">{summary.avgCompletion}%</div>
          </CardContent>
        </Card>
      </div>

      {/* User Workload Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><Users className="h-4 w-4" /> User-wise Workload Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          {userWorkloadData.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">No data found for the selected filters.</div>
          ) : (
            userWorkloadData.map(uw => {
              const isExpanded = expandedUser === uw.userId;
              return (
                <Collapsible key={uw.userId} open={isExpanded} onOpenChange={() => setExpandedUser(isExpanded ? null : uw.userId)}>
                  <CollapsibleTrigger className="w-full">
                    <div className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer">
                      <div className="flex items-center gap-3">
                        {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                          {uw.userName[0]}
                        </div>
                        <div className="text-left">
                          <span className="font-medium text-sm">{uw.userName}</span>
                          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                            <span>{uw.projectCount} projects</span>
                            <span>•</span>
                            <span>{uw.totalTasks} tasks</span>
                            {uw.totalEstHours > 0 && <><span>•</span><span>{uw.totalEstHours}h est.</span></>}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex gap-1.5">
                          <Badge variant="secondary" className="text-[10px] gap-0.5"><Clock className="h-2.5 w-2.5" /> {uw.openTasks}</Badge>
                          <Badge variant="default" className="text-[10px] gap-0.5"><Loader2 className="h-2.5 w-2.5" /> {uw.inProgressTasks}</Badge>
                          <Badge variant="outline" className="text-[10px] gap-0.5"><CheckCircle2 className="h-2.5 w-2.5" /> {uw.doneTasks}</Badge>
                          {uw.overdueTasks > 0 && (
                            <Badge variant="destructive" className="text-[10px] gap-0.5"><AlertTriangle className="h-2.5 w-2.5" /> {uw.overdueTasks}</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 min-w-[80px]">
                          <Progress value={uw.completionRate} className="h-2 w-14" />
                          <span className="text-[10px] text-muted-foreground w-7 text-right">{uw.completionRate}%</span>
                        </div>
                      </div>
                    </div>
                  </CollapsibleTrigger>

                  <CollapsibleContent>
                    <div className="ml-7 mt-2 mb-3 space-y-3">
                      {/* Projects assigned */}
                      {uw.assignments.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-muted-foreground mb-1.5 flex items-center gap-1"><FolderKanban className="h-3 w-3" /> Assigned Projects</h4>
                          <div className="flex flex-wrap gap-1.5">
                            {uw.assignments.map((a, i) => (
                              <Badge key={i} variant="outline" className="text-[10px] capitalize gap-1">
                                <FolderKanban className="h-2.5 w-2.5" />
                                {a.project?.project_name || 'Unknown'}
                                <span className="text-muted-foreground">({(a.project?.status || 'active').replace(/_/g, ' ')})</span>
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Tasks table */}
                      {uw.tasks.length > 0 ? (
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="text-xs">Task</TableHead>
                                <TableHead className="text-xs">Project</TableHead>
                                <TableHead className="text-xs">Status</TableHead>
                                <TableHead className="text-xs">Priority</TableHead>
                                <TableHead className="text-xs">Due Date</TableHead>
                                <TableHead className="text-xs text-right">Progress</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {uw.tasks.map(task => {
                                const sc = STATUS_CONFIG[task.status] || STATUS_CONFIG.open;
                                const isOverdue = task.due_date && task.status !== 'done' && isBefore(parseISO(task.due_date), new Date());
                                return (
                                  <TableRow key={task.id}>
                                    <TableCell className="text-xs font-medium max-w-[200px] truncate">{task.title}</TableCell>
                                    <TableCell className="text-xs text-muted-foreground">{task.project?.project_name || '—'}</TableCell>
                                    <TableCell>
                                      <Badge variant={sc.variant} className="text-[10px] gap-0.5">{sc.icon} {sc.label}</Badge>
                                    </TableCell>
                                    <TableCell>
                                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${PRIORITY_COLORS[task.priority] || ''}`}>
                                        {task.priority}
                                      </span>
                                    </TableCell>
                                    <TableCell className={`text-xs ${isOverdue ? 'text-destructive font-semibold' : 'text-muted-foreground'}`}>
                                      {task.due_date ? format(parseISO(task.due_date), 'MMM d, yyyy') : '—'}
                                      {isOverdue && ' ⚠'}
                                    </TableCell>
                                    <TableCell className="text-right">
                                      <div className="flex items-center gap-1.5 justify-end">
                                        <Progress value={task.progress_percent || 0} className="h-1.5 w-12" />
                                        <span className="text-[10px] text-muted-foreground">{task.progress_percent || 0}%</span>
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground py-2">No tasks match the current filters.</div>
                      )}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default UserWorkloadView;
