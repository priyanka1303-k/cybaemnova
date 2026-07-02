import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTimeEntries } from '@/hooks/useTimeEntries';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Clock, Loader2, Play, Square, Plus, ExternalLink, ListTodo } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

const minutesToHours = (m?: number) => ((m || 0) / 60);

interface MarketingTask {
  id: string;
  title: string;
  status?: string;
}

const MarketingTimeTracking: React.FC = () => {
  const { user } = useAuth();
  const { activeTimer, startTimer, stopTimer, createManualEntry } = useTimeEntries({ moduleType: 'marketing' });

  // Marketing tasks — timer must run under a task
  const { data: tasks = [] } = useQuery({
    queryKey: ['marketing_tasks_for_tt'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('tasks')
        .select('id, title, status')
        .eq('module_type', 'marketing')
        .order('due_date', { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data as MarketingTask[]) || [];
    },
  });

  const openTasks = useMemo(() => tasks.filter(t => t.status !== 'done' && t.status !== 'cancelled'), [tasks]);
  const taskMap = useMemo(() => new Map(tasks.map(t => [t.id, t])), [tasks]);

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['marketing_time_entries'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('time_entries')
        .select('*, user:profiles!time_entries_user_id_fkey(full_name)')
        .eq('module_type', 'marketing')
        .order('entry_date', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data || [];
    },
  });

  // Elapsed live tick for active timer
  const [, force] = useState(0);
  React.useEffect(() => {
    if (!activeTimer) return;
    const t = setInterval(() => force(x => x + 1), 1000);
    return () => clearInterval(t);
  }, [activeTimer]);

  const isMarketingTimer = activeTimer && (activeTimer as any).module_type === 'marketing';
  const elapsedMin = activeTimer
    ? Math.round((Date.now() - new Date(activeTimer.start_time).getTime()) / 60000)
    : 0;

  const activeTaskTitle = activeTimer && (activeTimer as any).task_id
    ? taskMap.get((activeTimer as any).task_id)?.title || (activeTimer as any).related_record_name
    : (activeTimer as any)?.related_record_name;

  // Log time dialog state
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    task_id: '',
    notes: '',
    hours: '1',
    minutes: '0',
    is_billable: true,
    date: new Date().toISOString().split('T')[0],
  });

  // Quick-start dialog
  const [startOpen, setStartOpen] = useState(false);
  const [startForm, setStartForm] = useState({ task_id: '', notes: '', is_billable: true });

  const handleStart = async () => {
    if (!startForm.task_id) return;
    const task = taskMap.get(startForm.task_id);
    await startTimer.mutateAsync({
      module_type: 'marketing',
      task_id: startForm.task_id,
      is_billable: startForm.is_billable,
      notes: startForm.notes || null,
      related_record_id: startForm.task_id,
      related_record_name: task?.title || null,
    } as any);
    setStartOpen(false);
    setStartForm({ task_id: '', notes: '', is_billable: true });
  };

  const handleStop = async () => {
    if (activeTimer) await stopTimer.mutateAsync(activeTimer.id);
  };

  const handleLog = async () => {
    if (!form.task_id) return;
    const totalMin = (parseInt(form.hours) || 0) * 60 + (parseInt(form.minutes) || 0);
    if (totalMin <= 0) return;
    const task = taskMap.get(form.task_id);
    const start = new Date(`${form.date}T09:00:00`);
    const end = new Date(start.getTime() + totalMin * 60000);
    await createManualEntry.mutateAsync({
      module_type: 'marketing',
      task_id: form.task_id,
      start_time: start.toISOString(),
      end_time: end.toISOString(),
      is_billable: form.is_billable,
      notes: form.notes || undefined,
      related_record_id: form.task_id,
      related_record_name: task?.title || undefined,
    } as any);
    setOpen(false);
    setForm({ task_id: '', notes: '', hours: '1', minutes: '0', is_billable: true, date: new Date().toISOString().split('T')[0] });
  };

  const totalHours = entries.reduce((s: number, e: any) => s + minutesToHours(e.duration_minutes), 0);
  const billableHours = entries.filter((e: any) => e.is_billable).reduce((s: number, e: any) => s + minutesToHours(e.duration_minutes), 0);
  const myHours = entries.filter((e: any) => e.user_id === user?.id).reduce((s: number, e: any) => s + minutesToHours(e.duration_minutes), 0);

  const entryTaskTitle = (e: any) =>
    (e.task_id && taskMap.get(e.task_id)?.title) || e.related_record_name || null;

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-4">
      {/* Active timer / Actions bar */}
      <Card className={isMarketingTimer ? 'border-primary/40 bg-primary/5' : ''}>
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-md flex items-center justify-center ${isMarketingTimer ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'}`}>
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                {isMarketingTimer ? 'Marketing timer running' : activeTimer ? 'Another timer is running' : 'No active timer'}
              </p>
              <p className="text-lg font-semibold tabular-nums">
                {activeTimer
                  ? `${Math.floor(elapsedMin / 60)}h ${elapsedMin % 60}m`
                  : '0h 0m'}
                {isMarketingTimer && activeTaskTitle && (
                  <span className="ml-2 text-xs font-normal text-muted-foreground inline-flex items-center gap-1">
                    <ListTodo className="h-3 w-3" /> {activeTaskTitle}
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isMarketingTimer ? (
              <Button size="sm" variant="destructive" onClick={handleStop} disabled={stopTimer.isPending}>
                <Square className="h-4 w-4 mr-1.5" /> Stop
              </Button>
            ) : (
              <Button size="sm" onClick={() => setStartOpen(true)} disabled={!!activeTimer}>
                <Play className="h-4 w-4 mr-1.5" /> Start timer
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4 mr-1.5" /> Log time
            </Button>
            <Button size="sm" variant="ghost" asChild>
              <Link to="/my-time-tracker"><ExternalLink className="h-4 w-4 mr-1.5" /> Main tracker</Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card><CardContent className="p-4"><p className="text-[11px] uppercase tracking-wide text-muted-foreground">Total Hours</p><p className="text-2xl font-bold tabular-nums">{totalHours.toFixed(1)}h</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[11px] uppercase tracking-wide text-muted-foreground">Billable</p><p className="text-2xl font-bold tabular-nums">{billableHours.toFixed(1)}h</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[11px] uppercase tracking-wide text-muted-foreground">My Hours</p><p className="text-2xl font-bold tabular-nums">{myHours.toFixed(1)}h</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[11px] uppercase tracking-wide text-muted-foreground">Entries</p><p className="text-2xl font-bold tabular-nums">{entries.length}</p></CardContent></Card>
      </div>

      {entries.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Clock className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <h3 className="font-medium text-foreground">No time logged yet</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Start a timer on a marketing task — entries sync with the main Time Tracker automatically.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left p-3 text-muted-foreground font-medium">Date</th>
                  <th className="text-left p-3 text-muted-foreground font-medium">User</th>
                  <th className="text-left p-3 text-muted-foreground font-medium">Task</th>
                  <th className="text-left p-3 text-muted-foreground font-medium">Notes</th>
                  <th className="text-right p-3 text-muted-foreground font-medium">Duration</th>
                  <th className="text-center p-3 text-muted-foreground font-medium">Billable</th>
                  <th className="text-center p-3 text-muted-foreground font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e: any) => {
                  const title = entryTaskTitle(e);
                  return (
                    <tr key={e.id} className="border-b hover:bg-muted/30">
                      <td className="p-3 whitespace-nowrap">{format(new Date(e.entry_date), 'dd MMM yyyy')}</td>
                      <td className="p-3">{e.user?.full_name || '—'}</td>
                      <td className="p-3">
                        {title ? (
                          <span className="inline-flex items-center gap-1.5 text-foreground">
                            <ListTodo className="h-3.5 w-3.5 text-muted-foreground" /> {title}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="p-3 text-muted-foreground truncate max-w-[240px]">{e.notes || '—'}</td>
                      <td className="p-3 text-right font-medium tabular-nums">{minutesToHours(e.duration_minutes).toFixed(2)}h</td>
                      <td className="p-3 text-center">
                        <Badge variant={e.is_billable ? 'default' : 'outline'} className="text-xs">
                          {e.is_billable ? 'Yes' : 'No'}
                        </Badge>
                      </td>
                      <td className="p-3 text-center">
                        <Badge variant="outline" className="text-xs capitalize">{e.approval_status || 'pending'}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Start Timer Dialog */}
      <Dialog open={startOpen} onOpenChange={setStartOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Start marketing timer</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Task <span className="text-destructive">*</span></Label>
              <Select value={startForm.task_id} onValueChange={v => setStartForm({ ...startForm, task_id: v })}>
                <SelectTrigger><SelectValue placeholder={openTasks.length ? 'Select a marketing task' : 'No open marketing tasks — create one first'} /></SelectTrigger>
                <SelectContent>
                  {openTasks.map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {openTasks.length === 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  <Link to="/marketing/tasks" className="text-primary hover:underline">Create a marketing task →</Link>
                </p>
              )}
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea rows={3} value={startForm.notes} onChange={e => setStartForm({ ...startForm, notes: e.target.value })} placeholder="What are you working on?" />
            </div>
            <div className="flex items-center justify-between">
              <Label>Billable</Label>
              <Switch checked={startForm.is_billable} onCheckedChange={v => setStartForm({ ...startForm, is_billable: v })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStartOpen(false)}>Cancel</Button>
            <Button onClick={handleStart} disabled={startTimer.isPending || !startForm.task_id}>
              {startTimer.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Play className="h-4 w-4 mr-1.5" />}
              Start
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Log Time Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Log marketing time</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Task <span className="text-destructive">*</span></Label>
              <Select value={form.task_id} onValueChange={v => setForm({ ...form, task_id: v })}>
                <SelectTrigger><SelectValue placeholder={tasks.length ? 'Select a marketing task' : 'No marketing tasks — create one first'} /></SelectTrigger>
                <SelectContent>
                  {tasks.map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label>Date</Label>
                <Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
              </div>
              <div>
                <Label>Hours</Label>
                <Input type="number" min="0" value={form.hours} onChange={e => setForm({ ...form, hours: e.target.value })} />
              </div>
              <div>
                <Label>Minutes</Label>
                <Input type="number" min="0" max="59" value={form.minutes} onChange={e => setForm({ ...form, minutes: e.target.value })} />
              </div>
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea rows={3} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="flex items-center justify-between">
              <Label>Billable</Label>
              <Switch checked={form.is_billable} onCheckedChange={v => setForm({ ...form, is_billable: v })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleLog} disabled={createManualEntry.isPending || !form.task_id}>
              {createManualEntry.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Plus className="h-4 w-4 mr-1.5" />}
              Log time
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MarketingTimeTracking;
