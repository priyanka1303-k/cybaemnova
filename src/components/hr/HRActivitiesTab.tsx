import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useJobOpenings } from '@/hooks/useHRModule';
import {
  useHRActivities, useTeamMembers,
  HR_ACTIVITY_STATUSES, HR_ACTIVITY_STATUS_LABELS, HR_ACTIVITY_STATUS_COLORS,
  HR_ACTIVITY_TYPES, HR_PRIORITY_OPTIONS, HRActivity, HRActivityStatus,
} from '@/hooks/useHRActivities';
import { useAuth } from '@/contexts/AuthContext';
import HRTaskDetailDialog from './HRTaskDetailDialog';
import {
  Plus, Search, Clock, Play, Square, AlertTriangle,
  CheckCircle2, User, Calendar, Timer, Filter, Briefcase,
} from 'lucide-react';
import { format, parseISO, differenceInHours, isPast } from 'date-fns';
import { cn } from '@/lib/utils';

const priorityColors: Record<string, string> = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  urgent: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

const formatMinutes = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const isSLABreached = (activity: HRActivity) => {
  if (activity.status === 'completed') return activity.sla_breached;
  if (!activity.created_at || !activity.sla_hours) return false;
  const deadline = new Date(new Date(activity.created_at).getTime() + activity.sla_hours * 3600000);
  return isPast(deadline);
};

const getSLARemaining = (activity: HRActivity) => {
  if (activity.status === 'completed') return null;
  if (!activity.created_at || !activity.sla_hours) return null;
  const deadline = new Date(new Date(activity.created_at).getTime() + activity.sla_hours * 3600000);
  const hoursLeft = differenceInHours(deadline, new Date());
  if (hoursLeft < 0) return `Overdue by ${Math.abs(hoursLeft)}h`;
  return `${hoursLeft}h remaining`;
};

const HRActivitiesTab: React.FC = () => {
  const { role, user } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [jobFilter, setJobFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<HRActivity | null>(null);
  const isManager = role === 'admin' || role === 'tenant_admin' || role === 'founder';

  const { data: activities = [], isLoading, create, update, startTimer, stopTimer } = useHRActivities({ status: statusFilter });
  const { data: members = [] } = useTeamMembers();
  const { data: openings = [] } = useJobOpenings();

  const [form, setForm] = useState({
    title: '', description: '', activity_type: 'general', priority: 'medium',
    assigned_to: '', sla_hours: '48', due_date: '', job_opening_id: '',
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
    pending: activities.filter(a => a.status === 'pending').length,
    in_progress: activities.filter(a => a.status === 'in_progress').length,
    completed: activities.filter(a => a.status === 'completed').length,
    overdue: activities.filter(a => isSLABreached(a) && a.status !== 'completed').length,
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
    });
    setForm({ title: '', description: '', activity_type: 'general', priority: 'medium', assigned_to: '', sla_hours: '48', due_date: '', job_opening_id: '' });
    setCreateOpen(false);
  };

  return (
    <div className="space-y-4 mt-4">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total', value: stats.total, icon: CheckCircle2, color: 'text-foreground' },
          { label: 'Pending', value: stats.pending, icon: Clock, color: 'text-amber-600' },
          { label: 'In Progress', value: stats.in_progress, icon: Play, color: 'text-blue-600' },
          { label: 'Completed', value: stats.completed, icon: CheckCircle2, color: 'text-green-600' },
          { label: 'SLA Overdue', value: stats.overdue, icon: AlertTriangle, color: 'text-red-600' },
        ].map(s => (
          <Card key={s.label} className="border border-border/50">
            <CardContent className="p-3 flex items-center gap-3">
              <div className={cn('p-2 rounded-lg bg-muted', s.color)}><s.icon className="w-4 h-4" /></div>
              <div>
                <p className="text-xl font-bold text-foreground">{s.value}</p>
                <p className="text-[10px] text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center justify-between">
        <div className="flex gap-2 flex-1 w-full sm:w-auto">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search activities..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-9 text-xs" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36 h-9 text-xs"><Filter className="w-3 h-3 mr-1" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {HR_ACTIVITY_STATUSES.map(s => <SelectItem key={s} value={s}>{HR_ACTIVITY_STATUS_LABELS[s]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={jobFilter} onValueChange={setJobFilter}>
            <SelectTrigger className="w-44 h-9 text-xs"><Briefcase className="w-3 h-3 mr-1" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Job Openings</SelectItem>
              {openings.map(o => <SelectItem key={o.id} value={o.id}>{o.title}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="h-9 text-xs"><Plus className="w-3.5 h-3.5 mr-1" />New Activity</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle className="text-base">Create HR Activity</DialogTitle></DialogHeader>
            <div className="grid gap-3 mt-2">
              <div><Label className="text-xs">Title *</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} className="h-9 text-xs mt-1" /></div>
              <div><Label className="text-xs">Description</Label><Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} className="text-xs mt-1" rows={2} /></div>
              <div className="grid grid-cols-2 gap-3">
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
              <div>
                <Label className="text-xs">Link to Job Opening</Label>
                <Select value={form.job_opening_id} onValueChange={v => setForm(p => ({ ...p, job_opening_id: v }))}>
                  <SelectTrigger className="h-9 text-xs mt-1"><SelectValue placeholder="Select opening" /></SelectTrigger>
                  <SelectContent>{openings.map(o => <SelectItem key={o.id} value={o.id}>{o.title}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Due Date</Label>
                <Input type="datetime-local" value={form.due_date} onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))} className="h-9 text-xs mt-1" />
              </div>
              <Button onClick={handleCreate} disabled={!form.title.trim() || create.isPending} className="h-9 text-xs">
                {create.isPending ? 'Creating...' : 'Create Activity'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Activity List */}
      {isLoading ? (
        <Card className="border border-border/50"><CardContent className="p-8 text-center text-muted-foreground text-sm">Loading activities...</CardContent></Card>
      ) : filtered.length === 0 ? (
        <Card className="border border-border/50"><CardContent className="p-8 text-center text-muted-foreground text-sm">No activities found. Create one to get started.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map(activity => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              isManager={isManager}
              members={members}
              onUpdate={(id, vals) => update.mutate({ id, ...vals })}
              onStartTimer={() => startTimer.mutate(activity.id)}
              onStopTimer={() => stopTimer.mutate(activity)}
              onClick={() => setSelectedActivity(activity)}
            />
          ))}
        </div>
      )}

      {/* Detail Dialog */}
      <HRTaskDetailDialog
        activity={selectedActivity}
        open={!!selectedActivity}
        onOpenChange={(open) => { if (!open) setSelectedActivity(null); }}
        onUpdate={(id, vals) => update.mutate({ id, ...vals })}
        onStartTimer={() => selectedActivity && startTimer.mutate(selectedActivity.id)}
        onStopTimer={() => selectedActivity && stopTimer.mutate(selectedActivity)}
      />
    </div>
  );
};

interface ActivityCardProps {
  activity: HRActivity;
  isManager: boolean;
  members: { id: string; full_name: string }[];
  onUpdate: (id: string, vals: Record<string, any>) => void;
  onStartTimer: () => void;
  onStopTimer: () => void;
  onClick: () => void;
}

const ActivityCard: React.FC<ActivityCardProps> = ({ activity, isManager, members, onUpdate, onStartTimer, onStopTimer, onClick }) => {
  const breached = isSLABreached(activity);
  const slaText = getSLARemaining(activity);

  return (
    <Card className={cn('border transition-colors cursor-pointer', breached && activity.status !== 'completed' ? 'border-destructive/50 bg-destructive/5' : 'border-border/50')}
      onClick={onClick}>
      <CardContent className="p-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          {/* Main info */}
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-foreground truncate">{activity.title}</h3>
              <Badge className={cn('text-[10px] px-1.5 py-0', HR_ACTIVITY_STATUS_COLORS[activity.status as HRActivityStatus])}>
                {HR_ACTIVITY_STATUS_LABELS[activity.status as HRActivityStatus] || activity.status}
              </Badge>
              <Badge className={cn('text-[10px] px-1.5 py-0', priorityColors[activity.priority] || priorityColors.medium)}>
                {activity.priority}
              </Badge>
              {breached && activity.status !== 'completed' && (
                <Badge className="text-[10px] px-1.5 py-0 bg-destructive/10 text-destructive">
                  <AlertTriangle className="w-2.5 h-2.5 mr-0.5" />SLA Breached
                </Badge>
              )}
            </div>
            {activity.description && <p className="text-xs text-muted-foreground line-clamp-1">{activity.description}</p>}
            <div className="flex items-center gap-3 text-[10px] text-muted-foreground flex-wrap">
              {activity.assigned_user?.full_name && (
                <span className="flex items-center gap-1"><User className="w-3 h-3" />{activity.assigned_user.full_name}</span>
              )}
              {activity.creator?.full_name && (
                <span className="flex items-center gap-1">By: {activity.creator.full_name}</span>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {format(parseISO(activity.created_at), 'dd MMM yyyy')}
              </span>
              {activity.due_date && (
                <span className={cn('flex items-center gap-1', activity.due_date && isPast(parseISO(activity.due_date)) && activity.status !== 'completed' ? 'text-destructive' : '')}>
                  Due: {format(parseISO(activity.due_date), 'dd MMM HH:mm')}
                </span>
              )}
              {activity.activity_type !== 'general' && (
                <span className="capitalize">{activity.activity_type.replace(/_/g, ' ')}</span>
              )}
              {activity.job_opening?.title && (
                <span className="flex items-center gap-1 text-primary font-medium">
                  <Briefcase className="w-3 h-3" />{activity.job_opening.title}
                </span>
              )}
            </div>
          </div>

          {/* Time & SLA */}
          <div className="flex items-center gap-3 flex-shrink-0" onClick={e => e.stopPropagation()}>
            <TooltipProvider>
              <div className="text-center">
                <div className="flex items-center gap-1 text-xs font-medium text-foreground">
                  <Timer className="w-3 h-3" />
                  {formatMinutes(activity.time_spent_minutes || 0)}
                </div>
                {slaText && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <p className={cn('text-[10px] mt-0.5', breached ? 'text-destructive font-medium' : 'text-muted-foreground')}>{slaText}</p>
                    </TooltipTrigger>
                    <TooltipContent><p className="text-xs">SLA: {activity.sla_hours}h from creation</p></TooltipContent>
                  </Tooltip>
                )}
              </div>
            </TooltipProvider>

            {/* Timer controls */}
            {activity.status !== 'completed' && (
              activity.is_timer_running ? (
                <Button size="sm" variant="outline" onClick={onStopTimer} className="h-8 text-xs text-destructive border-destructive/30">
                  <Square className="w-3 h-3 mr-1" />Stop
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={onStartTimer} className="h-8 text-xs">
                  <Play className="w-3 h-3 mr-1" />Start
                </Button>
              )
            )}

            {/* Status change */}
            <Select value={activity.status} onValueChange={v => onUpdate(activity.id, { status: v })}>
              <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {HR_ACTIVITY_STATUSES.map(s => <SelectItem key={s} value={s}>{HR_ACTIVITY_STATUS_LABELS[s]}</SelectItem>)}
              </SelectContent>
            </Select>

            {/* Reassign (manager only) */}
            {isManager && (
              <Select value={activity.assigned_to || ''} onValueChange={v => onUpdate(activity.id, { assigned_to: v })}>
                <SelectTrigger className="w-32 h-8 text-xs"><SelectValue placeholder="Assign" /></SelectTrigger>
                <SelectContent>{members.map(m => <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>)}</SelectContent>
              </Select>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default HRActivitiesTab;
