import React, { useState, useRef } from 'react';
import EntityTimeTracker from '@/components/shared/EntityTimeTracker';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useHRTaskDetail } from '@/hooks/useHRTaskDetail';
import { useTeamMembers, HRActivity, HR_ACTIVITY_STATUS_LABELS, HR_ACTIVITY_STATUS_COLORS, HR_ACTIVITY_STATUSES, HRActivityStatus } from '@/hooks/useHRActivities';
import { useAuth } from '@/contexts/AuthContext';
import {
  User, Calendar, Clock, Briefcase, AlertTriangle, MessageSquare,
  Paperclip, History, Plus, Trash2, Play, Square, CheckCircle2,
  ChevronDown, ChevronRight, Send, Upload, FileText, Download, X, Timer,
} from 'lucide-react';
import { format, parseISO, isPast, differenceInHours } from 'date-fns';
import { cn } from '@/lib/utils';

interface HRTaskDetailDialogProps {
  activity: HRActivity | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (id: string, vals: Record<string, any>) => void;
  onStartTimer: () => void;
  onStopTimer: () => void;
  agileStatuses?: string[];
  agileStatusLabels?: Record<string, string>;
  agileStatusColors?: Record<string, string>;
}

const priorityColors: Record<string, string> = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  urgent: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

const HRTaskDetailDialog: React.FC<HRTaskDetailDialogProps> = ({
  activity, open, onOpenChange, onUpdate, onStartTimer, onStopTimer,
  agileStatuses, agileStatusLabels, agileStatusColors,
}) => {
  const statuses = agileStatuses || HR_ACTIVITY_STATUSES as unknown as string[];
  const labels = agileStatusLabels || HR_ACTIVITY_STATUS_LABELS;
  const colors = agileStatusColors || HR_ACTIVITY_STATUS_COLORS;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0 overflow-hidden">
        {activity ? (
          <>
            <DialogHeader className="p-4 pb-0">
              <DialogTitle className="text-lg font-bold">{activity.title}</DialogTitle>
            </DialogHeader>
            <HRTaskDetailContent
              activity={activity}
              onUpdate={onUpdate}
              onStartTimer={onStartTimer}
              onStopTimer={onStopTimer}
              statuses={statuses}
              statusLabels={labels}
              statusColors={colors}
            />
          </>
        ) : (
          <div className="p-8 text-center text-muted-foreground text-sm">No task selected</div>
        )}
      </DialogContent>
    </Dialog>
  );
};

const HRTaskDetailContent: React.FC<{
  activity: HRActivity;
  onUpdate: (id: string, vals: Record<string, any>) => void;
  onStartTimer: () => void;
  onStopTimer: () => void;
  statuses: string[];
  statusLabels: Record<string, string>;
  statusColors: Record<string, string>;
}> = ({ activity, onUpdate, onStartTimer, onStopTimer, statuses, statusLabels, statusColors }) => {
  const { user } = useAuth();
  const { data: members = [] } = useTeamMembers();
  const detail = useHRTaskDetail(activity.id);

  const breached = (() => {
    if (activity.status === 'completed') return activity.sla_breached;
    if (!activity.created_at || !activity.sla_hours) return false;
    const deadline = new Date(new Date(activity.created_at).getTime() + activity.sla_hours * 3600000);
    return isPast(deadline);
  })();

  const slaDeadline = activity.sla_hours
    ? new Date(new Date(activity.created_at).getTime() + activity.sla_hours * 3600000)
    : null;

  const slaHoursLeft = slaDeadline ? differenceInHours(slaDeadline, new Date()) : null;

  return (
    <div className="flex flex-col h-[80vh]">
      {/* Header bar with key info */}
      <div className="px-5 py-3 border-b border-border space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge className={cn('text-xs', statusColors[activity.status as string] || '')}>
            {statusLabels[activity.status as string] || activity.status}
          </Badge>
          <Badge className={cn('text-xs', priorityColors[activity.priority])}>
            {activity.priority}
          </Badge>
          {breached && activity.status !== 'completed' && (
            <Badge className="text-xs bg-destructive/10 text-destructive">
              <AlertTriangle className="w-3 h-3 mr-1" />SLA Breached
            </Badge>
          )}
          <div className="ml-auto flex items-center gap-2">
            {activity.status !== 'completed' && (
              activity.is_timer_running ? (
                <Button size="sm" variant="outline" onClick={onStopTimer} className="h-7 text-xs text-destructive">
                  <Square className="w-3 h-3 mr-1" />Stop Timer
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={onStartTimer} className="h-7 text-xs">
                  <Play className="w-3 h-3 mr-1" />Start Timer
                </Button>
              )
            )}
            <Select value={activity.status} onValueChange={v => onUpdate(activity.id, { status: v })}>
              <SelectTrigger className="w-32 h-7 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {statuses.map(s => <SelectItem key={s} value={s}>{statusLabels[s] || s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Quick info grid - always visible */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <p className="text-[10px] text-muted-foreground uppercase font-semibold mb-0.5">Created By</p>
            <p className="font-medium flex items-center gap-1"><User className="w-3 h-3 text-muted-foreground" />{activity.creator?.full_name || 'Unknown'}</p>
          </div>
          {activity.assigned_user && (
            <div>
              <p className="text-[10px] text-muted-foreground uppercase font-semibold mb-0.5">Assignee</p>
              <p className="font-medium flex items-center gap-1"><User className="w-3 h-3 text-muted-foreground" />{activity.assigned_user.full_name}</p>
            </div>
          )}
          {activity.job_opening?.title && (
            <div>
              <p className="text-[10px] text-muted-foreground uppercase font-semibold mb-0.5">Job Opening</p>
              <p className="font-medium flex items-center gap-1 text-primary"><Briefcase className="w-3 h-3" />{activity.job_opening.title}</p>
            </div>
          )}
          {activity.due_date && (
            <div>
              <p className="text-[10px] text-muted-foreground uppercase font-semibold mb-0.5">Due Date</p>
              <p className={cn('font-medium flex items-center gap-1', isPast(parseISO(activity.due_date)) && activity.status !== 'completed' ? 'text-destructive' : '')}>
                <Calendar className="w-3 h-3" />{format(parseISO(activity.due_date), 'dd MMM yyyy')}
              </p>
            </div>
          )}
          <div>
            <p className="text-[10px] text-muted-foreground uppercase font-semibold mb-0.5">Time Spent</p>
            <p className="font-medium flex items-center gap-1">
              <Timer className="w-3 h-3 text-muted-foreground" />
              {Math.floor((activity.time_spent_minutes || 0) / 60)}h {(activity.time_spent_minutes || 0) % 60}m
            </p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase font-semibold mb-0.5">SLA</p>
            <p className={cn('font-medium', breached ? 'text-destructive' : '')}>
              {activity.sla_hours}h {breached ? '(Breached)' : slaHoursLeft !== null ? `(${slaHoursLeft}h left)` : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-hidden">
        <Tabs defaultValue="details" className="h-full flex flex-col">
          <TabsList className="mx-5 mt-2 justify-start">
            <TabsTrigger value="details" className="text-xs">Details</TabsTrigger>
            <TabsTrigger value="subtasks" className="text-xs">Subtasks ({detail.subtasks.length})</TabsTrigger>
            <TabsTrigger value="time" className="text-xs">Time</TabsTrigger>
            <TabsTrigger value="comments" className="text-xs">Comments ({detail.comments.length})</TabsTrigger>
            <TabsTrigger value="attachments" className="text-xs">Files ({detail.attachments.length})</TabsTrigger>
            <TabsTrigger value="activity" className="text-xs">Activity</TabsTrigger>
          </TabsList>

          <ScrollArea className="flex-1 px-5 pb-4">
            <TabsContent value="details" className="mt-2">
              <DetailsTab activity={activity} assignments={detail.assignments} members={members}
                onAddAssignment={(uid) => detail.addAssignment.mutate(uid)}
                onRemoveAssignment={(id) => detail.removeAssignment.mutate(id)}
                slaDeadline={slaDeadline} slaHoursLeft={slaHoursLeft} breached={!!breached}
              />
            </TabsContent>
            <TabsContent value="subtasks" className="mt-2">
              <SubtasksTab
                subtasks={detail.subtasks}
                progress={detail.subtaskProgress}
                members={members}
                onCreate={(sub) => detail.createSubtask.mutate(sub)}
                onUpdate={(data) => detail.updateSubtask.mutate(data)}
                onDelete={(id) => detail.deleteSubtask.mutate(id)}
                isCreating={detail.createSubtask.isPending}
              />
            </TabsContent>
            <TabsContent value="time" className="mt-2">
              <TimeTab
                timeLogs={detail.timeLogs}
                totalMinutes={detail.totalLoggedMinutes}
                activityTimeSpent={activity.time_spent_minutes}
                slaHours={activity.sla_hours}
                activityId={activity.id}
                activityName={activity.title}
                onAddManual={(data) => detail.addManualTimeLog.mutate(data)}
              />
            </TabsContent>
            <TabsContent value="comments" className="mt-2">
              <CommentsTab
                comments={detail.comments}
                onAdd={(content) => detail.addComment.mutate(content)}
                onDelete={(id) => detail.deleteComment.mutate(id)}
                currentUserId={user?.id}
              />
            </TabsContent>
            <TabsContent value="attachments" className="mt-2">
              <AttachmentsTab
                attachments={detail.attachments}
                onUpload={(file) => detail.uploadAttachment.mutate(file)}
                onDelete={(id) => detail.deleteAttachment.mutate(id)}
                isUploading={detail.uploadAttachment.isPending}
              />
            </TabsContent>
            <TabsContent value="activity" className="mt-2">
              <ActivityTab timeline={detail.timeline} />
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </div>
    </div>
  );
};

/* ─── Details Tab ─── */
const DetailsTab: React.FC<{
  activity: HRActivity;
  assignments: any[];
  members: { id: string; full_name: string }[];
  onAddAssignment: (uid: string) => void;
  onRemoveAssignment: (id: string) => void;
  slaDeadline: Date | null;
  slaHoursLeft: number | null;
  breached: boolean;
}> = ({ activity, assignments, members, onAddAssignment, onRemoveAssignment, slaDeadline, slaHoursLeft, breached }) => {
  const [assignUserId, setAssignUserId] = useState('');
  const assignedIds = new Set(assignments.map(a => a.user_id));

  return (
    <div className="space-y-4">
      {/* Description */}
      {activity.description && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-1">Description</h4>
          <p className="text-sm text-foreground whitespace-pre-wrap">{activity.description}</p>
        </div>
      )}

      {/* SLA card */}
      <div className={cn('rounded-lg border p-3', breached ? 'border-destructive/50 bg-destructive/5' : 'border-border')}>
        <h4 className="text-xs font-semibold uppercase mb-2 flex items-center gap-1">
          <AlertTriangle className="w-3 h-3" /> SLA Monitoring
        </h4>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="text-lg font-bold">{activity.sla_hours}h</p>
            <p className="text-[10px] text-muted-foreground">SLA Target</p>
          </div>
          <div>
            <p className={cn('text-lg font-bold', breached ? 'text-destructive' : 'text-foreground')}>
              {slaHoursLeft !== null ? (slaHoursLeft < 0 ? `${Math.abs(slaHoursLeft)}h over` : `${slaHoursLeft}h`) : 'N/A'}
            </p>
            <p className="text-[10px] text-muted-foreground">{slaHoursLeft !== null && slaHoursLeft < 0 ? 'Overdue' : 'Remaining'}</p>
          </div>
          <div>
            <p className="text-lg font-bold">{Math.floor((activity.time_spent_minutes || 0) / 60)}h</p>
            <p className="text-[10px] text-muted-foreground">Time Spent</p>
          </div>
        </div>
        {slaDeadline && (
          <p className="text-[10px] text-muted-foreground mt-2 text-center">
            Deadline: {format(slaDeadline, 'dd MMM yyyy HH:mm')}
          </p>
        )}
      </div>

      {/* Multi-user assignments */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Assigned Users</h4>
        <div className="space-y-1">
          {assignments.map(a => (
            <div key={a.id} className="flex items-center justify-between py-1 px-2 rounded bg-muted/30">
              <span className="text-xs flex items-center gap-1"><User className="w-3 h-3" />{a.user?.full_name}</span>
              <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => onRemoveAssignment(a.id)}>
                <X className="w-3 h-3" />
              </Button>
            </div>
          ))}
        </div>
        <div className="flex gap-2 mt-2">
          <Select value={assignUserId} onValueChange={setAssignUserId}>
            <SelectTrigger className="flex-1 h-8 text-xs"><SelectValue placeholder="Add user..." /></SelectTrigger>
            <SelectContent>
              {members.filter(m => !assignedIds.has(m.id)).map(m => (
                <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" className="h-8 text-xs" disabled={!assignUserId}
            onClick={() => { onAddAssignment(assignUserId); setAssignUserId(''); }}>
            <Plus className="w-3 h-3 mr-1" />Add
          </Button>
        </div>
      </div>
    </div>
  );
};

/* ─── Subtasks Tab ─── */
const SubtasksTab: React.FC<{
  subtasks: any[];
  progress: number;
  members: { id: string; full_name: string }[];
  onCreate: (sub: any) => void;
  onUpdate: (data: any) => void;
  onDelete: (id: string) => void;
  isCreating: boolean;
}> = ({ subtasks, progress, members, onCreate, onUpdate, onDelete, isCreating }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [assignee, setAssignee] = useState('');
  const [priority, setPriority] = useState('medium');

  const handleAdd = () => {
    if (!title.trim()) return;
    onCreate({ title, assigned_to: assignee || undefined, priority });
    setTitle(''); setAssignee(''); setPriority('medium'); setShowAdd(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h4 className="text-xs font-semibold uppercase text-muted-foreground">Subtasks</h4>
          <Badge variant="outline" className="text-[10px]">{subtasks.length}</Badge>
        </div>
        <Button size="sm" variant="outline" onClick={() => setShowAdd(true)} className="h-7 text-xs">
          <Plus className="w-3 h-3 mr-1" />Add
        </Button>
      </div>

      {subtasks.length > 0 && (
        <div className="flex items-center gap-2">
          <Progress value={progress} className="flex-1" />
          <span className="text-xs text-muted-foreground">{progress}%</span>
        </div>
      )}

      {showAdd && (
        <div className="border rounded-lg p-3 space-y-2 bg-muted/30">
          <Input placeholder="Subtask title" value={title} onChange={e => setTitle(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()} autoFocus className="h-8 text-xs" />
          <div className="flex gap-2">
            <Select value={assignee} onValueChange={setAssignee}>
              <SelectTrigger className="flex-1 h-8 text-xs"><SelectValue placeholder="Assign to" /></SelectTrigger>
              <SelectContent>{members.map(m => <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger className="w-24 h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" className="h-8 text-xs" onClick={handleAdd} disabled={!title.trim() || isCreating}>Add</Button>
            <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setShowAdd(false)}>Cancel</Button>
          </div>
        </div>
      )}

      <div className="space-y-1">
        {subtasks.map(sub => (
          <div key={sub.id} className="flex items-center gap-2 p-2 rounded-md hover:bg-muted/50 group">
            <button
              className={cn('h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0',
                sub.status === 'completed' ? 'bg-green-500 border-green-500' : 'border-muted-foreground')}
              onClick={() => onUpdate({ id: sub.id, status: sub.status === 'completed' ? 'pending' : 'completed' })}
            >
              {sub.status === 'completed' && <CheckCircle2 className="h-3 w-3 text-white" />}
            </button>
            <span className={cn('flex-1 text-xs', sub.status === 'completed' && 'line-through text-muted-foreground')}>
              {sub.title}
            </span>
            {sub.assignee && <span className="text-[10px] text-muted-foreground">{sub.assignee.full_name}</span>}
            <Badge className={cn('text-[10px] px-1.5 py-0', priorityColors[sub.priority])}>
              {sub.priority}
            </Badge>
            <Select value={sub.status} onValueChange={v => onUpdate({ id: sub.id, status: v })}>
              <SelectTrigger className="w-24 h-6 text-[10px] opacity-0 group-hover:opacity-100">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive"
              onClick={() => onDelete(sub.id)}>
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        ))}
      </div>

      {subtasks.length === 0 && !showAdd && (
        <p className="text-xs text-muted-foreground text-center py-4">No subtasks yet</p>
      )}
    </div>
  );
};

/* ─── Time Tab ─── */
const TimeTab: React.FC<{
  timeLogs: any[];
  totalMinutes: number;
  activityTimeSpent: number;
  slaHours: number;
  activityId?: string;
  activityName?: string;
  onAddManual: (data: { duration_minutes: number; notes?: string }) => void;
}> = ({ timeLogs, totalMinutes, activityTimeSpent, slaHours, activityId, activityName, onAddManual }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [hours, setHours] = useState('');
  const [mins, setMins] = useState('');
  const [notes, setNotes] = useState('');

  const handleAdd = () => {
    const total = (parseInt(hours) || 0) * 60 + (parseInt(mins) || 0);
    if (total <= 0) return;
    onAddManual({ duration_minutes: total, notes: notes || undefined });
    setHours(''); setMins(''); setNotes(''); setShowAdd(false);
  };

  const totalH = Math.floor(activityTimeSpent / 60);
  const totalM = activityTimeSpent % 60;

  return (
    <div className="space-y-4">
      {/* Centralized time tracker for cross-module integration */}
      {activityId && activityName && (
        <EntityTimeTracker
          entityType="hr_task"
          entityId={activityId}
          entityName={activityName}
        />
      )}

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-border p-3 text-center">
          <p className="text-lg font-bold">{totalH}h {totalM}m</p>
          <p className="text-[10px] text-muted-foreground">Total Logged</p>
        </div>
        <div className="rounded-lg border border-border p-3 text-center">
          <p className="text-lg font-bold">{slaHours}h</p>
          <p className="text-[10px] text-muted-foreground">SLA Target</p>
        </div>
        <div className="rounded-lg border border-border p-3 text-center">
          <p className={cn('text-lg font-bold', activityTimeSpent > slaHours * 60 ? 'text-destructive' : 'text-green-600')}>
            {slaHours > 0 ? Math.round((activityTimeSpent / (slaHours * 60)) * 100) : 0}%
          </p>
          <p className="text-[10px] text-muted-foreground">SLA Used</p>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <h4 className="text-xs font-semibold uppercase text-muted-foreground">Time Logs</h4>
        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setShowAdd(true)}>
          <Plus className="w-3 h-3 mr-1" />Log Time
        </Button>
      </div>

      {showAdd && (
        <div className="border rounded-lg p-3 space-y-2 bg-muted/30">
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="text-[10px] text-muted-foreground">Hours</label>
              <Input type="number" min="0" value={hours} onChange={e => setHours(e.target.value)} className="h-8 text-xs" />
            </div>
            <div className="flex-1">
              <label className="text-[10px] text-muted-foreground">Minutes</label>
              <Input type="number" min="0" max="59" value={mins} onChange={e => setMins(e.target.value)} className="h-8 text-xs" />
            </div>
          </div>
          <Input placeholder="Notes (optional)" value={notes} onChange={e => setNotes(e.target.value)} className="h-8 text-xs" />
          <div className="flex gap-2">
            <Button size="sm" className="h-7 text-xs" onClick={handleAdd}>Save</Button>
            <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setShowAdd(false)}>Cancel</Button>
          </div>
        </div>
      )}

      <div className="space-y-1">
        {timeLogs.map(log => (
          <div key={log.id} className="flex items-center gap-3 p-2 rounded bg-muted/30 text-xs">
            <Timer className="w-3 h-3 text-muted-foreground" />
            <span className="font-medium">{log.duration_minutes ? `${Math.floor(log.duration_minutes / 60)}h ${log.duration_minutes % 60}m` : 'Running...'}</span>
            <span className="text-muted-foreground">{log.user?.full_name}</span>
            {log.notes && <span className="text-muted-foreground truncate flex-1">{log.notes}</span>}
            <span className="text-[10px] text-muted-foreground ml-auto">{format(parseISO(log.start_time), 'dd MMM HH:mm')}</span>
          </div>
        ))}
        {timeLogs.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No time logs yet</p>}
      </div>
    </div>
  );
};

/* ─── Comments Tab ─── */
const CommentsTab: React.FC<{
  comments: any[];
  onAdd: (content: string) => void;
  onDelete: (id: string) => void;
  currentUserId?: string;
}> = ({ comments, onAdd, onDelete, currentUserId }) => {
  const [content, setContent] = useState('');

  const handleSend = () => {
    if (!content.trim()) return;
    onAdd(content.trim());
    setContent('');
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {comments.map(c => (
          <div key={c.id} className="rounded-lg border border-border p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold">{c.user?.full_name || 'Unknown'}</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground">{format(parseISO(c.created_at), 'dd MMM HH:mm')}</span>
                {c.is_edited && <span className="text-[10px] text-muted-foreground italic">(edited)</span>}
                {c.user_id === currentUserId && (
                  <Button variant="ghost" size="icon" className="h-5 w-5 text-destructive" onClick={() => onDelete(c.id)}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                )}
              </div>
            </div>
            <p className="text-xs text-foreground whitespace-pre-wrap">{c.content}</p>
          </div>
        ))}
        {comments.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No comments yet. Start a conversation!</p>}
      </div>

      <div className="flex gap-2">
        <Textarea
          placeholder="Write a comment..."
          value={content}
          onChange={e => setContent(e.target.value)}
          className="text-xs min-h-[60px]"
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
        />
        <Button size="sm" className="h-auto px-3" onClick={handleSend} disabled={!content.trim()}>
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};

/* ─── Attachments Tab ─── */
const AttachmentsTab: React.FC<{
  attachments: any[];
  onUpload: (file: File) => void;
  onDelete: (id: string) => void;
  isUploading: boolean;
}> = ({ attachments, onUpload, onDelete, isUploading }) => {
  const fileRef = useRef<HTMLInputElement>(null);

  const formatSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1048576) return `${Math.round(bytes / 1024)}KB`;
    return `${(bytes / 1048576).toFixed(1)}MB`;
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <h4 className="text-xs font-semibold uppercase text-muted-foreground">Attachments</h4>
        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => fileRef.current?.click()} disabled={isUploading}>
          <Upload className="w-3 h-3 mr-1" />{isUploading ? 'Uploading...' : 'Upload'}
        </Button>
        <input ref={fileRef} type="file" className="hidden" onChange={e => {
          const f = e.target.files?.[0];
          if (f) onUpload(f);
          e.target.value = '';
        }} />
      </div>

      <div className="space-y-1">
        {attachments.map(att => (
          <div key={att.id} className="flex items-center gap-3 p-2 rounded bg-muted/30 group">
            <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">{att.file_name}</p>
              <p className="text-[10px] text-muted-foreground">
                {formatSize(att.file_size)} · {att.uploader?.full_name} · {format(parseISO(att.created_at), 'dd MMM')}
              </p>
            </div>
            <a href={att.file_url} target="_blank" rel="noopener noreferrer">
              <Button variant="ghost" size="icon" className="h-6 w-6"><Download className="w-3 h-3" /></Button>
            </a>
            <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive opacity-0 group-hover:opacity-100"
              onClick={() => onDelete(att.id)}>
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        ))}
        {attachments.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No attachments yet</p>}
      </div>
    </div>
  );
};

/* ─── Activity Tab ─── */
const ActivityTab: React.FC<{ timeline: any[] }> = ({ timeline }) => {
  const actionLabels: Record<string, string> = {
    subtask_created: 'Created subtask',
    subtask_status_changed: 'Changed subtask status',
    subtask_deleted: 'Deleted subtask',
    comment_added: 'Added comment',
    attachment_added: 'Uploaded attachment',
    user_assigned: 'Assigned user',
    user_unassigned: 'Removed user',
    time_logged: 'Logged time',
    status_changed: 'Changed status',
  };

  return (
    <div className="space-y-1">
      {timeline.map(entry => (
        <div key={entry.id} className="flex items-start gap-3 p-2 border-l-2 border-border ml-2">
          <History className="w-3 h-3 mt-0.5 text-muted-foreground shrink-0" />
          <div className="flex-1">
            <p className="text-xs">
              <span className="font-medium">{entry.user?.full_name || 'System'}</span>
              {' '}{actionLabels[entry.action_type] || entry.action_type}
              {entry.new_value && <span className="text-muted-foreground"> → {entry.new_value}</span>}
            </p>
            <p className="text-[10px] text-muted-foreground">{format(parseISO(entry.created_at), 'dd MMM yyyy HH:mm')}</p>
          </div>
        </div>
      ))}
      {timeline.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No activity recorded yet</p>}
    </div>
  );
};

export default HRTaskDetailDialog;
