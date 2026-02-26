import { useState, useEffect } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useTimeEntries } from '@/hooks/useTimeEntries';
import { useProjects } from '@/hooks/useProjects';
import { useAuth } from '@/contexts/AuthContext';
import { EmptyState } from '@/components/common/EmptyState';
import { Play, Square, Plus, Clock, TrendingUp, Timer } from 'lucide-react';
import { format, differenceInSeconds } from 'date-fns';
import { cn } from '@/lib/utils';

const TimeTracking = () => {
  const { user } = useAuth();
  const { timeEntries, isLoading, activeTimer, startTimer, stopTimer, createManualEntry, stats } = useTimeEntries({ userId: user?.id });
  const { projects } = useProjects({ status: ['active'] });

  const [isStartOpen, setIsStartOpen] = useState(false);
  const [isManualOpen, setIsManualOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState('');
  const [timerNotes, setTimerNotes] = useState('');
  const [manualEntry, setManualEntry] = useState({ project_id: '', start_time: '', end_time: '', notes: '', manual_reason: '', is_billable: true });
  const [elapsed, setElapsed] = useState('00:00:00');

  useEffect(() => {
    if (!activeTimer) { setElapsed('00:00:00'); return; }
    const interval = setInterval(() => {
      const secs = differenceInSeconds(new Date(), new Date(activeTimer.start_time));
      const h = Math.floor(secs / 3600).toString().padStart(2, '0');
      const m = Math.floor((secs % 3600) / 60).toString().padStart(2, '0');
      const s = (secs % 60).toString().padStart(2, '0');
      setElapsed(`${h}:${m}:${s}`);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeTimer]);

  const handleStart = () => {
    startTimer.mutate({ project_id: selectedProject, notes: timerNotes }, {
      onSuccess: () => { setIsStartOpen(false); setSelectedProject(''); setTimerNotes(''); },
    });
  };

  const handleManual = () => {
    createManualEntry.mutate(manualEntry, {
      onSuccess: () => { setIsManualOpen(false); setManualEntry({ project_id: '', start_time: '', end_time: '', notes: '', manual_reason: '', is_billable: true }); },
    });
  };

  return (
    <MainLayout>
      <div className="space-y-5">
        {/* Page header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="page-header">Time Tracking</h1>
            <p className="page-subtitle">Track time across projects and tasks</p>
          </div>
          <div className="flex gap-2">
            <Dialog open={isManualOpen} onOpenChange={setIsManualOpen}>
              <DialogTrigger asChild><Button variant="outline" size="sm"><Plus className="h-3.5 w-3.5 mr-1" />Manual Entry</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Manual Time Entry</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div><Label>Project *</Label>
                    <Select value={manualEntry.project_id} onValueChange={v => setManualEntry({ ...manualEntry, project_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                      <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.project_name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Start *</Label><Input type="datetime-local" value={manualEntry.start_time} onChange={e => setManualEntry({ ...manualEntry, start_time: e.target.value })} /></div>
                    <div><Label>End *</Label><Input type="datetime-local" value={manualEntry.end_time} onChange={e => setManualEntry({ ...manualEntry, end_time: e.target.value })} /></div>
                  </div>
                  <div><Label>Notes</Label><Textarea value={manualEntry.notes} onChange={e => setManualEntry({ ...manualEntry, notes: e.target.value })} /></div>
                  <div><Label>Reason (if &gt; 8h)</Label><Input value={manualEntry.manual_reason} onChange={e => setManualEntry({ ...manualEntry, manual_reason: e.target.value })} /></div>
                  <Button onClick={handleManual} disabled={!manualEntry.project_id || !manualEntry.start_time || !manualEntry.end_time} className="w-full">Add Entry</Button>
                </div>
              </DialogContent>
            </Dialog>

            {activeTimer ? (
              <Button variant="destructive" size="sm" onClick={() => stopTimer.mutate(activeTimer.id)}><Square className="h-3.5 w-3.5 mr-1" />Stop</Button>
            ) : (
              <Dialog open={isStartOpen} onOpenChange={setIsStartOpen}>
                <DialogTrigger asChild><Button size="sm"><Play className="h-3.5 w-3.5 mr-1" />Start Timer</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Start Timer</DialogTitle></DialogHeader>
                  <div className="space-y-4">
                    <div><Label>Project *</Label>
                      <Select value={selectedProject} onValueChange={setSelectedProject}>
                        <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                        <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.project_name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div><Label>Notes</Label><Input value={timerNotes} onChange={e => setTimerNotes(e.target.value)} /></div>
                    <Button onClick={handleStart} disabled={!selectedProject} className="w-full">Start</Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        {/* Active Timer - floating compact bar */}
        {activeTimer && (
          <div className="bg-card border border-primary/30 rounded-lg px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-2.5 w-2.5 rounded-full bg-destructive animate-pulse" />
              <div>
                <p className="text-sm font-medium">{activeTimer.project?.project_name}</p>
                {activeTimer.task?.title && <p className="text-[11px] text-muted-foreground">{activeTimer.task.title}</p>}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xl font-mono font-bold tabular-nums text-foreground">{elapsed}</span>
              <Button variant="destructive" size="sm" onClick={() => stopTimer.mutate(activeTimer.id)}>
                <Square className="h-3.5 w-3.5 mr-1" />Stop
              </Button>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { icon: Clock, label: 'Total Hours', value: `${stats.totalHours}h`, className: '' },
            { icon: TrendingUp, label: 'Billable', value: `${stats.billableHours}h`, className: 'text-primary' },
            { icon: Timer, label: 'Non-Billable', value: `${stats.nonBillableHours}h`, className: 'text-warning' },
            { icon: TrendingUp, label: 'Utilization', value: `${stats.utilizationPercent}%`, className: 'text-success' },
          ].map(s => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="bg-card border rounded-lg p-3 flex items-center gap-3">
                <Icon className={cn('h-5 w-5', s.className || 'text-muted-foreground')} />
                <div>
                  <p className={cn('text-lg font-bold tabular-nums', s.className)}>{s.value}</p>
                  <p className="text-[10px] text-muted-foreground">{s.label}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Time Entries */}
        <div className="bg-card border rounded-lg">
          <div className="px-4 py-3 border-b border-border/50">
            <h3 className="text-sm font-semibold">Recent Entries</h3>
          </div>
          <div className="p-2">
            {isLoading ? (
              <p className="text-center py-8 text-sm text-muted-foreground">Loading...</p>
            ) : timeEntries.length === 0 ? (
              <EmptyState icon={Clock} title="No time entries yet" description="Start tracking time to see entries here." />
            ) : (
              <div className="space-y-1">
                {timeEntries.map(entry => (
                  <div key={entry.id} className="flex items-center justify-between px-3 py-2.5 rounded-md hover:bg-muted/40 transition-colors">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground">{entry.project?.project_name}</p>
                        {entry.task?.title && <span className="text-[11px] text-muted-foreground">• {entry.task.title}</span>}
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {format(new Date(entry.start_time), 'MMM d, h:mm a')}
                        {entry.end_time && ` — ${format(new Date(entry.end_time), 'h:mm a')}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {entry.is_manual && <Badge variant="outline" className="text-[10px]">Manual</Badge>}
                      <Badge variant={entry.is_billable ? 'default' : 'secondary'} className="text-[10px]">
                        {entry.is_billable ? 'Billable' : 'Non-bill'}
                      </Badge>
                      <span className="text-xs font-mono tabular-nums min-w-[60px] text-right text-muted-foreground">
                        {entry.duration_minutes
                          ? `${Math.floor(entry.duration_minutes / 60)}h ${entry.duration_minutes % 60}m`
                          : '⏱ Running'}
                      </span>
                      {entry.is_running && <div className="h-2 w-2 rounded-full bg-destructive animate-pulse" />}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default TimeTracking;
