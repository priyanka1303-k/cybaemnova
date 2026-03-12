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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useTimeEntries, TimeEntry } from '@/hooks/useTimeEntries';
import { useProjects } from '@/hooks/useProjects';
import { useAuth } from '@/contexts/AuthContext';
import { EmptyState } from '@/components/common/EmptyState';
import { exportTimeTrackingCSV, exportTimeTrackingExcel } from '@/utils/timeTrackingExport';
import {
  Play, Square, Plus, Clock, TrendingUp, Timer, CalendarDays,
  BarChart3, Download, FileSpreadsheet, FileText, Briefcase,
  FolderKanban, Users, Building2, Search, PieChart,
} from 'lucide-react';
import { format, differenceInSeconds, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isWithinInterval, parseISO, subDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';
import { PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';

const MODULE_OPTIONS: { value: string; label: string; icon: any }[] = [
  { value: 'delivery', label: 'Delivery', icon: FolderKanban },
  { value: 'sales', label: 'Sales', icon: TrendingUp },
  { value: 'hr', label: 'HR', icon: Users },
  { value: 'purchase', label: 'Purchase', icon: Briefcase },
  { value: 'general', label: 'General', icon: Briefcase },
];

const MODULE_COLORS_MAP: Record<string, string> = {
  delivery: 'hsl(210, 80%, 55%)',
  sales: 'hsl(145, 65%, 42%)',
  hr: 'hsl(270, 60%, 55%)',
  purchase: 'hsl(30, 80%, 55%)',
  general: 'hsl(0, 0%, 55%)',
};

const MODULE_BADGE_CLASSES: Record<string, string> = {
  delivery: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  sales: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  hr: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  purchase: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  general: 'bg-muted text-muted-foreground',
};

const formatDuration = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const formatHours = (mins: number) => (mins / 60).toFixed(1);

const getEntryRoute = (e: TimeEntry): string | null => {
  if (e.task_id) return `/tasks/${e.task_id}`;
  if (e.project_id) return `/projects/${e.project_id}`;
  const mod = (e.module_type as string) || '';
  if (mod === 'hr') return '/hr/activities';
  if (mod === 'purchase') return '/purchase/tasks';
  if (mod === 'sales') return '/leads';
  return null;
};

const MyTimeTracker = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month' | 'all'>('week');
  const [searchQuery, setSearchQuery] = useState('');

  const { timeEntries, isLoading, activeTimer, startTimer, stopTimer, createManualEntry, stats } = useTimeEntries({
    userId: user?.id,
    moduleType: moduleFilter !== 'all' ? moduleFilter : undefined,
  });

  const { projects } = useProjects({ status: ['active'] });
  const [isStartOpen, setIsStartOpen] = useState(false);
  const [isManualOpen, setIsManualOpen] = useState(false);
  const [elapsed, setElapsed] = useState('00:00:00');

  const [timerForm, setTimerForm] = useState({
    project_id: '', notes: '', module_type: 'delivery', related_record_name: '', department: '',
  });

  const [manualForm, setManualForm] = useState({
    project_id: '', start_time: '', end_time: '', notes: '', manual_reason: '',
    is_billable: true, module_type: 'delivery', related_record_name: '', department: '',
  });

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

  // Filtered entries
  const filteredEntries = useMemo(() => {
    let result = timeEntries;
    const now = new Date();
    if (dateRange === 'today') {
      const today = now.toISOString().split('T')[0];
      result = result.filter(e => e.entry_date === today);
    } else if (dateRange === 'week') {
      const ws = startOfWeek(now, { weekStartsOn: 1 });
      const we = endOfWeek(now, { weekStartsOn: 1 });
      result = result.filter(e => isWithinInterval(parseISO(e.entry_date), { start: ws, end: we }));
    } else if (dateRange === 'month') {
      const ms = startOfMonth(now);
      const me = endOfMonth(now);
      result = result.filter(e => isWithinInterval(parseISO(e.entry_date), { start: ms, end: me }));
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(e =>
        e.project?.project_name?.toLowerCase().includes(q) ||
        e.task?.title?.toLowerCase().includes(q) ||
        e.notes?.toLowerCase().includes(q) ||
        e.related_record_name?.toLowerCase().includes(q)
      );
    }
    return result;
  }, [timeEntries, dateRange, searchQuery]);

  // Summary calculations
  const todayMins = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return timeEntries.filter(e => e.entry_date === today).reduce((s, e) => s + (e.duration_minutes || 0), 0);
  }, [timeEntries]);

  const weekMins = useMemo(() => {
    const now = new Date();
    const ws = startOfWeek(now, { weekStartsOn: 1 });
    const we = endOfWeek(now, { weekStartsOn: 1 });
    return timeEntries.filter(e => isWithinInterval(parseISO(e.entry_date), { start: ws, end: we }))
      .reduce((s, e) => s + (e.duration_minutes || 0), 0);
  }, [timeEntries]);

  const monthMins = useMemo(() => {
    const now = new Date();
    const ms = startOfMonth(now);
    const me = endOfMonth(now);
    return timeEntries.filter(e => isWithinInterval(parseISO(e.entry_date), { start: ms, end: me }))
      .reduce((s, e) => s + (e.duration_minutes || 0), 0);
  }, [timeEntries]);

  // Module breakdown
  const moduleBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    filteredEntries.forEach(e => {
      const mod = (e.module_type as string) || 'general';
      map[mod] = (map[mod] || 0) + (e.duration_minutes || 0);
    });
    return Object.entries(map).map(([name, value]) => ({
      name: MODULE_OPTIONS.find(m => m.value === name)?.label || name,
      value,
      color: MODULE_COLORS_MAP[name] || MODULE_COLORS_MAP.general,
    })).sort((a, b) => b.value - a.value);
  }, [filteredEntries]);

  // Daily chart data (last 7 days)
  const dailyChart = useMemo(() => {
    const days: { date: string; label: string; minutes: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = subDays(new Date(), i);
      const dateStr = format(d, 'yyyy-MM-dd');
      const mins = timeEntries.filter(e => e.entry_date === dateStr).reduce((s, e) => s + (e.duration_minutes || 0), 0);
      days.push({ date: dateStr, label: format(d, 'EEE'), minutes: mins });
    }
    return days;
  }, [timeEntries]);

  const totalFiltered = filteredEntries.reduce((s, e) => s + (e.duration_minutes || 0), 0);

  const handleStart = () => {
    startTimer.mutate({
      project_id: timerForm.project_id || undefined,
      notes: timerForm.notes,
      module_type: timerForm.module_type,
      related_record_name: timerForm.related_record_name || undefined,
      department: timerForm.department || undefined,
    }, {
      onSuccess: () => {
        setIsStartOpen(false);
        setTimerForm({ project_id: '', notes: '', module_type: 'delivery', related_record_name: '', department: '' });
      },
    });
  };

  const handleManual = () => {
    createManualEntry.mutate({
      project_id: manualForm.project_id || undefined,
      start_time: manualForm.start_time,
      end_time: manualForm.end_time,
      notes: manualForm.notes,
      manual_reason: manualForm.manual_reason,
      is_billable: manualForm.is_billable,
      module_type: manualForm.module_type,
      related_record_name: manualForm.related_record_name || undefined,
      department: manualForm.department || undefined,
    }, {
      onSuccess: () => {
        setIsManualOpen(false);
        setManualForm({ project_id: '', start_time: '', end_time: '', notes: '', manual_reason: '', is_billable: true, module_type: 'delivery', related_record_name: '', department: '' });
      },
    });
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
          <div>
            <h1 className="page-header">My Time Tracker</h1>
            <p className="page-subtitle">Track and manage your time across all modules</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Select onValueChange={v => {
              if (v === 'csv') exportTimeTrackingCSV(filteredEntries, `my-time-${format(new Date(), 'yyyy-MM-dd')}.csv`);
              if (v === 'excel') exportTimeTrackingExcel(filteredEntries, `my-time-${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
            }}>
              <SelectTrigger className="h-9 w-[130px] text-xs">
                <Download className="w-3.5 h-3.5 mr-1" /><SelectValue placeholder="Export" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="csv"><span className="flex items-center gap-1"><FileText className="w-3 h-3" />CSV</span></SelectItem>
                <SelectItem value="excel"><span className="flex items-center gap-1"><FileSpreadsheet className="w-3 h-3" />Excel</span></SelectItem>
              </SelectContent>
            </Select>

            <Dialog open={isManualOpen} onOpenChange={setIsManualOpen}>
              <DialogTrigger asChild><Button variant="outline" size="sm" className="h-9 text-xs"><Plus className="h-3.5 w-3.5 mr-1" />Manual Entry</Button></DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader><DialogTitle>Manual Time Entry</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label className="text-xs">Module *</Label>
                      <Select value={manualForm.module_type} onValueChange={v => setManualForm(p => ({ ...p, module_type: v }))}>
                        <SelectTrigger className="h-9 text-xs mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>{MODULE_OPTIONS.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div><Label className="text-xs">Department</Label>
                      <Input value={manualForm.department} onChange={e => setManualForm(p => ({ ...p, department: e.target.value }))} className="h-9 text-xs mt-1" placeholder="e.g. Engineering" />
                    </div>
                  </div>
                  <div><Label className="text-xs">Project</Label>
                    <Select value={manualForm.project_id} onValueChange={v => setManualForm(p => ({ ...p, project_id: v }))}>
                      <SelectTrigger className="h-9 text-xs mt-1"><SelectValue placeholder="Select project (optional)" /></SelectTrigger>
                      <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.project_name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label className="text-xs">Related Record</Label>
                    <Input value={manualForm.related_record_name} onChange={e => setManualForm(p => ({ ...p, related_record_name: e.target.value }))} className="h-9 text-xs mt-1" placeholder="e.g. Lead: Acme Corp, Task: Setup" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label className="text-xs">Start *</Label><Input type="datetime-local" value={manualForm.start_time} onChange={e => setManualForm(p => ({ ...p, start_time: e.target.value }))} className="h-9 text-xs mt-1" /></div>
                    <div><Label className="text-xs">End *</Label><Input type="datetime-local" value={manualForm.end_time} onChange={e => setManualForm(p => ({ ...p, end_time: e.target.value }))} className="h-9 text-xs mt-1" /></div>
                  </div>
                  <div><Label className="text-xs">Notes</Label><Textarea value={manualForm.notes} onChange={e => setManualForm(p => ({ ...p, notes: e.target.value }))} className="text-xs mt-1" rows={2} /></div>
                  <div><Label className="text-xs">Reason (if &gt; 8h)</Label><Input value={manualForm.manual_reason} onChange={e => setManualForm(p => ({ ...p, manual_reason: e.target.value }))} className="h-9 text-xs mt-1" /></div>
                  <Button onClick={handleManual} disabled={!manualForm.start_time || !manualForm.end_time} className="w-full h-9 text-xs">Add Entry</Button>
                </div>
              </DialogContent>
            </Dialog>

            {activeTimer ? (
              <Button variant="destructive" size="sm" className="h-9 text-xs" onClick={() => stopTimer.mutate(activeTimer.id)}>
                <Square className="h-3.5 w-3.5 mr-1" />Stop
              </Button>
            ) : (
              <Dialog open={isStartOpen} onOpenChange={setIsStartOpen}>
                <DialogTrigger asChild><Button size="sm" className="h-9 text-xs"><Play className="h-3.5 w-3.5 mr-1" />Start Timer</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Start Timer</DialogTitle></DialogHeader>
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div><Label className="text-xs">Module *</Label>
                        <Select value={timerForm.module_type} onValueChange={v => setTimerForm(p => ({ ...p, module_type: v }))}>
                          <SelectTrigger className="h-9 text-xs mt-1"><SelectValue /></SelectTrigger>
                          <SelectContent>{MODULE_OPTIONS.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div><Label className="text-xs">Department</Label>
                        <Input value={timerForm.department} onChange={e => setTimerForm(p => ({ ...p, department: e.target.value }))} className="h-9 text-xs mt-1" placeholder="Optional" />
                      </div>
                    </div>
                    <div><Label className="text-xs">Project</Label>
                      <Select value={timerForm.project_id} onValueChange={v => setTimerForm(p => ({ ...p, project_id: v }))}>
                        <SelectTrigger className="h-9 text-xs mt-1"><SelectValue placeholder="Select project (optional)" /></SelectTrigger>
                        <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.project_name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div><Label className="text-xs">Related Record</Label>
                      <Input value={timerForm.related_record_name} onChange={e => setTimerForm(p => ({ ...p, related_record_name: e.target.value }))} className="h-9 text-xs mt-1" placeholder="e.g. Lead name, HR Task name" />
                    </div>
                    <div><Label className="text-xs">Notes</Label><Input value={timerForm.notes} onChange={e => setTimerForm(p => ({ ...p, notes: e.target.value }))} className="h-9 text-xs mt-1" /></div>
                    <Button onClick={handleStart} className="w-full h-9 text-xs">Start</Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        {/* Active Timer Banner */}
        {activeTimer && (
          <div className="bg-card border-2 border-destructive/30 rounded-lg px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-3 w-3 rounded-full bg-destructive animate-pulse" />
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold">{activeTimer.project?.project_name || (activeTimer as any).related_record_name || 'Timer Running'}</p>
                  {(activeTimer as any).module_type && (
                    <Badge className={cn('text-[9px]', MODULE_BADGE_CLASSES[(activeTimer as any).module_type] || MODULE_BADGE_CLASSES.general)}>
                      {(activeTimer as any).module_type}
                    </Badge>
                  )}
                </div>
                {activeTimer.notes && <p className="text-[11px] text-muted-foreground">{activeTimer.notes}</p>}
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

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
          {[
            { label: 'Today', value: formatDuration(todayMins), icon: CalendarDays, color: 'text-foreground' },
            { label: 'This Week', value: `${formatHours(weekMins)}h`, icon: Clock, color: 'text-primary' },
            { label: 'This Month', value: `${formatHours(monthMins)}h`, icon: TrendingUp, color: 'text-foreground' },
            { label: 'Billable', value: `${stats.billableHours}h`, icon: BarChart3, color: 'text-primary' },
            { label: 'Utilization', value: `${stats.utilizationPercent}%`, icon: PieChart, color: 'text-foreground' },
          ].map(s => (
            <div key={s.label} className="flex items-center gap-2.5 p-3 rounded-lg border border-border/50 bg-card">
              <div className="p-2 rounded-md bg-muted/50"><s.icon className={cn('h-4 w-4', s.color)} /></div>
              <div>
                <p className={cn('text-lg font-bold tabular-nums leading-none', s.color)}>{s.value}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search entries..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-8 h-9 text-xs" />
          </div>
          <Select value={moduleFilter} onValueChange={setModuleFilter}>
            <SelectTrigger className="h-9 w-[140px] text-xs"><Building2 className="w-3 h-3 mr-1" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Modules</SelectItem>
              {MODULE_OPTIONS.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="flex border rounded-md bg-muted/30 overflow-hidden">
            {(['today', 'week', 'month', 'all'] as const).map(r => (
              <Button key={r} variant={dateRange === r ? 'default' : 'ghost'} size="sm" onClick={() => setDateRange(r)}
                className="h-9 px-3 rounded-none text-xs capitalize">
                {r === 'all' ? 'All' : r === 'week' ? 'Week' : r === 'month' ? 'Month' : 'Today'}
              </Button>
            ))}
          </div>
          <Badge variant="outline" className="text-xs ml-auto">
            {filteredEntries.length} entries · {formatDuration(totalFiltered)}
          </Badge>
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="entries" className="space-y-3">
          <TabsList className="bg-muted/50 flex-wrap h-auto gap-0.5 p-1">
            <TabsTrigger value="entries" className="gap-1.5 text-xs"><Clock className="h-3.5 w-3.5" />Entries</TabsTrigger>
            <TabsTrigger value="dashboard" className="gap-1.5 text-xs"><BarChart3 className="h-3.5 w-3.5" />Dashboard</TabsTrigger>
          </TabsList>

          {/* Entries Tab */}
          <TabsContent value="entries" className="mt-3">
            {isLoading ? (
              <EmptyState icon={Clock} title="Loading..." description="Fetching your time entries" />
            ) : filteredEntries.length === 0 ? (
              <EmptyState icon={Clock} title="No time entries" description="Start a timer or add a manual entry to get started." />
            ) : (
              <Card>
                <CardContent className="p-0">
                  <ScrollArea className="max-h-[500px]">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Module</TableHead>
                          <TableHead>Project / Record</TableHead>
                          <TableHead>Start</TableHead>
                          <TableHead>End</TableHead>
                          <TableHead>Duration</TableHead>
                          <TableHead>Notes</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredEntries.map(e => {
                          const route = getEntryRoute(e);
                          return (
                          <TableRow key={e.id} className={route ? 'cursor-pointer hover:bg-muted/50' : ''} onClick={() => route && navigate(route)}>
                            <TableCell className="text-xs">{format(parseISO(e.entry_date), 'dd MMM yyyy')}</TableCell>
                            <TableCell>
                              <Badge className={cn('text-[9px]', MODULE_BADGE_CLASSES[(e.module_type as string) || 'general'] || MODULE_BADGE_CLASSES.general)}>
                                {(e.module_type as string) || 'general'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs font-medium max-w-[200px] truncate">
                              {e.project?.project_name || e.related_record_name || e.task?.title || '—'}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">{format(new Date(e.start_time), 'HH:mm')}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {e.end_time ? format(new Date(e.end_time), 'HH:mm') : (
                                <Badge variant="outline" className="text-[9px] text-destructive border-destructive/30">Running</Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-xs font-medium tabular-nums">
                              {e.duration_minutes ? formatDuration(e.duration_minutes) : '—'}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground max-w-[150px] truncate">{e.notes || '—'}</TableCell>
                            <TableCell>
                              <Badge variant={e.approval_status === 'approved' ? 'default' : e.approval_status === 'rejected' ? 'destructive' : 'secondary'} className="text-[9px]">
                                {e.approval_status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="mt-3">
            <div className="grid md:grid-cols-2 gap-4">
              {/* Daily Bar Chart */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Last 7 Days</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={dailyChart}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} className="fill-muted-foreground" />
                      <YAxis tick={{ fontSize: 11 }} className="fill-muted-foreground" tickFormatter={v => `${(v / 60).toFixed(0)}h`} />
                      <Tooltip
                        formatter={(value: number) => [formatDuration(value), 'Time']}
                        contentStyle={{ fontSize: 12, background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                      />
                      <Bar dataKey="minutes" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Module Pie Chart */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Time by Module</CardTitle>
                </CardHeader>
                <CardContent>
                  {moduleBreakdown.length === 0 ? (
                    <div className="flex items-center justify-center h-[220px] text-sm text-muted-foreground">No data</div>
                  ) : (
                    <div className="flex items-center gap-4">
                      <ResponsiveContainer width="50%" height={220}>
                        <RechartsPie>
                          <Pie data={moduleBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} strokeWidth={2}>
                            {moduleBreakdown.map((entry, i) => (
                              <Cell key={i} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value: number) => formatDuration(value)} contentStyle={{ fontSize: 12, background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }} />
                        </RechartsPie>
                      </ResponsiveContainer>
                      <div className="space-y-2">
                        {moduleBreakdown.map(m => (
                          <div key={m.name} className="flex items-center gap-2 text-xs">
                            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: m.color }} />
                            <span className="text-muted-foreground">{m.name}</span>
                            <span className="font-medium ml-auto">{formatDuration(m.value)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default MyTimeTracker;
