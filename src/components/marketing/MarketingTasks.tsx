import React, { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  CheckSquare, Clock, User as UserIcon, ExternalLink, Loader2, Plus, Trash2, Filter, Play, Square,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { Link } from 'react-router-dom';
import { useTimeEntries } from '@/hooks/useTimeEntries';

type Task = any;

const STATUS_META: Record<string, { label: string; className: string }> = {
  todo: { label: 'To Do', className: 'bg-muted text-muted-foreground' },
  open: { label: 'Open', className: 'bg-muted text-muted-foreground' },
  in_progress: { label: 'In Progress', className: 'bg-blue-500/15 text-blue-700 dark:text-blue-400' },
  done: { label: 'Done', className: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' },
  blocked: { label: 'Blocked', className: 'bg-red-500/15 text-red-700 dark:text-red-400' },
  cancelled: { label: 'Cancelled', className: 'bg-muted text-muted-foreground line-through' },
};

const PRIORITY_META: Record<string, string> = {
  low: 'border-slate-300 text-slate-600',
  medium: 'border-blue-300 text-blue-600',
  high: 'border-amber-300 text-amber-600',
  urgent: 'border-red-300 text-red-600',
};

const emptyForm = {
  title: '',
  description: '',
  priority: 'medium',
  status: 'open',
  due_date: '',
  owner_id: '',
};

const MarketingTasks: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const { activeTimer, startTimer, stopTimer } = useTimeEntries();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [ownerFilter, setOwnerFilter] = useState<string>('all'); // all | mine
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<typeof emptyForm>({ ...emptyForm, owner_id: user?.id || '' });

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['marketing_tasks'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('tasks')
        .select('*, owner:profiles!tasks_owner_id_fkey(full_name, email)')
        .eq('module_type', 'marketing')
        .order('due_date', { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data as Task[]) || [];
    },
  });

  const taskIds = useMemo(() => tasks.map((t: Task) => t.id), [tasks]);

  const { data: timeStats = {} } = useQuery({
    queryKey: ['marketing_task_time_stats', taskIds],
    enabled: taskIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('time_entries')
        .select('task_id, duration_minutes, start_time, end_time, is_running, user_id, user:profiles!time_entries_user_id_fkey(full_name)')
        .in('task_id', taskIds);
      if (error) throw error;
      const map: Record<string, { totalMinutes: number; lastSession: string | null; byUser: Record<string, { name: string; minutes: number }>; running: boolean }> = {};
      (data || []).forEach((e: any) => {
        if (!e.task_id) return;
        const bucket = map[e.task_id] || (map[e.task_id] = { totalMinutes: 0, lastSession: null, byUser: {}, running: false });
        let mins = e.duration_minutes || 0;
        if (e.is_running && e.start_time) {
          mins = Math.floor((Date.now() - new Date(e.start_time).getTime()) / 60000);
          bucket.running = true;
        }
        bucket.totalMinutes += mins;
        const stamp = e.end_time || e.start_time;
        if (stamp && (!bucket.lastSession || new Date(stamp) > new Date(bucket.lastSession))) {
          bucket.lastSession = stamp;
        }
        const uname = e.user?.full_name || 'Unknown';
        const u = bucket.byUser[e.user_id] || (bucket.byUser[e.user_id] = { name: uname, minutes: 0 });
        u.minutes += mins;
      });
      return map;
    },
    refetchInterval: 30_000,
  });

  const { data: users = [] } = useQuery({
    queryKey: ['marketing_task_users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .order('full_name');
      if (error) throw error;
      return data || [];
    },
  });

  const createTask = useMutation({
    mutationFn: async (payload: typeof emptyForm) => {
      if (!payload.title.trim()) throw new Error('Title is required');
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).maybeSingle();
      const insert: any = {
        title: payload.title.trim(),
        description: payload.description || null,
        priority: payload.priority,
        status: payload.status,
        due_date: payload.due_date || null,
        owner_id: payload.owner_id || user!.id,
        assigned_by: user!.id,
        module_type: 'marketing',
        tenant_id: profile?.tenant_id ?? null,
      };
      const { error } = await (supabase as any).from('tasks').insert([insert]);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: 'Task created' });
      qc.invalidateQueries({ queryKey: ['marketing_tasks'] });
      qc.invalidateQueries({ queryKey: ['marketing_calendar'] });
      setOpen(false);
      setForm({ ...emptyForm, owner_id: user?.id || '' });
    },
    onError: (e: Error) => toast({ title: 'Failed to create task', description: e.message, variant: 'destructive' }),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const patch: any = { status };
      if (status === 'done') patch.completed_at = new Date().toISOString();
      const { error } = await (supabase as any).from('tasks').update(patch).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['marketing_tasks'] }),
    onError: (e: Error) => toast({ title: 'Update failed', description: e.message, variant: 'destructive' }),
  });

  const deleteTask = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('tasks').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: 'Task deleted' });
      qc.invalidateQueries({ queryKey: ['marketing_tasks'] });
    },
    onError: (e: Error) => toast({ title: 'Delete failed', description: e.message, variant: 'destructive' }),
  });

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (ownerFilter === 'mine' && t.owner_id !== user?.id) return false;
      return true;
    });
  }, [tasks, statusFilter, ownerFilter, user?.id]);

  const stats = useMemo(() => ({
    total: tasks.length,
    open: tasks.filter((t) => ['open', 'todo'].includes(t.status)).length,
    in_progress: tasks.filter((t) => t.status === 'in_progress').length,
    done: tasks.filter((t) => t.status === 'done').length,
  }), [tasks]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-semibold tracking-tight">Marketing Tasks</h2>
          <p className="text-sm text-muted-foreground">Track and assign work across the digital marketing team.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to="/marketing/calendar"><Clock className="w-4 h-4 mr-1.5" /> Calendar</Link>
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm"><Plus className="w-4 h-4 mr-1.5" /> New Task</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>Create Marketing Task</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label>Title *</Label>
                  <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Publish Q3 launch reel on LinkedIn" />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Assignee</Label>
                    <Select value={form.owner_id} onValueChange={(v) => setForm({ ...form, owner_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
                      <SelectContent>
                        {users.map((u: any) => (
                          <SelectItem key={u.id} value={u.id}>{u.full_name || u.email}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Due Date</Label>
                    <Input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
                  </div>
                  <div>
                    <Label>Priority</Label>
                    <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Status</Label>
                    <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="done">Done</SelectItem>
                        <SelectItem value="blocked">Blocked</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={() => createTask.mutate(form)} disabled={createTask.isPending}>
                  {createTask.isPending && <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />} Create
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total', value: stats.total },
          { label: 'Open', value: stats.open },
          { label: 'In Progress', value: stats.in_progress },
          { label: 'Done', value: stats.done },
        ].map((k) => (
          <Card key={k.label} className="border-border/60">
            <CardContent className="p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{k.label}</p>
              <p className="text-[22px] font-semibold tabular-nums mt-1">{k.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px] h-8"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="done">Done</SelectItem>
            <SelectItem value="blocked">Blocked</SelectItem>
          </SelectContent>
        </Select>
        <Select value={ownerFilter} onValueChange={setOwnerFilter}>
          <SelectTrigger className="w-[160px] h-8"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Everyone</SelectItem>
            <SelectItem value="mine">Assigned to me</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <CheckSquare className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <h3 className="font-medium">No Marketing Tasks</h3>
            <p className="text-sm text-muted-foreground mt-1">Create a task to start tracking marketing work.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((task: Task) => {
            const meta = STATUS_META[task.status] || STATUS_META.open;
            return (
              <Card key={task.id} className="hover:bg-muted/30 transition-colors border-border/60">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-medium text-sm truncate">{task.title}</h3>
                        <Badge className={`text-xs ${meta.className}`}>{meta.label}</Badge>
                        {task.priority && (
                          <Badge variant="outline" className={`text-xs ${PRIORITY_META[task.priority] || ''}`}>{task.priority}</Badge>
                        )}
                      </div>
                      {task.description && (
                        <p className="text-xs text-muted-foreground line-clamp-1">{task.description}</p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground flex-wrap">
                        {task.owner?.full_name && (
                          <span className="flex items-center gap-1"><UserIcon className="w-3 h-3" />{task.owner.full_name}</span>
                        )}
                        {task.due_date && (
                          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{format(new Date(task.due_date), 'dd MMM yyyy')}</span>
                        )}
                        {(() => {
                          const s = (timeStats as any)[task.id];
                          if (!s || s.totalMinutes <= 0) {
                            return <span className="flex items-center gap-1 opacity-70"><Clock className="w-3 h-3" />No time logged</span>;
                          }
                          const hrs = (s.totalMinutes / 60).toFixed(1);
                          const users = Object.values(s.byUser) as { name: string; minutes: number }[];
                          const topUsers = users
                            .sort((a, b) => b.minutes - a.minutes)
                            .slice(0, 3)
                            .map((u) => `${u.name}: ${(u.minutes / 60).toFixed(1)}h`)
                            .join(' • ');
                          return (
                            <>
                              <span
                                className={`flex items-center gap-1 font-medium ${s.running ? 'text-primary' : 'text-foreground'}`}
                                title={topUsers}
                              >
                                <Clock className="w-3 h-3" />{hrs}h tracked
                                {s.running && <span className="ml-1 text-[10px] uppercase tracking-wider">• live</span>}
                              </span>
                              {s.lastSession && (
                                <span className="flex items-center gap-1" title={format(new Date(s.lastSession), 'PPpp')}>
                                  Last: {formatDistanceToNow(new Date(s.lastSession), { addSuffix: true })}
                                </span>
                              )}
                            </>
                          );
                        })()}
                      </div>

                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {activeTimer && (activeTimer as any).task_id === task.id ? (
                        <Button
                          size="sm"
                          variant="destructive"
                          className="h-8"
                          onClick={() => stopTimer.mutate((activeTimer as any).id, { onSuccess: () => qc.invalidateQueries({ queryKey: ['marketing_task_time_stats'] }) })}
                          disabled={stopTimer.isPending}
                        >
                          <Square className="w-3.5 h-3.5 mr-1" /> Stop
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8"
                          disabled={!!activeTimer || startTimer.isPending}
                          title={activeTimer ? 'Another timer is running' : 'Start timer for this task'}
                          onClick={() => startTimer.mutate({
                            task_id: task.id,
                            module_type: 'marketing',
                            related_record_id: task.id,
                            related_record_name: task.title,
                            is_billable: true,
                            notes: task.title,
                          }, { onSuccess: () => qc.invalidateQueries({ queryKey: ['marketing_task_time_stats'] }) })}
                        >
                          <Play className="w-3.5 h-3.5 mr-1" /> Start
                        </Button>
                      )}
                      <Select value={task.status} onValueChange={(v) => updateStatus.mutate({ id: task.id, status: v })}>
                        <SelectTrigger className="h-8 w-[130px] text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="open">Open</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="done">Done</SelectItem>
                          <SelectItem value="blocked">Blocked</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                        <Link to={`/tasks/${task.id}`}><ExternalLink className="w-4 h-4" /></Link>
                      </Button>
                      <Button
                        variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => { if (confirm('Delete this task?')) deleteTask.mutate(task.id); }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MarketingTasks;
