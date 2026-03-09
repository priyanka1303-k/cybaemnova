import { useState, useEffect, useMemo } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTimeEntries } from '@/hooks/useTimeEntries';
import { useProjects } from '@/hooks/useProjects';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/contexts/AuthContext';
import { EmptyState } from '@/components/common/EmptyState';
import { Play, Square, Plus, Clock, TrendingUp, Timer, CalendarDays, Users, BarChart3, Filter } from 'lucide-react';
import { format, differenceInSeconds, startOfWeek, endOfWeek, isWithinInterval, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

const TimeTracking = () => {
  const { user, role } = useAuth();
  const [selectedUserId, setSelectedUserId] = useState<string | undefined>(undefined);
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'all'>('all');
  const isAdmin = role === 'admin' || role === 'tenant_admin' || role === 'branch_manager';

  const effectiveUserId = isAdmin ? selectedUserId : user?.id;
  const { timeEntries, isLoading, activeTimer, startTimer, stopTimer, createManualEntry, stats } = useTimeEntries({ userId: effectiveUserId });
  const { projects } = useProjects({ status: ['active'] });
  const { activeUsers } = useUsers();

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

  const filteredEntries = useMemo(() => {
    if (dateRange === 'all') return timeEntries;
    const now = new Date();
    if (dateRange === 'today') {
      const today = now.toISOString().split('T')[0];
      return timeEntries.filter(e => e.entry_date === today);
    }
    const weekStart = startOfWeek(now, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
    return timeEntries.filter(e => {
      const d = parseISO(e.entry_date);
      return isWithinInterval(d, { start: weekStart, end: weekEnd });
    });
  }, [timeEntries, dateRange]);

  // Daily summary for week view
  const dailySummary = useMemo(() => {
    const map: Record<string, { total: number; billable: number; count: number }> = {};
    filteredEntries.forEach(e => {
      if (!map[e.entry_date]) map[e.entry_date] = { total: 0, billable: 0, count: 0 };
      map[e.entry_date].total += e.duration_minutes || 0;
      if (e.is_billable) map[e.entry_date].billable += e.duration_minutes || 0;
      map[e.entry_date].count += 1;
    });
    return Object.entries(map).sort(([a], [b]) => b.localeCompare(a)).map(([date, data]) => ({
      date, ...data,
      totalHours: Math.round(data.total / 60 * 10) / 10,
      billableHours: Math.round(data.billable / 60 * 10) / 10,
    }));
  }, [filteredEntries]);

  // User summary for admin
  const userSummary = useMemo(() => {
    const map: Record<string, { name: string; total: number; billable: number; entries: number }> = {};
    timeEntries.forEach(e => {
      if (!map[e.user_id]) map[e.user_id] = { name: e.user?.full_name || 'Unknown', total: 0, billable: 0, entries: 0 };
      map[e.user_id].total += e.duration_minutes || 0;
      if (e.is_billable) map[e.user_id].billable += e.duration_minutes || 0;
      map[e.user_id].entries += 1;
    });
    return Object.entries(map).sort(([, a], [, b]) => b.total - a.total).map(([id, data]) => ({
      userId: id, ...data,
      totalHours: Math.round(data.total / 60 * 10) / 10,
      billableHours: Math.round(data.billable / 60 * 10) / 10,
    }));
  }, [timeEntries]);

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

  const statCards = [
    { label: 'Total Hours', value: `${stats.totalHours}h`, icon: Clock, color: 'text-foreground' },
    { label: 'Billable', value: `${stats.billableHours}h`, icon: TrendingUp, color: 'text-primary' },
    { label: 'Non-Billable', value: `${stats.nonBillableHours}h`, icon: Timer, color: 'text-yellow-600 dark:text-yellow-400' },
    { label: 'Utilization', value: `${stats.utilizationPercent}%`, icon: BarChart3, color: 'text-green-600 dark:text-green-400' },
  ];

  return (
    <MainLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="page-header">Time Tracking</h1>
            <p className="page-subtitle">Track, manage, and report time across projects and tasks</p>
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

        {/* Active Timer */}
        {activeTimer && (
          <div className="bg-card border border-destructive/20 rounded-lg px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-3 w-3 rounded-full bg-destructive animate-pulse" />
              <div>
                <p className="text-sm font-medium">{activeTimer.project?.project_name}</p>
                {activeTimer.task?.title && <p className="text-[11px] text-muted-foreground">{activeTimer.task.title}</p>}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-2xl font-mono font-bold tabular-nums text-foreground">{elapsed}</span>
              <Button variant="destructive" size="sm" onClick={() => stopTimer.mutate(activeTimer.id)}>
                <Square className="h-3.5 w-3.5 mr-1" />Stop
              </Button>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {statCards.map(s => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                <div className="p-2 rounded-md bg-muted/50">
                  <Icon className={cn('h-4 w-4', s.color)} />
                </div>
                <div>
                  <p className={cn('text-xl font-bold tabular-nums leading-none', s.color)}>{s.value}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{s.label}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="entries" className="w-full">
          <div className="flex items-center justify-between">
            <TabsList className="bg-muted/50">
              <TabsTrigger value="entries" className="gap-1.5"><Clock className="h-3.5 w-3.5" /> Entries</TabsTrigger>
              <TabsTrigger value="daily" className="gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> Daily Report</TabsTrigger>
              {isAdmin && <TabsTrigger value="team" className="gap-1.5"><Users className="h-3.5 w-3.5" /> Team Overview</TabsTrigger>}
            </TabsList>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <Select value={selectedUserId || 'all'} onValueChange={v => setSelectedUserId(v === 'all' ? undefined : v)}>
                  <SelectTrigger className="h-8 w-[180px] text-xs"><SelectValue placeholder="All Users" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Users</SelectItem>
                    {activeUsers.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
              <div className="flex border rounded-md bg-muted/30">
                {(['today', 'week', 'all'] as const).map(r => (
                  <Button key={r} variant={dateRange === r ? 'default' : 'ghost'} size="xs" onClick={() => setDateRange(r)} className="capitalize">
                    {r === 'all' ? 'All' : r === 'week' ? 'This Week' : 'Today'}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Entries Tab */}
          <TabsContent value="entries" className="mt-4">
            <div className="bg-card border rounded-lg">
              <div className="px-4 py-3 border-b border-border/50 flex items-center justify-between">
                <h3 className="text-sm font-semibold">Time Entries</h3>
                <span className="text-xs text-muted-foreground">{filteredEntries.length} entries</span>
              </div>
              {isLoading ? (
                <div className="flex items-center justify-center py-16"><div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
              ) : filteredEntries.length === 0 ? (
                <EmptyState icon={Clock} title="No time entries" description="Start tracking time or add a manual entry." />
              ) : (
                <div className="divide-y divide-border/50">
                  {filteredEntries.map(entry => (
                    <div key={entry.id} className="flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">{entry.project?.project_name}</p>
                          {entry.task?.title && <span className="text-[11px] text-muted-foreground">• {entry.task.title}</span>}
                          {entry.user?.full_name && isAdmin && <span className="text-[11px] text-muted-foreground">• {entry.user.full_name}</span>}
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          {format(new Date(entry.start_time), 'MMM d, h:mm a')}
                          {entry.end_time && ` — ${format(new Date(entry.end_time), 'h:mm a')}`}
                        </p>
                        {entry.notes && <p className="text-[10px] text-muted-foreground mt-0.5 truncate max-w-md">{entry.notes}</p>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {entry.is_manual && <Badge variant="outline" className="text-[9px]">Manual</Badge>}
                        <Badge variant={entry.is_billable ? 'default' : 'secondary'} className="text-[9px]">
                          {entry.is_billable ? 'Billable' : 'Non-bill'}
                        </Badge>
                        <Badge variant={
                          entry.approval_status === 'approved' ? 'default' :
                          entry.approval_status === 'rejected' ? 'destructive' : 'secondary'
                        } className="text-[9px] capitalize">
                          {entry.approval_status}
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
          </TabsContent>

          {/* Daily Report Tab */}
          <TabsContent value="daily" className="mt-4">
            <div className="bg-card border rounded-lg">
              <div className="px-4 py-3 border-b border-border/50">
                <h3 className="text-sm font-semibold">Daily Summary</h3>
              </div>
              {dailySummary.length === 0 ? (
                <EmptyState icon={CalendarDays} title="No data" description="No entries found for the selected period." />
              ) : (
                <div className="divide-y divide-border/50">
                  {dailySummary.map(day => (
                    <div key={day.date} className="flex items-center justify-between px-4 py-3">
                      <div>
                        <p className="text-sm font-medium">{format(parseISO(day.date), 'EEEE, MMM d, yyyy')}</p>
                        <p className="text-[11px] text-muted-foreground">{day.count} entries</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-bold tabular-nums">{day.totalHours}h</p>
                          <p className="text-[10px] text-muted-foreground">Total</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold tabular-nums text-primary">{day.billableHours}h</p>
                          <p className="text-[10px] text-muted-foreground">Billable</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Team Overview Tab (Admin) */}
          {isAdmin && (
            <TabsContent value="team" className="mt-4">
              <div className="bg-card border rounded-lg">
                <div className="px-4 py-3 border-b border-border/50">
                  <h3 className="text-sm font-semibold">Team Productivity</h3>
                </div>
                {userSummary.length === 0 ? (
                  <EmptyState icon={Users} title="No team data" description="No time entries found for team members." />
                ) : (
                  <div className="divide-y divide-border/50">
                    {userSummary.map(u => (
                      <div key={u.userId} className="flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors cursor-pointer"
                        onClick={() => setSelectedUserId(u.userId)}>
                        <div>
                          <p className="text-sm font-medium">{u.name}</p>
                          <p className="text-[11px] text-muted-foreground">{u.entries} entries</p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-sm font-bold tabular-nums">{u.totalHours}h</p>
                            <p className="text-[10px] text-muted-foreground">Total</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold tabular-nums text-primary">{u.billableHours}h</p>
                            <p className="text-[10px] text-muted-foreground">Billable</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold tabular-nums text-green-600 dark:text-green-400">
                              {u.total > 0 ? Math.round(u.billable / u.total * 100) : 0}%
                            </p>
                            <p className="text-[10px] text-muted-foreground">Utilization</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default TimeTracking;
