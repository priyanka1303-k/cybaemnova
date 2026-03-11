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
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useTimeEntries, TimeEntry, ModuleType } from '@/hooks/useTimeEntries';
import { useProjects } from '@/hooks/useProjects';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/contexts/AuthContext';
import { EmptyState } from '@/components/common/EmptyState';
import { exportTimeTrackingCSV, exportTimeTrackingExcel } from '@/utils/timeTrackingExport';
import TimesheetView from '@/components/time-tracking/TimesheetView';
import ProductivityDashboard from '@/components/time-tracking/ProductivityDashboard';
import TimeApprovals from '@/components/time-tracking/TimeApprovals';
import TimeAnalytics from '@/components/time-tracking/TimeAnalytics';
import {
  Play, Square, Plus, Clock, TrendingUp, Timer, CalendarDays, Users,
  BarChart3, Filter, Download, FileSpreadsheet, FileText, Briefcase,
  FolderKanban, User, Building2, Search, Shield, Zap, CalendarCheck, PieChart,
} from 'lucide-react';
import { format, differenceInSeconds, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

const MODULE_OPTIONS: { value: string; label: string; icon: any }[] = [
  { value: 'delivery', label: 'Delivery', icon: FolderKanban },
  { value: 'sales', label: 'Sales', icon: TrendingUp },
  { value: 'hr', label: 'HR', icon: Users },
  { value: 'general', label: 'General', icon: Briefcase },
];

const MODULE_COLORS: Record<string, string> = {
  delivery: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  sales: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  hr: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  general: 'bg-muted text-muted-foreground',
};

const getInitials = (name?: string) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

const formatDuration = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const TimeTracking = () => {
  const { user, role } = useAuth();
  const [selectedUserId, setSelectedUserId] = useState<string | undefined>(undefined);
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month' | 'all'>('all');
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const isAdmin = role === 'admin' || role === 'tenant_admin' || role === 'branch_manager' || role === 'founder' || role === 'delivery_manager';

  const effectiveUserId = isAdmin ? selectedUserId : user?.id;
  const { timeEntries, isLoading, activeTimer, startTimer, stopTimer, createManualEntry, approveEntry, stats } = useTimeEntries({
    userId: effectiveUserId,
    moduleType: moduleFilter !== 'all' ? moduleFilter : undefined,
  });
  const { projects } = useProjects({ status: ['active'] });
  const { activeUsers } = useUsers();

  const [isStartOpen, setIsStartOpen] = useState(false);
  const [isManualOpen, setIsManualOpen] = useState(false);
  const [elapsed, setElapsed] = useState('00:00:00');

  // Start timer form
  const [timerForm, setTimerForm] = useState({
    project_id: '', notes: '', module_type: 'delivery', related_record_name: '', department: '',
  });

  // Manual entry form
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

  // Filter entries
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
        e.user?.full_name?.toLowerCase().includes(q) ||
        e.notes?.toLowerCase().includes(q) ||
        e.related_record_name?.toLowerCase().includes(q)
      );
    }
    return result;
  }, [timeEntries, dateRange, searchQuery]);

  // Aggregations
  const todayMinutes = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return timeEntries.filter(e => e.entry_date === today).reduce((s, e) => s + (e.duration_minutes || 0), 0);
  }, [timeEntries]);

  const dailySummary = useMemo(() => {
    const map: Record<string, { total: number; billable: number; count: number }> = {};
    filteredEntries.forEach(e => {
      if (!map[e.entry_date]) map[e.entry_date] = { total: 0, billable: 0, count: 0 };
      map[e.entry_date].total += e.duration_minutes || 0;
      if (e.is_billable) map[e.entry_date].billable += e.duration_minutes || 0;
      map[e.entry_date].count += 1;
    });
    return Object.entries(map).sort(([a], [b]) => b.localeCompare(a)).map(([date, data]) => ({ date, ...data }));
  }, [filteredEntries]);

  const userSummary = useMemo(() => {
    const map: Record<string, { name: string; total: number; billable: number; entries: number }> = {};
    filteredEntries.forEach(e => {
      if (!map[e.user_id]) map[e.user_id] = { name: e.user?.full_name || 'Unknown', total: 0, billable: 0, entries: 0 };
      map[e.user_id].total += e.duration_minutes || 0;
      if (e.is_billable) map[e.user_id].billable += e.duration_minutes || 0;
      map[e.user_id].entries += 1;
    });
    return Object.entries(map).sort(([, a], [, b]) => b.total - a.total);
  }, [filteredEntries]);

  const projectSummary = useMemo(() => {
    const map: Record<string, { name: string; total: number; billable: number; entries: number }> = {};
    filteredEntries.forEach(e => {
      const key = e.project_id || 'no-project';
      const name = e.project?.project_name || e.related_record_name || 'No Project';
      if (!map[key]) map[key] = { name, total: 0, billable: 0, entries: 0 };
      map[key].total += e.duration_minutes || 0;
      if (e.is_billable) map[key].billable += e.duration_minutes || 0;
      map[key].entries += 1;
    });
    return Object.entries(map).sort(([, a], [, b]) => b.total - a.total);
  }, [filteredEntries]);

  const moduleSummary = useMemo(() => {
    const map: Record<string, number> = {};
    filteredEntries.forEach(e => {
      const mod = (e.module_type as string) || 'delivery';
      map[mod] = (map[mod] || 0) + (e.duration_minutes || 0);
    });
    return Object.entries(map).sort(([, a], [, b]) => b - a);
  }, [filteredEntries]);

  const departmentSummary = useMemo(() => {
    const map: Record<string, { total: number; billable: number; entries: number; users: Set<string> }> = {};
    filteredEntries.forEach(e => {
      const dept = (e.department as string) || (e.module_type as string) || 'General';
      if (!map[dept]) map[dept] = { total: 0, billable: 0, entries: 0, users: new Set() };
      map[dept].total += e.duration_minutes || 0;
      if (e.is_billable) map[dept].billable += e.duration_minutes || 0;
      map[dept].entries += 1;
      map[dept].users.add(e.user_id);
    });
    return Object.entries(map).sort(([, a], [, b]) => b.total - a.total);
  }, [filteredEntries]);

  const totalFiltered = filteredEntries.reduce((s, e) => s + (e.duration_minutes || 0), 0);
  const maxUserMins = userSummary.length > 0 ? Math.max(...userSummary.map(([, s]) => s.total), 1) : 1;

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
            <h1 className="page-header">Master Time Tracker</h1>
            <p className="page-subtitle">Centralized time tracking across Sales, Delivery, HR & all departments</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            {/* Export */}
            <Select onValueChange={v => {
              if (v === 'csv') exportTimeTrackingCSV(filteredEntries);
              if (v === 'excel') exportTimeTrackingExcel(filteredEntries);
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
                    <Input value={manualForm.related_record_name} onChange={e => setManualForm(p => ({ ...p, related_record_name: e.target.value }))} className="h-9 text-xs mt-1" placeholder="e.g. Lead: Acme Corp, HR Task: Screening" />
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

        {/* Active Timer */}
        {activeTimer && (
          <div className="bg-card border-2 border-destructive/30 rounded-lg px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-3 w-3 rounded-full bg-destructive animate-pulse" />
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold">{activeTimer.project?.project_name || (activeTimer as any).related_record_name || 'Timer Running'}</p>
                  {(activeTimer as any).module_type && (
                    <Badge className={cn('text-[9px]', MODULE_COLORS[(activeTimer as any).module_type] || MODULE_COLORS.general)}>
                      {(activeTimer as any).module_type}
                    </Badge>
                  )}
                </div>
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
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
          {[
            { label: 'Today', value: formatDuration(todayMinutes), icon: CalendarDays, color: 'text-foreground' },
            { label: 'Total Hours', value: `${stats.totalHours}h`, icon: Clock, color: 'text-foreground' },
            { label: 'Billable', value: `${stats.billableHours}h`, icon: TrendingUp, color: 'text-primary' },
            { label: 'Non-Billable', value: `${stats.nonBillableHours}h`, icon: Timer, color: 'text-amber-600 dark:text-amber-400' },
            { label: 'Utilization', value: `${stats.utilizationPercent}%`, icon: BarChart3, color: 'text-green-600 dark:text-green-400' },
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
            <SelectTrigger className="h-9 w-[130px] text-xs"><Building2 className="w-3 h-3 mr-1" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Modules</SelectItem>
              {MODULE_OPTIONS.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
            </SelectContent>
          </Select>
          {isAdmin && (
            <Select value={selectedUserId || 'all'} onValueChange={v => setSelectedUserId(v === 'all' ? undefined : v)}>
              <SelectTrigger className="h-9 w-[170px] text-xs"><User className="w-3 h-3 mr-1" /><SelectValue placeholder="All Users" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                {activeUsers.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <div className="flex border rounded-md bg-muted/30 overflow-hidden">
            {(['today', 'week', 'month', 'all'] as const).map(r => (
              <Button key={r} variant={dateRange === r ? 'default' : 'ghost'} size="sm" onClick={() => setDateRange(r)}
                className="h-9 px-3 rounded-none text-xs capitalize">
                {r === 'all' ? 'All' : r === 'week' ? 'Week' : r === 'month' ? 'Month' : 'Today'}
              </Button>
            ))}
          </div>
        </div>

        {/* Module distribution bar */}
        {moduleSummary.length > 0 && totalFiltered > 0 && (
          <div className="space-y-1.5">
            <div className="flex h-2 rounded-full overflow-hidden bg-muted">
              {moduleSummary.map(([mod, mins]) => {
                const pct = (mins / totalFiltered) * 100;
                const colors: Record<string, string> = { delivery: 'bg-blue-500', sales: 'bg-green-500', hr: 'bg-purple-500', general: 'bg-muted-foreground' };
                return <div key={mod} className={cn('h-full', colors[mod] || colors.general)} style={{ width: `${pct}%` }} />;
              })}
            </div>
            <div className="flex gap-4 text-[10px] text-muted-foreground">
              {moduleSummary.map(([mod, mins]) => (
                <span key={mod} className="flex items-center gap-1 capitalize">
                  <span className={cn('w-2 h-2 rounded-full', { delivery: 'bg-blue-500', sales: 'bg-green-500', hr: 'bg-purple-500', general: 'bg-muted-foreground' }[mod] || 'bg-muted-foreground')} />
                  {mod}: {formatDuration(mins)} ({Math.round((mins / totalFiltered) * 100)}%)
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Tabs */}
        <Tabs defaultValue="entries" className="w-full">
          <TabsList className="bg-muted/50 flex-wrap h-auto gap-0.5 p-1">
            <TabsTrigger value="entries" className="gap-1.5 text-xs"><Clock className="h-3.5 w-3.5" />Entries</TabsTrigger>
            <TabsTrigger value="timesheet" className="gap-1.5 text-xs"><CalendarCheck className="h-3.5 w-3.5" />Timesheet</TabsTrigger>
            <TabsTrigger value="daily" className="gap-1.5 text-xs"><CalendarDays className="h-3.5 w-3.5" />Daily</TabsTrigger>
            {isAdmin && <TabsTrigger value="team" className="gap-1.5 text-xs"><Users className="h-3.5 w-3.5" />Team</TabsTrigger>}
            <TabsTrigger value="projects" className="gap-1.5 text-xs"><FolderKanban className="h-3.5 w-3.5" />Projects</TabsTrigger>
            {isAdmin && <TabsTrigger value="departments" className="gap-1.5 text-xs"><Building2 className="h-3.5 w-3.5" />Departments</TabsTrigger>}
            <TabsTrigger value="productivity" className="gap-1.5 text-xs"><Zap className="h-3.5 w-3.5" />Productivity</TabsTrigger>
            <TabsTrigger value="analytics" className="gap-1.5 text-xs"><PieChart className="h-3.5 w-3.5" />Analytics</TabsTrigger>
            {isAdmin && <TabsTrigger value="approvals" className="gap-1.5 text-xs"><Shield className="h-3.5 w-3.5" />Approvals</TabsTrigger>}
          </TabsList>
          <TabsContent value="entries" className="mt-3">
            <div className="bg-card border rounded-lg">
              <div className="px-4 py-2.5 border-b border-border/50 flex items-center justify-between">
                <h3 className="text-xs font-semibold">Time Entries</h3>
                <span className="text-[10px] text-muted-foreground">{filteredEntries.length} entries · {formatDuration(totalFiltered)}</span>
              </div>
              {isLoading ? (
                <div className="flex items-center justify-center py-16"><div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
              ) : filteredEntries.length === 0 ? (
                <EmptyState icon={Clock} title="No time entries" description="Start tracking time or add a manual entry." />
              ) : (
                <div className="divide-y divide-border/50">
                  {filteredEntries.map(entry => (
                    <div key={entry.id} className="flex items-center justify-between px-4 py-2.5 hover:bg-muted/30 transition-colors">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <Badge className={cn('text-[9px] px-1.5 py-0', MODULE_COLORS[(entry as any).module_type || 'delivery'])}>
                            {(entry as any).module_type || 'delivery'}
                          </Badge>
                          <p className="text-xs font-medium truncate">{entry.project?.project_name || (entry as any).related_record_name || 'No Record'}</p>
                          {entry.task?.title && <span className="text-[10px] text-muted-foreground">· {entry.task.title}</span>}
                          {entry.user?.full_name && isAdmin && <span className="text-[10px] text-muted-foreground">· {entry.user.full_name}</span>}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <p className="text-[10px] text-muted-foreground">
                            {format(new Date(entry.start_time), 'MMM d, h:mm a')}
                            {entry.end_time && ` — ${format(new Date(entry.end_time), 'h:mm a')}`}
                          </p>
                          {entry.notes && <p className="text-[10px] text-muted-foreground truncate max-w-xs">· {entry.notes}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {entry.is_manual && <Badge variant="outline" className="text-[9px]">Manual</Badge>}
                        <Badge variant={entry.is_billable ? 'default' : 'secondary'} className="text-[9px]">
                          {entry.is_billable ? 'Billable' : 'Non-bill'}
                        </Badge>
                        <span className="text-xs font-mono tabular-nums min-w-[55px] text-right text-muted-foreground">
                          {entry.duration_minutes ? formatDuration(entry.duration_minutes) : '⏱ Running'}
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
          <TabsContent value="daily" className="mt-3">
            <div className="bg-card border rounded-lg">
              <div className="px-4 py-2.5 border-b border-border/50">
                <h3 className="text-xs font-semibold">Daily Summary</h3>
              </div>
              {dailySummary.length === 0 ? (
                <EmptyState icon={CalendarDays} title="No data" description="No entries for the selected period." />
              ) : (
                <div className="divide-y divide-border/50">
                  {dailySummary.map(day => (
                    <div key={day.date} className="flex items-center justify-between px-4 py-3">
                      <div>
                        <p className="text-sm font-medium">{format(parseISO(day.date), 'EEEE, MMM d, yyyy')}</p>
                        <p className="text-[10px] text-muted-foreground">{day.count} entries</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-bold tabular-nums">{formatDuration(day.total)}</p>
                          <p className="text-[10px] text-muted-foreground">Total</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold tabular-nums text-primary">{formatDuration(day.billable)}</p>
                          <p className="text-[10px] text-muted-foreground">Billable</p>
                        </div>
                        <div className="w-20">
                          <Progress value={day.total > 0 ? (day.billable / day.total) * 100 : 0} className="h-1.5" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Team Overview Tab */}
          {isAdmin && (
            <TabsContent value="team" className="mt-3">
              <div className="space-y-2">
                {userSummary.length === 0 ? (
                  <Card className="border border-border/50"><CardContent className="p-12 text-center text-muted-foreground text-sm">No team data for selected filters.</CardContent></Card>
                ) : (
                  userSummary.map(([userId, stat]) => (
                    <Card key={userId} className="border border-border/50 cursor-pointer hover:border-primary/30 transition-colors"
                      onClick={() => setSelectedUserId(userId)}>
                      <CardContent className="p-3">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">{getInitials(stat.name)}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-semibold">{stat.name}</span>
                              <span className="text-sm font-bold tabular-nums">{formatDuration(stat.total)}</span>
                            </div>
                            <Progress value={(stat.total / maxUserMins) * 100} className="h-1.5 mb-1" />
                            <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                              <span>{stat.entries} entries</span>
                              <span className="text-primary">{formatDuration(stat.billable)} billable</span>
                              <span className="text-green-600 dark:text-green-400">{stat.total > 0 ? Math.round(stat.billable / stat.total * 100) : 0}% util</span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>
          )}

          {/* Projects Tab */}
          <TabsContent value="projects" className="mt-3">
            <div className="space-y-2">
              {projectSummary.length === 0 ? (
                <Card className="border border-border/50"><CardContent className="p-12 text-center text-muted-foreground text-sm">No project data for selected filters.</CardContent></Card>
              ) : (
                projectSummary.map(([pid, stat]) => {
                  const maxProjMins = Math.max(...projectSummary.map(([, s]) => s.total), 1);
                  return (
                    <Card key={pid} className="border border-border/50">
                      <CardContent className="p-3">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-primary/10"><FolderKanban className="w-4 h-4 text-primary" /></div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-semibold truncate">{stat.name}</span>
                              <span className="text-sm font-bold tabular-nums">{formatDuration(stat.total)}</span>
                            </div>
                            <Progress value={(stat.total / maxProjMins) * 100} className="h-1.5 mb-1" />
                            <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                              <span>{stat.entries} entries</span>
                              <span className="text-primary">{formatDuration(stat.billable)} billable</span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </TabsContent>
          {/* Departments Tab */}
          {isAdmin && (
            <TabsContent value="departments" className="mt-3">
              <div className="space-y-2">
                {departmentSummary.length === 0 ? (
                  <Card className="border border-border/50"><CardContent className="p-12 text-center text-muted-foreground text-sm">No department data for selected filters.</CardContent></Card>
                ) : (
                  departmentSummary.map(([dept, stat]) => {
                    const maxDeptMins = Math.max(...departmentSummary.map(([, s]) => s.total), 1);
                    return (
                      <Card key={dept} className="border border-border/50">
                        <CardContent className="p-3">
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-accent/50"><Building2 className="w-4 h-4 text-accent-foreground" /></div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-sm font-semibold capitalize truncate">{dept}</span>
                                <span className="text-sm font-bold tabular-nums">{formatDuration(stat.total)}</span>
                              </div>
                              <Progress value={(stat.total / maxDeptMins) * 100} className="h-1.5 mb-1" />
                              <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                                <span>{stat.users.size} members</span>
                                <span>{stat.entries} entries</span>
                                <span className="text-primary">{formatDuration(stat.billable)} billable</span>
                                <span className="text-green-600 dark:text-green-400">{stat.total > 0 ? Math.round(stat.billable / stat.total * 100) : 0}% util</span>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </div>
            </TabsContent>
          )}

          {/* Timesheet Tab */}
          <TabsContent value="timesheet" className="mt-3">
            <TimesheetView entries={filteredEntries} />
          </TabsContent>

          {/* Productivity Tab */}
          <TabsContent value="productivity" className="mt-3">
            <ProductivityDashboard entries={filteredEntries} isAdmin={isAdmin} />
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="mt-3">
            <TimeAnalytics entries={filteredEntries} isAdmin={isAdmin} />
          </TabsContent>

          {/* Approvals Tab */}
          {isAdmin && (
            <TabsContent value="approvals" className="mt-3">
              <TimeApprovals entries={filteredEntries} approveEntry={approveEntry} isAdmin={isAdmin} />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default TimeTracking;
