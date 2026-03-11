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
import { PurchaseActivity } from '@/hooks/usePurchaseActivities';
import { useTimeEntries } from '@/hooks/useTimeEntries';
import { useAuth } from '@/contexts/AuthContext';
import {
  Clock, Users, AlertTriangle, CheckCircle2,
  Timer, FileText, FileSpreadsheet, Search, Calendar, User,
  BarChart3, ShoppingCart,
} from 'lucide-react';
import { format, subDays, startOfWeek } from 'date-fns';
import { cn } from '@/lib/utils';

interface Props {
  activities: PurchaseActivity[];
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

const downloadFile = (content: string, filename: string, type: string) => {
  const blob = new Blob(['\uFEFF' + content], { type: `${type};charset=utf-8;` });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
};

const escapeCSV = (val: string) => {
  if (val.includes(',') || val.includes('"') || val.includes('\n')) return `"${val.replace(/"/g, '""')}"`;
  return val;
};

const PurchaseTimeTrackingSummary: React.FC<Props> = ({ activities, members }) => {
  const { role } = useAuth();
  const [tab, setTab] = useState('overview');
  const [dateRange, setDateRange] = useState('all');
  const [userFilter, setUserFilter] = useState('all');
  const [search, setSearch] = useState('');

  const isManager = role === 'admin' || role === 'tenant_admin' || role === 'founder' || role === 'purchase_manager';

  const { timeEntries: purchaseTimeEntries = [] } = useTimeEntries({ moduleType: 'purchase' });

  const activityTimeLogs = useMemo(() => {
    return activities.map(a => ({
      id: a.id,
      taskTitle: a.title,
      assignedUser: a.assigned_user?.full_name || 'Unassigned',
      assignedUserId: a.assigned_to || '',
      timeSpentMinutes: a.time_spent_minutes || 0,
      status: a.status,
      priority: a.priority,
      activityType: a.activity_type,
      createdAt: a.created_at,
      dueDate: a.due_date,
      slaHours: a.sla_hours,
      purchaseRequest: a.purchase_request?.item_name || '',
      vendor: a.vendor?.vendor_name || '',
      slaBreach: (() => {
        if (a.status === 'completed') return a.sla_breached;
        if (!a.created_at || !a.sla_hours) return false;
        return new Date() > new Date(new Date(a.created_at).getTime() + a.sla_hours * 3600000);
      })(),
    }));
  }, [activities]);

  const filteredLogs = useMemo(() => {
    let result = activityTimeLogs;
    if (userFilter !== 'all') result = result.filter(l => l.assignedUserId === userFilter);
    if (dateRange !== 'all') {
      const now = new Date();
      const rangeStart = dateRange === '7d' ? subDays(now, 7) : dateRange === '30d' ? subDays(now, 30) : startOfWeek(now);
      result = result.filter(l => new Date(l.createdAt) >= rangeStart);
    }
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(l => l.taskTitle.toLowerCase().includes(s) || l.assignedUser.toLowerCase().includes(s));
    }
    return result;
  }, [activityTimeLogs, userFilter, dateRange, search]);

  const totalMinutes = filteredLogs.reduce((s, l) => s + l.timeSpentMinutes, 0);
  const completedCount = filteredLogs.filter(l => l.status === 'completed').length;
  const overdueCount = filteredLogs.filter(l => l.slaBreach && l.status !== 'completed').length;
  const uniqueUsers = [...new Set(filteredLogs.map(l => l.assignedUserId).filter(Boolean))];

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

  const maxUserMins = userSummary.length > 0 ? Math.max(...userSummary.map(([, s]) => s.totalMins), 1) : 1;

  const handleExport = (type: 'csv' | 'excel') => {
    const headers = ['Task', 'User', 'Type', 'Status', 'Priority', 'Time Logged', 'SLA Hours', 'SLA Status', 'Vendor', 'Date'];
    const rows = filteredLogs.map(l => [
      l.taskTitle, l.assignedUser, l.activityType, l.status, l.priority,
      formatTime(l.timeSpentMinutes), String(l.slaHours || 0),
      l.slaBreach ? 'Breached' : 'OK', l.vendor || '-',
      l.createdAt ? format(new Date(l.createdAt), 'yyyy-MM-dd') : '',
    ]);
    if (type === 'csv') {
      const csv = [headers.join(','), ...rows.map(r => r.map(escapeCSV).join(','))].join('\n');
      downloadFile(csv, `purchase-time-tracking-${format(new Date(), 'yyyy-MM-dd')}.csv`, 'text/csv');
    } else {
      const tsv = [headers.join('\t'), ...rows.map(r => r.join('\t'))].join('\n');
      downloadFile(tsv, `purchase-time-tracking-${format(new Date(), 'yyyy-MM-dd')}.xlsx`, 'application/vnd.ms-excel');
    }
  };

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border border-border/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-primary/10 text-primary"><Clock className="w-5 h-5" /></div>
            <div><p className="text-2xl font-bold">{formatTime(totalMinutes)}</p><p className="text-xs text-muted-foreground">Total Hours Logged</p></div>
          </CardContent>
        </Card>
        <Card className="border border-border/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600"><Users className="w-5 h-5" /></div>
            <div><p className="text-2xl font-bold">{uniqueUsers.length}</p><p className="text-xs text-muted-foreground">Active Members</p></div>
          </CardContent>
        </Card>
        <Card className="border border-border/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-green-100 dark:bg-green-900/30 text-green-600"><CheckCircle2 className="w-5 h-5" /></div>
            <div><p className="text-2xl font-bold">{completedCount}/{filteredLogs.length}</p><p className="text-xs text-muted-foreground">Tasks Completed</p></div>
          </CardContent>
        </Card>
        <Card className="border border-border/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-destructive/10 text-destructive"><AlertTriangle className="w-5 h-5" /></div>
            <div><p className="text-2xl font-bold">{overdueCount}</p><p className="text-xs text-muted-foreground">SLA Overdue</p></div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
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
          <TabsTrigger value="logs" className="text-xs"><Timer className="w-3.5 h-3.5 mr-1" />Task Log</TabsTrigger>
        </TabsList>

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
                      <span className="text-sm font-semibold">{stat.name}</span>
                      <span className="text-sm font-bold tabular-nums">{formatTime(stat.totalMins)}</span>
                    </div>
                    <Progress value={(stat.totalMins / maxUserMins) * 100} className="h-1.5 mb-1.5" />
                    <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
                      <span>{stat.taskCount} tasks</span>
                      <span className="text-green-600">{stat.completed} done</span>
                      {stat.overdue > 0 && <span className="text-destructive font-medium">{stat.overdue} overdue</span>}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="logs" className="mt-3">
          <Card className="border border-border/50">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Task</TableHead>
                      <TableHead className="text-xs">User</TableHead>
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
                        <TableCell colSpan={8} className="text-center text-muted-foreground text-sm py-8">No time tracking data found</TableCell>
                      </TableRow>
                    ) : filteredLogs.map(log => (
                      <TableRow key={log.id}>
                        <TableCell className="text-xs font-medium max-w-[200px] truncate">{log.taskTitle}</TableCell>
                        <TableCell className="text-xs">
                          <div className="flex items-center gap-1.5">
                            <Avatar className="h-5 w-5"><AvatarFallback className="text-[8px] bg-primary/10 text-primary">{getInitials(log.assignedUser)}</AvatarFallback></Avatar>
                            <span className="truncate max-w-[100px]">{log.assignedUser}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs capitalize">{log.activityType.replace('_', ' ')}</TableCell>
                        <TableCell className="text-xs font-mono tabular-nums">{formatTime(log.timeSpentMinutes)}</TableCell>
                        <TableCell><Badge className="text-[10px] capitalize">{log.status}</Badge></TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px] capitalize">{log.priority}</Badge></TableCell>
                        <TableCell>
                          {log.slaBreach ? (
                            <Badge variant="destructive" className="text-[10px]">Breached</Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] text-green-600">OK</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">{log.createdAt ? format(new Date(log.createdAt), 'dd MMM') : '-'}</TableCell>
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

export default PurchaseTimeTrackingSummary;
