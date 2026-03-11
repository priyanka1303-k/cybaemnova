import React, { useState, useRef } from 'react';
import EntityTimeTracker from '@/components/shared/EntityTimeTracker';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useHRTaskDetail } from '@/hooks/useHRTaskDetail';
import { useTeamMembers, HRActivity, HR_ACTIVITY_STATUS_LABELS, HR_ACTIVITY_STATUS_COLORS, HR_ACTIVITY_STATUSES, HRActivityStatus } from '@/hooks/useHRActivities';
import { useAuth } from '@/contexts/AuthContext';
import {
  User, Calendar, Clock, Briefcase, AlertTriangle, MessageSquare,
  Paperclip, History, Plus, Trash2, CheckCircle2,
  Send, Upload, FileText, Download, X, Timer, ListTodo, Activity,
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
      <DialogContent className="max-w-2xl w-[95vw] max-h-[85vh] p-0 overflow-hidden gap-0">
        {activity ? (
          <HRTaskDetailContent
            activity={activity}
            onUpdate={onUpdate}
            onStartTimer={onStartTimer}
            onStopTimer={onStopTimer}
            statuses={statuses}
            statusLabels={labels}
            statusColors={colors}
          />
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
}> = ({ activity, onUpdate, statuses, statusLabels, statusColors }) => {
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
    <div className="flex flex-col max-h-[85vh]">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border bg-muted/20 shrink-0">
        <h2 className="text-sm font-bold leading-tight truncate pr-6">{activity.title}</h2>
        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
          <Badge className={cn('text-[10px] h-5', statusColors[activity.status] || '')}>
            {statusLabels[activity.status] || activity.status}
          </Badge>
          <Badge className={cn('text-[10px] h-5', priorityColors[activity.priority])}>
            {activity.priority}
          </Badge>
          {activity.activity_type !== 'general' && (
            <Badge variant="outline" className="text-[10px] h-5">{activity.activity_type.replace(/_/g, ' ')}</Badge>
          )}
          {breached && activity.status !== 'completed' && (
            <Badge className="text-[10px] h-5 bg-destructive/10 text-destructive border-destructive/30">
              <AlertTriangle className="w-2.5 h-2.5 mr-0.5" />SLA Breached
            </Badge>
          )}
          <div className="ml-auto">
            <Select value={activity.status} onValueChange={v => onUpdate(activity.id, { status: v })}>
              <SelectTrigger className="w-[110px] h-6 text-[10px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {statuses.map(s => <SelectItem key={s} value={s}>{statusLabels[s] || s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Compact meta row */}
      <div className="px-4 py-2 border-b border-border bg-muted/10 shrink-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
          <span className="text-muted-foreground"><User className="w-3 h-3 inline mr-1" />{activity.creator?.full_name || 'Unknown'}</span>
          {activity.job_opening?.title && (
            <span className="text-primary"><Briefcase className="w-3 h-3 inline mr-1" />{activity.job_opening.title}</span>
          )}
          <span className="text-muted-foreground"><Calendar className="w-3 h-3 inline mr-1" />{format(parseISO(activity.created_at), 'dd MMM yyyy')}</span>
          {activity.due_date && (
            <span className={isPast(parseISO(activity.due_date)) && activity.status !== 'completed' ? 'text-destructive font-medium' : 'text-muted-foreground'}>
              Due: {format(parseISO(activity.due_date), 'dd MMM yyyy')}
            </span>
          )}
        </div>

        {/* Time + SLA inline */}
        <div className="flex items-center gap-3 mt-1.5">
          <div className="flex items-center gap-1.5 text-[11px]">
            <Timer className="w-3 h-3 text-muted-foreground" />
            <span className="font-semibold">{Math.floor((activity.time_spent_minutes || 0) / 60)}h {(activity.time_spent_minutes || 0) % 60}m</span>
            {activity.is_timer_running && <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />}
          </div>
          {activity.sla_hours && (
            <>
              <span className="text-border">|</span>
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="text-muted-foreground">SLA: {activity.sla_hours}h</span>
                <span className={cn('font-semibold', breached ? 'text-destructive' : 'text-green-600')}>
                  {slaHoursLeft !== null ? (slaHoursLeft < 0 ? `${Math.abs(slaHoursLeft)}h overdue` : `${slaHoursLeft}h left`) : '—'}
                </span>
              </div>
            </>
          )}
          <div className="ml-auto">
            <EntityTimeTracker entityType="hr_task" entityId={activity.id} entityName={activity.title} compact />
          </div>
        </div>
      </div>

      {/* Tabbed content */}
      <Tabs defaultValue="details" className="flex-1 flex flex-col overflow-hidden min-h-0">
        <TabsList className="mx-3 mt-2 mb-0 justify-start bg-muted/50 h-8 shrink-0 flex-wrap">
          <TabsTrigger value="details" className="text-[11px] h-6 gap-1 px-2"><ListTodo className="w-3 h-3" />Details</TabsTrigger>
          <TabsTrigger value="subtasks" className="text-[11px] h-6 gap-1 px-2"><CheckCircle2 className="w-3 h-3" />Subtasks ({detail.subtasks.length})</TabsTrigger>
          <TabsTrigger value="time" className="text-[11px] h-6 gap-1 px-2"><Timer className="w-3 h-3" />Time</TabsTrigger>
          <TabsTrigger value="comments" className="text-[11px] h-6 gap-1 px-2"><MessageSquare className="w-3 h-3" />Comments ({detail.comments.length})</TabsTrigger>
          <TabsTrigger value="attachments" className="text-[11px] h-6 gap-1 px-2"><Paperclip className="w-3 h-3" />Files ({detail.attachments.length})</TabsTrigger>
          <TabsTrigger value="activity" className="text-[11px] h-6 gap-1 px-2"><Activity className="w-3 h-3" />Log</TabsTrigger>
        </TabsList>

        <ScrollArea className="flex-1 min-h-0">
          <div className="p-3">
            <TabsContent value="details" className="mt-0">
              <DetailsTab activity={activity} assignments={detail.assignments} members={members}
                onAddAssignment={(uid) => detail.addAssignment.mutate(uid)}
                onRemoveAssignment={(id) => detail.removeAssignment.mutate(id)}
              />
            </TabsContent>
            <TabsContent value="subtasks" className="mt-0">
              <SubtasksTab
                subtasks={detail.subtasks} progress={detail.subtaskProgress} members={members}
                onCreate={(sub) => detail.createSubtask.mutate(sub)}
                onUpdate={(data) => detail.updateSubtask.mutate(data)}
                onDelete={(id) => detail.deleteSubtask.mutate(id)}
                isCreating={detail.createSubtask.isPending}
              />
            </TabsContent>
            <TabsContent value="time" className="mt-0">
              <TimeTab
                timeLogs={detail.timeLogs} totalMinutes={detail.totalLoggedMinutes}
                activityTimeSpent={activity.time_spent_minutes} slaHours={activity.sla_hours}
                activityId={activity.id} activityName={activity.title}
                onAddManual={(data) => detail.addManualTimeLog.mutate(data)}
              />
            </TabsContent>
            <TabsContent value="comments" className="mt-0">
              <CommentsTab
                comments={detail.comments}
                onAdd={(content) => detail.addComment.mutate(content)}
                onDelete={(id) => detail.deleteComment.mutate(id)}
                currentUserId={user?.id}
              />
            </TabsContent>
            <TabsContent value="attachments" className="mt-0">
              <AttachmentsTab
                attachments={detail.attachments}
                onUpload={(file) => detail.uploadAttachment.mutate(file)}
                onDelete={(id) => detail.deleteAttachment.mutate(id)}
                isUploading={detail.uploadAttachment.isPending}
              />
            </TabsContent>
            <TabsContent value="activity" className="mt-0">
              <ActivityTab timeline={detail.timeline} />
            </TabsContent>
          </div>
        </ScrollArea>
      </Tabs>
    </div>
  );
};

/* ─── Details Tab ─── */
const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h4 className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wider mb-1.5">{children}</h4>
);

const DetailsTab: React.FC<{
  activity: HRActivity; assignments: any[]; members: { id: string; full_name: string }[];
  onAddAssignment: (uid: string) => void; onRemoveAssignment: (id: string) => void;
}> = ({ activity, assignments, members, onAddAssignment, onRemoveAssignment }) => {
  const [assignUserId, setAssignUserId] = useState('');
  const assignedIds = new Set(assignments.map(a => a.user_id));

  return (
    <div className="space-y-3">
      <div>
        <SectionLabel>Description</SectionLabel>
        <p className="text-xs text-foreground whitespace-pre-wrap leading-relaxed">
          {activity.description || <span className="italic text-muted-foreground">No description provided.</span>}
        </p>
      </div>
      <div>
        <SectionLabel>Assigned Users ({assignments.length})</SectionLabel>
        <div className="space-y-1">
          {assignments.map(a => (
            <div key={a.id} className="flex items-center justify-between py-1 px-2 rounded bg-muted/30 border border-border/50">
              <span className="text-xs flex items-center gap-1.5"><User className="w-3 h-3 text-muted-foreground" />{a.user?.full_name}</span>
              <Button variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground hover:text-destructive" onClick={() => onRemoveAssignment(a.id)}>
                <X className="w-3 h-3" />
              </Button>
            </div>
          ))}
          {assignments.length === 0 && <p className="text-[11px] text-muted-foreground">No users assigned yet.</p>}
        </div>
        <div className="flex gap-2 mt-1.5">
          <Select value={assignUserId} onValueChange={setAssignUserId}>
            <SelectTrigger className="flex-1 h-7 text-xs"><SelectValue placeholder="Select user..." /></SelectTrigger>
            <SelectContent>
              {members.filter(m => !assignedIds.has(m.id)).map(m => (
                <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" className="h-7 text-xs" disabled={!assignUserId}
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
  subtasks: any[]; progress: number; members: { id: string; full_name: string }[];
  onCreate: (sub: any) => void; onUpdate: (data: any) => void; onDelete: (id: string) => void; isCreating: boolean;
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
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <SectionLabel>Subtasks</SectionLabel>
        <Button size="sm" variant="outline" onClick={() => setShowAdd(true)} className="h-6 text-[11px] px-2">
          <Plus className="w-3 h-3 mr-1" />Add
        </Button>
      </div>

      {subtasks.length > 0 && (
        <div className="flex items-center gap-2">
          <Progress value={progress} className="flex-1 h-1.5" />
          <span className="text-[10px] text-muted-foreground font-medium">{progress}%</span>
        </div>
      )}

      {showAdd && (
        <div className="border border-border rounded-md p-2 space-y-1.5 bg-muted/20">
          <Input placeholder="Subtask title" value={title} onChange={e => setTitle(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()} autoFocus className="h-7 text-xs" />
          <div className="flex gap-1.5">
            <Select value={assignee} onValueChange={setAssignee}>
              <SelectTrigger className="flex-1 h-7 text-xs"><SelectValue placeholder="Assign to" /></SelectTrigger>
              <SelectContent>{members.map(m => <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger className="w-20 h-7 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" className="h-7 text-xs px-2" onClick={handleAdd} disabled={!title.trim() || isCreating}>Add</Button>
            <Button size="sm" variant="ghost" className="h-7 text-xs px-2" onClick={() => setShowAdd(false)}>Cancel</Button>
          </div>
        </div>
      )}

      <div className="space-y-0.5">
        {subtasks.map(sub => (
          <div key={sub.id} className="flex items-center gap-2 py-1.5 px-2 rounded hover:bg-muted/40 group border border-transparent hover:border-border/50">
            <button
              className={cn('h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0',
                sub.status === 'completed' ? 'bg-green-500 border-green-500' : 'border-muted-foreground/50 hover:border-primary')}
              onClick={() => onUpdate({ id: sub.id, status: sub.status === 'completed' ? 'pending' : 'completed' })}
            >
              {sub.status === 'completed' && <CheckCircle2 className="h-3 w-3 text-white" />}
            </button>
            <div className="flex-1 min-w-0">
              <span className={cn('text-xs block truncate', sub.status === 'completed' && 'line-through text-muted-foreground')}>
                {sub.title}
              </span>
              {sub.assignee && <span className="text-[10px] text-muted-foreground">{sub.assignee.full_name}</span>}
            </div>
            <EntityTimeTracker entityType="hr_subtask" entityId={sub.id} entityName={sub.title} compact />
            <Badge className={cn('text-[9px] px-1 py-0 h-4 shrink-0', priorityColors[sub.priority])}>{sub.priority}</Badge>
            <Button variant="ghost" size="icon" className="h-5 w-5 opacity-0 group-hover:opacity-100 text-destructive shrink-0"
              onClick={() => onDelete(sub.id)}>
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        ))}
      </div>

      {subtasks.length === 0 && !showAdd && (
        <p className="text-xs text-muted-foreground text-center py-4">No subtasks yet. Click "Add" to create one.</p>
      )}
    </div>
  );
};

/* ─── Time Tab ─── */
const TimeTab: React.FC<{
  timeLogs: any[]; totalMinutes: number; activityTimeSpent: number; slaHours: number;
  activityId?: string; activityName?: string;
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
  const slaPercent = slaHours > 0 ? Math.round((activityTimeSpent / (slaHours * 60)) * 100) : 0;

  return (
    <div className="space-y-3">
      {/* Full time tracker with start/stop + history */}
      {activityId && activityName && (
        <EntityTimeTracker entityType="hr_task" entityId={activityId} entityName={activityName} />
      )}

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-md border border-border bg-card p-2 text-center">
          <p className="text-sm font-bold">{totalH}h {totalM}m</p>
          <p className="text-[9px] text-muted-foreground uppercase">Total Logged</p>
        </div>
        <div className="rounded-md border border-border bg-card p-2 text-center">
          <p className="text-sm font-bold">{slaHours}h</p>
          <p className="text-[9px] text-muted-foreground uppercase">SLA Target</p>
        </div>
        <div className="rounded-md border border-border bg-card p-2 text-center">
          <p className={cn('text-sm font-bold', slaPercent > 100 && 'text-destructive', slaPercent <= 80 && 'text-green-600')}>{slaPercent}%</p>
          <p className="text-[9px] text-muted-foreground uppercase">SLA Used</p>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <SectionLabel>Manual Time Logs</SectionLabel>
        <Button size="sm" variant="outline" className="h-6 text-[11px] px-2" onClick={() => setShowAdd(true)}>
          <Plus className="w-3 h-3 mr-1" />Log Time
        </Button>
      </div>

      {showAdd && (
        <div className="border border-border rounded-md p-2 space-y-1.5 bg-muted/20">
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="text-[9px] uppercase text-muted-foreground font-semibold">Hours</label>
              <Input type="number" min="0" value={hours} onChange={e => setHours(e.target.value)} className="h-7 text-xs" />
            </div>
            <div className="flex-1">
              <label className="text-[9px] uppercase text-muted-foreground font-semibold">Minutes</label>
              <Input type="number" min="0" max="59" value={mins} onChange={e => setMins(e.target.value)} className="h-7 text-xs" />
            </div>
          </div>
          <Input placeholder="Notes (optional)" value={notes} onChange={e => setNotes(e.target.value)} className="h-7 text-xs" />
          <div className="flex gap-1.5">
            <Button size="sm" className="h-6 text-xs" onClick={handleAdd}>Save</Button>
            <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => setShowAdd(false)}>Cancel</Button>
          </div>
        </div>
      )}

      <div className="space-y-0.5">
        {timeLogs.map(log => (
          <div key={log.id} className="flex items-center gap-2 py-1.5 px-2 rounded bg-muted/30 text-xs">
            <Timer className="w-3 h-3 text-muted-foreground shrink-0" />
            <span className="font-semibold shrink-0">
              {log.duration_minutes ? `${Math.floor(log.duration_minutes / 60)}h ${log.duration_minutes % 60}m` : '⏱ Running...'}
            </span>
            <span className="text-muted-foreground truncate">{log.user?.full_name}</span>
            {log.notes && <span className="text-muted-foreground truncate text-[11px]">{log.notes}</span>}
            <span className="text-[10px] text-muted-foreground ml-auto shrink-0">{format(parseISO(log.start_time), 'dd MMM HH:mm')}</span>
          </div>
        ))}
        {timeLogs.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No time logs yet</p>}
      </div>
    </div>
  );
};

/* ─── Comments Tab ─── */
const CommentsTab: React.FC<{
  comments: any[]; onAdd: (content: string) => void; onDelete: (id: string) => void; currentUserId?: string;
}> = ({ comments, onAdd, onDelete, currentUserId }) => {
  const [content, setContent] = useState('');
  const handleSend = () => { if (!content.trim()) return; onAdd(content.trim()); setContent(''); };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Textarea placeholder="Write a comment..." value={content} onChange={e => setContent(e.target.value)}
          className="text-xs min-h-[40px] resize-none flex-1"
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }} />
        <Button size="sm" className="h-auto px-2 self-end" onClick={handleSend} disabled={!content.trim()}>
          <Send className="w-3.5 h-3.5" />
        </Button>
      </div>
      <div className="space-y-1">
        {comments.map(c => (
          <div key={c.id} className="rounded border border-border/50 p-2">
            <div className="flex items-center justify-between mb-0.5">
              <div className="flex items-center gap-1.5">
                <div className="h-4 w-4 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="w-2.5 h-2.5 text-primary" />
                </div>
                <span className="text-[11px] font-semibold">{c.user?.full_name || 'Unknown'}</span>
                <span className="text-[10px] text-muted-foreground">{format(parseISO(c.created_at), 'dd MMM HH:mm')}</span>
              </div>
              {c.user_id === currentUserId && (
                <Button variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground hover:text-destructive" onClick={() => onDelete(c.id)}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              )}
            </div>
            <p className="text-xs text-foreground whitespace-pre-wrap pl-5">{c.content}</p>
          </div>
        ))}
        {comments.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No comments yet.</p>}
      </div>
    </div>
  );
};

/* ─── Attachments Tab ─── */
const AttachmentsTab: React.FC<{
  attachments: any[]; onUpload: (file: File) => void; onDelete: (id: string) => void; isUploading: boolean;
}> = ({ attachments, onUpload, onDelete, isUploading }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const formatSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1048576) return `${Math.round(bytes / 1024)}KB`;
    return `${(bytes / 1048576).toFixed(1)}MB`;
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <SectionLabel>Attachments</SectionLabel>
        <Button size="sm" variant="outline" className="h-6 text-[11px] px-2" onClick={() => fileRef.current?.click()} disabled={isUploading}>
          <Upload className="w-3 h-3 mr-1" />{isUploading ? 'Uploading...' : 'Upload'}
        </Button>
        <input ref={fileRef} type="file" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) onUpload(f); e.target.value = ''; }} />
      </div>
      <div className="space-y-0.5">
        {attachments.map(att => (
          <div key={att.id} className="flex items-center gap-2 py-1.5 px-2 rounded bg-muted/30 group">
            <FileText className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">{att.file_name}</p>
              <p className="text-[10px] text-muted-foreground">{formatSize(att.file_size)} · {att.uploader?.full_name} · {format(parseISO(att.created_at), 'dd MMM')}</p>
            </div>
            <a href={att.file_url} target="_blank" rel="noopener noreferrer">
              <Button variant="ghost" size="icon" className="h-5 w-5"><Download className="w-3 h-3" /></Button>
            </a>
            <Button variant="ghost" size="icon" className="h-5 w-5 text-destructive opacity-0 group-hover:opacity-100" onClick={() => onDelete(att.id)}>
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
    subtask_created: 'Created subtask', subtask_status_changed: 'Changed subtask status',
    subtask_deleted: 'Deleted subtask', comment_added: 'Added comment',
    attachment_added: 'Uploaded attachment', user_assigned: 'Assigned user',
    user_unassigned: 'Removed user', time_logged: 'Logged time', status_changed: 'Changed status',
  };

  return (
    <div className="space-y-0.5">
      {timeline.map((entry, i) => (
        <div key={entry.id} className="flex items-start gap-2 py-1.5 px-2 relative">
          {i < timeline.length - 1 && <div className="absolute left-[15px] top-6 bottom-0 w-px bg-border" />}
          <div className="h-4 w-4 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5 z-10">
            <History className="w-2.5 h-2.5 text-muted-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs leading-tight">
              <span className="font-semibold">{entry.user?.full_name || 'System'}</span>
              {' '}<span className="text-muted-foreground">{actionLabels[entry.action_type] || entry.action_type}</span>
              {entry.new_value && <span className="text-foreground font-medium"> → {entry.new_value}</span>}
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
