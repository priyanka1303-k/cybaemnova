import React, { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { HRActivity } from '@/hooks/useHRActivities';
import { useTimeEntries } from '@/hooks/useTimeEntries';
import { useAuth } from '@/contexts/AuthContext';
import {
  Clock, Users, Briefcase, TrendingUp, AlertTriangle, CheckCircle2,
  Timer, Download, FileSpreadsheet, FileText, Search, Calendar, User,
  Filter, BarChart3,
} from 'lucide-react';
import { format, parseISO, startOfWeek, endOfWeek, isWithinInterval, subDays } from 'date-fns';
import { cn } from '@/lib/utils';

interface HRTimeTrackingSummaryProps {
  activities: HRActivity[];
  members: { id: string; full_name: string }[];
}

const getInitials = (name?: string) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

const formatTime = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const escapeCSV = (val: string) => {
  if (val.includes(',') || val.includes('"') || val.includes('\n')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
};

const downloadFile = (content: string, filename: string, type: string) => {
  const blob = new Blob(['\uFEFF' + content], { type: `${type};charset=utf-8;` });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
};

const HRTimeTrackingSummary: React.FC<HRTimeTrackingSummaryProps> = ({ activities, members }) => {
  const { role, user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [dateRange, setDateRange] = useState('all');
  const [userFilter, setUserFilter] = useState('all');
  const [jobFilter, setJobFilter] = useState('all');
  const [search, setSearch] = useState('');

  const isManager = role === 'admin' || role === 'tenant_admin' || role === 'founder' || role === 'hr_executive' || role === 'branch_manager';

  // Fetch HR time entries from the centralized time_entries table
  const { timeEntries: hrTimeEntries = [], isLoading: entriesLoading } = useTimeEntries({ moduleType: 'hr' });

  // Build HR-specific time logs from activities
  const activityTimeLogs = useMemo(() => {
    return activities.map(a => ({
      id: a.id,
      taskTitle: a.title,
      jobOpening: a.job_opening?.title || '',
      jobOpeningId: a.job_opening_id || '',
      assignedUser: a.assigned_user?.full_name || 'Unassigned',
      assignedUserId: a.assigned_to || '',
      timeSpentMinutes: a.time_spent_minutes || 0,
      status: a.status,
      priority: a.priority,
      activityType: a.activity_type,
      createdAt: a.created_at,
      dueDate: a.due_date,
      slaHours: a.sla_hours,
      slaBreach: (() => {
        if (a.status === 'completed') return a.sla_breached;
        if (!a.created_at || !a.sla_hours) return false;
        return new Date() > new Date(new Date(a.created_at).getTime() + a.sla_hours * 3600000);
      })(),
    }));
  }, [activities]);

  // Filter logs
  const filteredLogs = useMemo(() => {
    let result = activityTimeLogs;
    if (userFilter !== 'all') result = result.filter(l => l.assignedUserId === userFilter);
    if (jobFilter !== 'all') result = result.filter(l => l.jobOpeningId === jobFilter);
    if (dateRange !== 'all') {
      const now = new Date();
      const rangeStart = dateRange === '7d' ? subDays(now, 7) : dateRange === '30d' ? subDays(now, 30) : startOfWeek(now);
      result = result.filter(l => new Date(l.createdAt) >= rangeStart);
    }
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(l =>
        l.taskTitle.toLowerCase().includes(s) ||
        l.assignedUser.toLowerCase().includes(s) ||
        l.jobOpening.toLowerCase().includes(s)
      );
    }
    return result;
  }, [activityTimeLogs, userFilter, jobFilter, dateRange, search]);

  // Aggregations
  const totalMinutes = filteredLogs.reduce((s, l) => s + l.timeSpentMinutes, 0);
  const completedCount = filteredLogs.filter(l => l.status === 'completed').length;
  const overdueCount = filteredLogs.filter(l => l.slaBreach && l.status !== 'completed').length;
  const uniqueUsers = [...new Set(filteredLogs.map(l => l.assignedUserId).filter(Boolean))];

  // User-wise summary
  const userSummary = useMemo(() => {
    const map: Record<string, { name: string; totalMins: number; taskCount: number; completed: number; overdue: number }> = {};
    filteredLogs.forEach(l => {
      const uid = l.assignedUserId || 'unassigned';
      if (!map[uid]) map[uid] = { name: l.assignedUser, totalMins: 0, taskCount: 0, completed: 0, overdue: 0 };
      map[uid].totalMins += l.timeSpentMinutes;
      map[uid].taskCount += 1;
      if (l.status === 'completed') map[uid].completed += 1;
      if (l.slaBreach && l.status !== 'completed') map[uid].overdue += 1;
    });
    return Object.entries(map).sort((a, b) => b[1].totalMins - a[1].totalMins);
  }, [filteredLogs]);

  // Job-wise summary
  const jobSummary = useMemo(() => {
    const map: Record<string, { name: string; totalMins: number; taskCount: number; completed: number }> = {};
    filteredLogs.forEach(l => {
      const jid = l.jobOpeningId || 'none';
      if (!map[jid]) map[jid] = { name: l.jobOpening || 'No Job Opening', totalMins: 0, taskCount: 0, completed: 0 };
      map[jid].totalMins += l.timeSpentMinutes;
      map[jid].taskCount += 1;
      if (l.status === 'completed') map[jid].completed += 1;
    });
    return Object.entries(map).sort((a, b) => b[1].totalMins - a[1].totalMins);
  }, [filteredLogs]);

  // Unique job openings for filter
  const uniqueJobs = useMemo(() => {
    const jobs: { id: string; title: string }[] = [];
    const seen = new Set<string>();
    activities.forEach(a => {
      if (a.job_opening_id && a.job_opening?.title && !seen.has(a.job_opening_id)) {
        seen.add(a.job_opening_id);
        jobs.push({ id: a.job_opening_id, title: a.job_opening.title });
      }
    });
    return jobs;
  }, [activities]);

  const maxUserMins = userSummary.length > 0 ? Math.max(...userSummary.map(([, s]) => s.totalMins), 1) : 1;

  // Export
  const handleExport = (type: 'csv' | 'excel') => {
    const headers = ['Task', 'User', 'Job Opening', 'Type', 'Status', 'Priority', 'Time Logged', 'SLA Hours', 'SLA Status', 'Created Date'];
    const rows = filteredLogs.map(l => [
      l.taskTitle,
      l.assignedUser,
      l.jobOpening || '-',
      l.activityType,
      l.status,
      l.priority,
      formatTime(l.timeSpentMinutes),
      String(l.slaHours || 0),
      l.slaBreach ? 'Breached' : 'OK',
      l.createdAt ? format(new Date(l.createdAt), 'yyyy-MM-dd') : '',
    ]);

    if (type === 'csv') {
      const csv = [headers.join(','), ...rows.map(r => r.map(escapeCSV).join(','))].join('\n');
      downloadFile(csv, `hr-time-tracking-${format(new Date(), 'yyyy-MM-dd')}.csv`, 'text/csv');
    } else {
      const tsv = [headers.join('\t'), ...rows.map(r => r.join('\t'))].join('\n');
      downloadFile(tsv, `hr-time-tracking-${format(new Date(), 'yyyy-MM-dd')}.xlsx`, 'application/vnd.ms-excel');
    }
  };

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border border-border/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-primary/10 text-primary"><Clock className="w-5 h-5" /></div>
            <div>
              <p className="text-2xl font-bold text-foreground">{formatTime(totalMinutes)}</p>
              <p className="text-xs text-muted-foreground">Total Hours Logged</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-border/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600"><Users className="w-5 h-5" /></div>
            <div>
              <p className="text-2xl font-bold text-foreground">{uniqueUsers.length}</p>
              <p className="text-xs text-muted-foreground">Active Members</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-border/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-green-100 dark:bg-green-900/30 text-green-600"><CheckCircle2 className="w-5 h-5" /></div>
            <div>
              <p className="text-2xl font-bold text-foreground">{completedCount}/{filteredLogs.length}</p>
              <p className="text-xs text-muted-foreground">Tasks Completed</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-border/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-destructive/10 text-destructive"><AlertTriangle className="w-5 h-5" /></div>
            <div>
              <p className="text-2xl font-bold text-foreground">{overdueCount}</p>
              <p className="text-xs text-muted-foreground">SLA Overdue</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters & Export Toolbar */}
      <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center justify-between">
        <div className="flex gap-2 flex-wrap flex-1">
          <div className="relative sm:max-w-[200px] w-full">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-9 text-xs" />
          </div>
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-32 h-9 text-xs"><Calendar className="w-3 h-3 mr-1" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Time</SelectItem>
              <SelectItem value="7d">Last 7 Days</SelectItem>
              <SelectItem value="30d">Last 30 Days</SelectItem>
              <SelectItem value="week">This Week</SelectItem>
            </SelectContent>
          </Select>
          {isManager && (
            <Select value={userFilter} onValueChange={setUserFilter}>
              <SelectTrigger className="w-40 h-9 text-xs"><User className="w-3 h-3 mr-1" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                {members.map(m => <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <Select value={jobFilter} onValueChange={setJobFilter}>
            <SelectTrigger className="w-40 h-9 text-xs"><Briefcase className="w-3 h-3 mr-1" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Openings</SelectItem>
              {uniqueJobs.map(j => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-1.5">
          <Button variant="outline" size="sm" className="h-9 text-xs" onClick={() => handleExport('csv')}>
            <FileText className="w-3.5 h-3.5 mr-1" />CSV
          </Button>
          <Button variant="outline" size="sm" className="h-9 text-xs" onClick={() => handleExport('excel')}>
            <FileSpreadsheet className="w-3.5 h-3.5 mr-1" />Excel
          </Button>
        </div>
      </div>

      {/* Tabbed Content */}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="overview" className="text-xs"><BarChart3 className="w-3.5 h-3.5 mr-1" />User Summary</TabsTrigger>
          <TabsTrigger value="jobs" className="text-xs"><Briefcase className="w-3.5 h-3.5 mr-1" />By Job Opening</TabsTrigger>
          <TabsTrigger value="logs" className="text-xs"><Timer className="w-3.5 h-3.5 mr-1" />Task Log</TabsTrigger>
        </TabsList>

        {/* User Summary Tab */}
        <TabsContent value="overview" className="mt-3 space-y-2">
          {userSummary.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No data available yet.</p>
          ) : userSummary.map(([uid, stat]) => (
            <Card key={uid} className="border border-border/50">
              <CardContent className="p-3">
                <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">{getInitials(stat.name)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-semibold text-foreground">{stat.name}</span>
                      <span className="text-sm font-bold tabular-nums text-foreground">{formatTime(stat.totalMins)}</span>
                    </div>
                    <Progress value={(stat.totalMins / maxUserMins) * 100} className="h-1.5 mb-1.5" />
                    <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
                      <span>{stat.taskCount} tasks</span>
                      <span className="text-green-600">{stat.completed} done</span>
                      {stat.overdue > 0 && <span className="text-destructive font-medium">{stat.overdue} overdue</span>}
                      <span>Avg: {stat.taskCount > 0 ? formatTime(Math.round(stat.totalMins / stat.taskCount)) : '0m'}/task</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Job Opening Tab */}
        <TabsContent value="jobs" className="mt-3 space-y-2">
          {jobSummary.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No data available yet.</p>
          ) : jobSummary.map(([jid, stat]) => (
            <Card key={jid} className="border border-border/50">
              <CardContent className="p-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10"><Briefcase className="w-4 h-4 text-primary" /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-semibold text-foreground truncate">{stat.name}</span>
                      <span className="text-sm font-bold tabular-nums text-foreground">{formatTime(stat.totalMins)}</span>
                    </div>
                    <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
                      <span>{stat.taskCount} tasks</span>
                      <span className="text-green-600">{stat.completed} completed</span>
                      <span>Completion: {stat.taskCount > 0 ? Math.round((stat.completed / stat.taskCount) * 100) : 0}%</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Detailed Task Log Tab */}
        <TabsContent value="logs" className="mt-3">
          <Card className="border border-border/50">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Task</TableHead>
                      <TableHead className="text-xs">User</TableHead>
                      <TableHead className="text-xs">Job Opening</TableHead>
                      <TableHead className="text-xs">Type</TableHead>
                      <TableHead className="text-xs">Time Logged</TableHead>
                      <TableHead className="text-xs">Status</TableHead>
                      <TableHead className="text-xs">Priority</TableHead>
                      <TableHead className="text-xs">SLA</TableHead>
                      <TableHead className="text-xs">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLogs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center text-muted-foreground text-sm py-8">
                          No time tracking data found
                        </TableCell>
                      </TableRow>
                    ) : filteredLogs.map(log => (
                      <TableRow key={log.id}>
                        <TableCell className="text-xs font-medium max-w-[200px] truncate">{log.taskTitle}</TableCell>
                        <TableCell className="text-xs">
                          <div className="flex items-center gap-1.5">
                            <Avatar className="h-5 w-5">
                              <AvatarFallback className="text-[8px] bg-primary/10 text-primary">{getInitials(log.assignedUser)}</AvatarFallback>
                            </Avatar>
                            <span className="truncate max-w-[100px]">{log.assignedUser}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-primary truncate max-w-[120px]">{log.jobOpening || '-'}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px]">{log.activityType}</Badge></TableCell>
                        <TableCell className="text-xs font-mono tabular-nums font-semibold">{formatTime(log.timeSpentMinutes)}</TableCell>
                        <TableCell>
                          <Badge className={cn('text-[10px] px-1.5 py-0', getStatusColor(log.status))}>
                            {getStatusLabel(log.status)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={cn('text-[10px] px-1.5 py-0', getPriorityColor(log.priority))}>
                            {log.priority}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {log.slaBreach ? (
                            <Badge className="text-[10px] bg-destructive/10 text-destructive"><AlertTriangle className="w-2.5 h-2.5 mr-0.5" />Breach</Badge>
                          ) : (
                            <span className="text-[10px] text-green-600">OK</span>
                          )}
                        </TableCell>
                        <TableCell className="text-[11px] text-muted-foreground whitespace-nowrap">
                          {log.createdAt ? format(new Date(log.createdAt), 'dd MMM yyyy') : '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

const getStatusColor = (status: string) => {
  const map: Record<string, string> = {
    backlog: 'bg-slate-100 text-slate-700 dark:bg-slate-800/40 dark:text-slate-300',
    pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
    in_progress: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
    review: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
    completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
    on_hold: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300',
  };
  return map[status] || 'bg-muted text-muted-foreground';
};

const getStatusLabel = (status: string) => {
  const map: Record<string, string> = {
    backlog: 'Backlog', pending: 'To Do', in_progress: 'In Progress',
    review: 'Review', completed: 'Done', on_hold: 'On Hold',
  };
  return map[status] || status;
};

const getPriorityColor = (priority: string) => {
  const map: Record<string, string> = {
    low: 'bg-muted text-muted-foreground',
    medium: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
    high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
    urgent: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  };
  return map[priority] || 'bg-muted text-muted-foreground';
};

export default HRTimeTrackingSummary;
