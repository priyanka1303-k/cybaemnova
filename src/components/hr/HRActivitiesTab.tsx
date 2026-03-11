import React, { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useJobOpenings } from '@/hooks/useHRModule';
import {
  useHRActivities, useTeamMembers,
  HR_ACTIVITY_TYPES, HR_PRIORITY_OPTIONS, HRActivity,
} from '@/hooks/useHRActivities';
import { useAuth } from '@/contexts/AuthContext';
import HRTaskDetailDialog from './HRTaskDetailDialog';
import HRTaskKanbanBoard from './HRTaskKanbanBoard';
import HRTimeTrackingSummary from './HRTimeTrackingSummary';
import {
  Plus, Search, Clock, Play, Square, AlertTriangle,
  CheckCircle2, User, Calendar, Timer, Filter, Briefcase,
  LayoutGrid, List, BarChart3, Users,
} from 'lucide-react';
import { format, parseISO, differenceInHours, isPast } from 'date-fns';
import { cn } from '@/lib/utils';

// Extended Agile statuses
const AGILE_STATUSES = ['backlog', 'pending', 'in_progress', 'review', 'completed', 'on_hold'] as const;
type AgileStatus = typeof AGILE_STATUSES[number];

const AGILE_STATUS_LABELS: Record<string, string> = {
  backlog: 'Backlog',
  pending: 'To Do',
  in_progress: 'In Progress',
  review: 'Review',
  completed: 'Completed',
  on_hold: 'On Hold',
};

const AGILE_STATUS_COLORS: Record<string, string> = {
  backlog: 'bg-slate-100 text-slate-700 dark:bg-slate-800/40 dark:text-slate-300',
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  in_progress: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  review: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  on_hold: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300',
};

const priorityColors: Record<string, string> = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  urgent: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

const isSLABreached = (activity: HRActivity) => {
  if (activity.status === 'completed') return activity.sla_breached;
  if (!activity.created_at || !activity.sla_hours) return false;
  const deadline = new Date(new Date(activity.created_at).getTime() + activity.sla_hours * 3600000);
  return isPast(deadline);
};

const getInitials = (name?: string) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

const HRActivitiesTab: React.FC = () => {
  const { role, user } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [jobFilter, setJobFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'board' | 'list' | 'summary'>('board');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const isManager = role === 'admin' || role === 'tenant_admin' || role === 'founder' || role === 'hr_executive' || role === 'branch_manager';

  const { data: activities = [], isLoading, create, update, startTimer, stopTimer } = useHRActivities({ status: statusFilter !== 'all' ? statusFilter : undefined });
  const { data: members = [] } = useTeamMembers();
  const { data: openings = [] } = useJobOpenings();

  // Derive selectedActivity from live query data so timer state stays in sync
  const selectedActivity = useMemo(() => {
    if (!selectedActivityId) return null;
    return activities.find(a => a.id === selectedActivityId) || null;
  }, [selectedActivityId, activities]);

  const [form, setForm] = useState({
    title: '', description: '', activity_type: 'general', priority: 'medium',
    assigned_to: '', sla_hours: '48', due_date: '', job_opening_id: '', status: 'backlog',
  });

  const filtered = useMemo(() => {
    let result = activities;
    if (jobFilter !== 'all') result = result.filter(a => a.job_opening_id === jobFilter);
    if (!search) return result;
    const s = search.toLowerCase();
    return result.filter(a =>
      a.title.toLowerCase().includes(s) ||
      a.assigned_user?.full_name?.toLowerCase().includes(s) ||
      a.activity_type.toLowerCase().includes(s) ||
      a.job_opening?.title?.toLowerCase().includes(s)
    );
  }, [activities, search, jobFilter]);

  const stats = useMemo(() => ({
    total: activities.length,
    backlog: activities.filter(a => (a.status as string) === 'backlog').length,
    pending: activities.filter(a => (a.status as string) === 'pending').length,
    in_progress: activities.filter(a => (a.status as string) === 'in_progress').length,
    review: activities.filter(a => (a.status as string) === 'review').length,
    completed: activities.filter(a => (a.status as string) === 'completed').length,
    overdue: activities.filter(a => isSLABreached(a) && (a.status as string) !== 'completed').length,
  }), [activities]);

  const handleCreate = () => {
    if (!form.title.trim()) return;
    create.mutate({
      title: form.title,
      description: form.description || null,
      activity_type: form.activity_type,
      priority: form.priority,
      assigned_to: form.assigned_to || null,
      sla_hours: parseInt(form.sla_hours) || 48,
      due_date: form.due_date || null,
      job_opening_id: form.job_opening_id || null,
      status: form.status || 'backlog',
    });
    setForm({ title: '', description: '', activity_type: 'general', priority: 'medium', assigned_to: '', sla_hours: '48', due_date: '', job_opening_id: '', status: 'backlog' });
    setCreateOpen(false);
  };

  const handleStatusChange = (activityId: string, newStatus: string) => {
    update.mutate({ id: activityId, status: newStatus });
  };

  return (
    <div className="space-y-4 mt-4">
      {/* Stats Row */}
      <div className="grid grid-cols-3 md:grid-cols-7 gap-2">
        {[
          { label: 'Total', value: stats.total, icon: CheckCircle2, color: 'text-foreground', bg: 'bg-muted/50' },
          { label: 'Backlog', value: stats.backlog, icon: List, color: 'text-slate-600', bg: 'bg-slate-50 dark:bg-slate-900/30' },
          { label: 'To Do', value: stats.pending, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/20' },
          { label: 'In Progress', value: stats.in_progress, icon: Play, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20' },
          { label: 'Review', value: stats.review || 0, icon: Users, color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-900/20' },
          { label: 'Done', value: stats.completed, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20' },
          { label: 'SLA Overdue', value: stats.overdue, icon: AlertTriangle, color: 'text-destructive', bg: 'bg-destructive/5' },
        ].map(s => (
          <div key={s.label} className={cn('rounded-lg border border-border/50 p-2.5 flex items-center gap-2', s.bg)}>
            <div className={cn('p-1.5 rounded-md', s.color)}><s.icon className="w-3.5 h-3.5" /></div>
            <div>
              <p className="text-lg font-bold leading-none text-foreground">{s.value}</p>
              <p className="text-[9px] text-muted-foreground mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center justify-between">
        <div className="flex gap-2 flex-1 w-full sm:w-auto">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search tasks..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-9 text-xs" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32 h-9 text-xs"><Filter className="w-3 h-3 mr-1" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {AGILE_STATUSES.map(s => <SelectItem key={s} value={s}>{AGILE_STATUS_LABELS[s]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={jobFilter} onValueChange={setJobFilter}>
            <SelectTrigger className="w-40 h-9 text-xs"><Briefcase className="w-3 h-3 mr-1" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Openings</SelectItem>
              {openings.map(o => <SelectItem key={o.id} value={o.id}>{o.title}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          {/* View toggle */}
          <div className="flex border border-border rounded-md overflow-hidden">
            <Button size="sm" variant={viewMode === 'board' ? 'default' : 'ghost'} className="h-9 px-3 rounded-none text-xs"
              onClick={() => setViewMode('board')}><LayoutGrid className="w-3.5 h-3.5 mr-1" />Board</Button>
            <Button size="sm" variant={viewMode === 'list' ? 'default' : 'ghost'} className="h-9 px-3 rounded-none text-xs"
              onClick={() => setViewMode('list')}><List className="w-3.5 h-3.5 mr-1" />List</Button>
            <Button size="sm" variant={viewMode === 'summary' ? 'default' : 'ghost'} className="h-9 px-3 rounded-none text-xs"
              onClick={() => setViewMode('summary')}><BarChart3 className="w-3.5 h-3.5 mr-1" />Reports</Button>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-9 text-xs"><Plus className="w-3.5 h-3.5 mr-1" />New Task</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle className="text-base">Create HR Task</DialogTitle></DialogHeader>
              <div className="grid gap-3 mt-2">
                <div><Label className="text-xs">Title *</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} className="h-9 text-xs mt-1" placeholder="e.g. Screen candidates for Senior Developer" /></div>
                <div><Label className="text-xs">Description</Label><Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} className="text-xs mt-1" rows={3} /></div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="text-xs">Type</Label>
                    <Select value={form.activity_type} onValueChange={v => setForm(p => ({ ...p, activity_type: v }))}>
                      <SelectTrigger className="h-9 text-xs mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>{HR_ACTIVITY_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Priority</Label>
                    <Select value={form.priority} onValueChange={v => setForm(p => ({ ...p, priority: v }))}>
                      <SelectTrigger className="h-9 text-xs mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>{HR_PRIORITY_OPTIONS.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Status</Label>
                    <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v }))}>
                      <SelectTrigger className="h-9 text-xs mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>{AGILE_STATUSES.filter(s => s !== 'completed').map(s => <SelectItem key={s} value={s}>{AGILE_STATUS_LABELS[s]}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Assign To</Label>
                    <Select value={form.assigned_to} onValueChange={v => setForm(p => ({ ...p, assigned_to: v }))}>
                      <SelectTrigger className="h-9 text-xs mt-1"><SelectValue placeholder="Select user" /></SelectTrigger>
                      <SelectContent>{members.map(m => <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">SLA (hours)</Label>
                    <Input type="number" value={form.sla_hours} onChange={e => setForm(p => ({ ...p, sla_hours: e.target.value }))} className="h-9 text-xs mt-1" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Job Opening</Label>
                    <Select value={form.job_opening_id} onValueChange={v => setForm(p => ({ ...p, job_opening_id: v }))}>
                      <SelectTrigger className="h-9 text-xs mt-1"><SelectValue placeholder="Link opening" /></SelectTrigger>
                      <SelectContent>{openings.map(o => <SelectItem key={o.id} value={o.id}>{o.title}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Due Date</Label>
                    <Input type="datetime-local" value={form.due_date} onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))} className="h-9 text-xs mt-1" />
                  </div>
                </div>
                <Button onClick={handleCreate} disabled={!form.title.trim() || create.isPending} className="h-9 text-xs">
                  {create.isPending ? 'Creating...' : 'Create Task'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <Card className="border border-border/50"><CardContent className="p-12 text-center text-muted-foreground text-sm">Loading tasks...</CardContent></Card>
      ) : viewMode === 'summary' ? (
        <HRTimeTrackingSummary activities={filtered} members={members} />
      ) : viewMode === 'board' ? (
        <HRTaskKanbanBoard
          tasks={filtered}
          onStatusChange={handleStatusChange}
          onTaskClick={(task) => setSelectedActivityId(task.id)}
          statusLabels={AGILE_STATUS_LABELS}
          statusColors={AGILE_STATUS_COLORS}
          priorityColors={priorityColors}
        />
      ) : (
        /* List View */
        filtered.length === 0 ? (
          <Card className="border border-border/50"><CardContent className="p-12 text-center text-muted-foreground text-sm">No tasks found. Create one to get started.</CardContent></Card>
        ) : (
          <div className="space-y-1.5">
            {filtered.map(activity => (
              <Card key={activity.id}
                className={cn('border cursor-pointer transition-all hover:shadow-sm',
                  isSLABreached(activity) && activity.status !== 'completed' ? 'border-destructive/40 bg-destructive/[0.02]' : 'border-border/50 hover:border-primary/30'
                )}
                onClick={() => setSelectedActivityId(activity.id)}>
                <CardContent className="p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-semibold text-foreground truncate">{activity.title}</h3>
                        <Badge className={cn('text-[10px] px-1.5 py-0', AGILE_STATUS_COLORS[activity.status] || AGILE_STATUS_COLORS.pending)}>
                          {AGILE_STATUS_LABELS[activity.status] || activity.status}
                        </Badge>
                        <Badge className={cn('text-[10px] px-1.5 py-0', priorityColors[activity.priority])}>
                          {activity.priority}
                        </Badge>
                        {isSLABreached(activity) && activity.status !== 'completed' && (
                          <Badge className="text-[10px] px-1.5 py-0 bg-destructive/10 text-destructive"><AlertTriangle className="w-2.5 h-2.5 mr-0.5" />SLA</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1.5 text-[10px] text-muted-foreground flex-wrap">
                        {activity.assigned_user?.full_name && (
                          <span className="flex items-center gap-1"><User className="w-3 h-3" />{activity.assigned_user.full_name}</span>
                        )}
                        {activity.job_opening?.title && (
                          <span className="flex items-center gap-1 text-primary font-medium"><Briefcase className="w-3 h-3" />{activity.job_opening.title}</span>
                        )}
                        {activity.due_date && (
                          <span className={cn('flex items-center gap-1', isPast(parseISO(activity.due_date)) && activity.status !== 'completed' ? 'text-destructive' : '')}>
                            <Calendar className="w-3 h-3" />Due: {format(parseISO(activity.due_date), 'dd MMM')}
                          </span>
                        )}
                        <span className="flex items-center gap-1"><Timer className="w-3 h-3" />{Math.floor((activity.time_spent_minutes || 0) / 60)}h {(activity.time_spent_minutes || 0) % 60}m</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                      {activity.status !== 'completed' && (
                        activity.is_timer_running ? (
                          <Button size="sm" variant="outline" onClick={() => stopTimer.mutate(activity)} className="h-7 text-xs text-destructive border-destructive/30">
                            <Square className="w-3 h-3 mr-1" />Stop
                          </Button>
                        ) : (
                          <Button size="sm" variant="ghost" onClick={() => startTimer.mutate(activity.id)} className="h-7 text-xs">
                            <Play className="w-3 h-3 mr-1" />Start
                          </Button>
                        )
                      )}
                      <Select value={activity.status} onValueChange={v => handleStatusChange(activity.id, v)}>
                        <SelectTrigger className="w-28 h-7 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>{AGILE_STATUSES.map(s => <SelectItem key={s} value={s}>{AGILE_STATUS_LABELS[s]}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      )}

      {/* Detail Dialog */}
      <HRTaskDetailDialog
        activity={selectedActivity}
        open={!!selectedActivity}
        onOpenChange={(open) => { if (!open) setSelectedActivityId(null); }}
        onUpdate={(id, vals) => update.mutate({ id, ...vals })}
        onStartTimer={() => selectedActivity && startTimer.mutate(selectedActivity.id)}
        onStopTimer={() => selectedActivity && stopTimer.mutate(selectedActivity)}
        agileStatuses={AGILE_STATUSES as unknown as string[]}
        agileStatusLabels={AGILE_STATUS_LABELS}
        agileStatusColors={AGILE_STATUS_COLORS}
      />
    </div>
  );
};

export default HRActivitiesTab;
