import { useState, useEffect } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Play, Square, Plus, Clock, TrendingUp, Timer } from 'lucide-react';
import { format, differenceInSeconds } from 'date-fns';

const TimeTracking = () => {
  const { user } = useAuth();
  const { timeEntries, isLoading, activeTimer, startTimer, stopTimer, createManualEntry, stats } = useTimeEntries({ userId: user?.id });
  const { projects } = useProjects({ status: ['active'] });

  const [isStartOpen, setIsStartOpen] = useState(false);
  const [isManualOpen, setIsManualOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState('');
  const [timerNotes, setTimerNotes] = useState('');
  const [manualEntry, setManualEntry] = useState({ project_id: '', start_time: '', end_time: '', notes: '', manual_reason: '', is_billable: true });

  // Live elapsed time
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
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Time Tracking</h1>
            <p className="text-muted-foreground">Track time across projects and tasks</p>
          </div>
          <div className="flex gap-2">
            <Dialog open={isManualOpen} onOpenChange={setIsManualOpen}>
              <DialogTrigger asChild><Button variant="outline"><Plus className="h-4 w-4 mr-2" /> Manual Entry</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Manual Time Entry</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div><Label>Project *</Label>
                    <Select value={manualEntry.project_id} onValueChange={v => setManualEntry({ ...manualEntry, project_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                      <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.project_name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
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
              <Button variant="destructive" onClick={() => stopTimer.mutate(activeTimer.id)}><Square className="h-4 w-4 mr-2" /> Stop Timer</Button>
            ) : (
              <Dialog open={isStartOpen} onOpenChange={setIsStartOpen}>
                <DialogTrigger asChild><Button><Play className="h-4 w-4 mr-2" /> Start Timer</Button></DialogTrigger>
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

        {/* Active Timer Card */}
        {activeTimer && (
          <Card className="border-primary bg-primary/5">
            <CardContent className="pt-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-4 w-4 rounded-full bg-red-500 animate-pulse" />
                <div>
                  <p className="font-semibold">{activeTimer.project?.project_name}</p>
                  {activeTimer.task?.title && <p className="text-sm text-muted-foreground">{activeTimer.task.title}</p>}
                </div>
              </div>
              <div className="text-3xl font-mono font-bold">{elapsed}</div>
            </CardContent>
          </Card>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card><CardContent className="pt-4 flex items-center gap-3"><Clock className="h-8 w-8 text-muted-foreground" /><div><div className="text-2xl font-bold">{stats.totalHours}h</div><p className="text-muted-foreground text-sm">Total Hours</p></div></CardContent></Card>
          <Card><CardContent className="pt-4 flex items-center gap-3"><TrendingUp className="h-8 w-8 text-blue-500" /><div><div className="text-2xl font-bold text-blue-500">{stats.billableHours}h</div><p className="text-muted-foreground text-sm">Billable</p></div></CardContent></Card>
          <Card><CardContent className="pt-4 flex items-center gap-3"><Timer className="h-8 w-8 text-yellow-500" /><div><div className="text-2xl font-bold text-yellow-500">{stats.nonBillableHours}h</div><p className="text-muted-foreground text-sm">Non-Billable</p></div></CardContent></Card>
          <Card><CardContent className="pt-4 flex items-center gap-3"><TrendingUp className="h-8 w-8 text-green-500" /><div><div className="text-2xl font-bold text-green-500">{stats.utilizationPercent}%</div><p className="text-muted-foreground text-sm">Utilization</p></div></CardContent></Card>
        </div>

        {/* Time Entries List */}
        <Card>
          <CardHeader><CardTitle>Recent Time Entries</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : timeEntries.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No time entries yet. Start tracking!</div>
            ) : (
              <div className="space-y-2">
                {timeEntries.map(entry => (
                  <div key={entry.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm">{entry.project?.project_name}</p>
                        {entry.task?.title && <span className="text-xs text-muted-foreground">• {entry.task.title}</span>}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(entry.start_time), 'MMM d, h:mm a')}
                        {entry.end_time && ` — ${format(new Date(entry.end_time), 'h:mm a')}`}
                      </p>
                      {entry.notes && <p className="text-xs text-muted-foreground mt-1">{entry.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      {entry.is_manual && <Badge variant="outline" className="text-xs">Manual</Badge>}
                      <Badge variant={entry.is_billable ? 'default' : 'secondary'} className="text-xs">
                        {entry.is_billable ? 'Billable' : 'Non-billable'}
                      </Badge>
                      <Badge variant={
                        (entry as any).approval_status === 'approved' ? 'default' :
                        (entry as any).approval_status === 'rejected' ? 'destructive' : 'secondary'
                      } className="text-xs">
                        {(entry as any).approval_status || 'pending'}
                      </Badge>
                      <span className="text-sm font-mono font-medium min-w-[60px] text-right">
                        {entry.duration_minutes
                          ? `${Math.floor(entry.duration_minutes / 60)}h ${entry.duration_minutes % 60}m`
                          : '⏱ Running'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
};

export default TimeTracking;
