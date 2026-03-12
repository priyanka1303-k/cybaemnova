import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { useMyTasks, UnifiedTask } from '@/hooks/useMyTasks';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, ListTodo, Columns3, Calendar as CalendarIcon, Clock, AlertTriangle, CheckCircle2, Loader2, Timer, Link2 } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, startOfWeek, endOfWeek, isSameMonth, isSameDay, addMonths, subMonths } from 'date-fns';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const MODULE_COLORS: Record<string, string> = {
  sales: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  delivery: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  hr: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  purchase: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
};

const STATUS_VARIANTS: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  pending: 'secondary',
  in_progress: 'default',
  overdue: 'destructive',
  completed: 'outline',
};

const PRIORITY_COLORS: Record<string, string> = {
  high: 'text-red-600 dark:text-red-400',
  urgent: 'text-red-600 dark:text-red-400',
  medium: 'text-amber-600 dark:text-amber-400',
  low: 'text-muted-foreground',
};

const TaskStatusBadge = ({ status }: { status: string }) => (
  <Badge variant={STATUS_VARIANTS[status] || 'secondary'} className="text-[10px] capitalize">
    {status.replace('_', ' ')}
  </Badge>
);

const ModuleBadge = ({ module }: { module: string }) => (
  <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full font-medium capitalize', MODULE_COLORS[module] || 'bg-muted text-muted-foreground')}>
    {module}
  </span>
);

// Summary Cards
const SummaryCards = ({ summary }: { summary: { total: number; pending: number; in_progress: number; overdue: number; completed: number } }) => (
  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
    <Card><CardContent className="p-4 flex items-center gap-3">
      <div className="rounded-lg bg-primary/10 p-2"><ListTodo className="h-5 w-5 text-primary" /></div>
      <div><p className="text-2xl font-bold">{summary.total}</p><p className="text-xs text-muted-foreground">Total Tasks</p></div>
    </CardContent></Card>
    <Card><CardContent className="p-4 flex items-center gap-3">
      <div className="rounded-lg bg-amber-500/10 p-2"><Clock className="h-5 w-5 text-amber-500" /></div>
      <div><p className="text-2xl font-bold">{summary.pending}</p><p className="text-xs text-muted-foreground">Pending</p></div>
    </CardContent></Card>
    <Card><CardContent className="p-4 flex items-center gap-3">
      <div className="rounded-lg bg-blue-500/10 p-2"><Loader2 className="h-5 w-5 text-blue-500" /></div>
      <div><p className="text-2xl font-bold">{summary.in_progress}</p><p className="text-xs text-muted-foreground">In Progress</p></div>
    </CardContent></Card>
    <Card><CardContent className="p-4 flex items-center gap-3">
      <div className="rounded-lg bg-destructive/10 p-2"><AlertTriangle className="h-5 w-5 text-destructive" /></div>
      <div><p className="text-2xl font-bold text-destructive">{summary.overdue}</p><p className="text-xs text-muted-foreground">Overdue</p></div>
    </CardContent></Card>
    <Card><CardContent className="p-4 flex items-center gap-3">
      <div className="rounded-lg bg-green-500/10 p-2"><CheckCircle2 className="h-5 w-5 text-green-500" /></div>
      <div><p className="text-2xl font-bold">{summary.completed}</p><p className="text-xs text-muted-foreground">Completed</p></div>
    </CardContent></Card>
  </div>
);

// Navigation helper
const getTaskRoute = (task: UnifiedTask): string => {
  switch (task.source_table) {
    case 'tasks': return `/tasks/${task.id}`;
    case 'hr_activities': return '/hr/activities';
    case 'purchase_activities': return '/purchase/tasks';
    default: return '/my-tasks';
  }
};

// List View
const ListView = ({ tasks, onNavigate, onTimeTracker }: { tasks: UnifiedTask[]; onNavigate: (task: UnifiedTask) => void; onTimeTracker: () => void }) => (
  <Card>
    <CardContent className="p-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Task</TableHead>
            <TableHead className="w-[90px]">Module</TableHead>
            <TableHead className="w-[90px]">Priority</TableHead>
            <TableHead className="w-[100px]">Status</TableHead>
            <TableHead className="w-[100px]">Due Date</TableHead>
            <TableHead className="w-[80px]">Time</TableHead>
            <TableHead className="w-[140px]">Linked To</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks.length === 0 ? (
            <TableRow><TableCell colSpan={7} className="text-center py-12 text-muted-foreground">No tasks found</TableCell></TableRow>
          ) : tasks.map(t => (
            <TableRow key={`${t.source_table}-${t.id}`} className="group cursor-pointer hover:bg-muted/50" onClick={() => onNavigate(t)}>
              <TableCell>
                <div>
                  <p className="font-medium text-sm leading-tight">{t.title}</p>
                  {t.description && <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{t.description}</p>}
                </div>
              </TableCell>
              <TableCell><ModuleBadge module={t.module} /></TableCell>
              <TableCell><span className={cn('text-xs font-medium capitalize', PRIORITY_COLORS[t.priority] || '')}>{t.priority}</span></TableCell>
              <TableCell><TaskStatusBadge status={t.status} /></TableCell>
              <TableCell className="text-xs">{t.due_date ? format(new Date(t.due_date), 'dd MMM yyyy') : '—'}</TableCell>
              <TableCell>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <button
                    className="inline-flex items-center gap-1 hover:text-primary transition-colors"
                    title="Open My Time Tracker"
                    onClick={(e) => { e.stopPropagation(); onTimeTracker(); }}
                  >
                    <Timer className="h-3 w-3" />
                    {Math.round(t.time_spent_minutes / 60 * 10) / 10}h
                  </button>
                  {t.is_timer_running && <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />}
                </div>
              </TableCell>
              <TableCell>
                {t.linked_entity_label ? (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Link2 className="h-3 w-3" />
                    <span className="truncate max-w-[120px]">{t.linked_entity_label}</span>
                  </div>
                ) : '—'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </CardContent>
  </Card>
);

// Board View
const BOARD_COLUMNS = [
  { key: 'pending', label: 'Pending', color: 'border-amber-500/50' },
  { key: 'in_progress', label: 'In Progress', color: 'border-blue-500/50' },
  { key: 'overdue', label: 'Overdue', color: 'border-destructive/50' },
  { key: 'completed', label: 'Completed', color: 'border-green-500/50' },
];

const BoardView = ({ tasks, onNavigate, onTimeTracker }: { tasks: UnifiedTask[]; onNavigate: (task: UnifiedTask) => void; onTimeTracker: () => void }) => (
  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
    {BOARD_COLUMNS.map(col => {
      const colTasks = tasks.filter(t => t.status === col.key);
      return (
        <div key={col.key} className={cn('rounded-lg border-t-2 bg-muted/30 p-3 space-y-2 min-h-[300px]', col.color)}>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold">{col.label}</h3>
            <Badge variant="outline" className="text-[10px]">{colTasks.length}</Badge>
          </div>
          {colTasks.length === 0 && <p className="text-xs text-muted-foreground text-center py-8">No tasks</p>}
          {colTasks.map(t => (
            <Card key={`${t.source_table}-${t.id}`} className="shadow-sm cursor-pointer hover:shadow-md transition-shadow" onClick={() => onNavigate(t)}>
              <CardContent className="p-3 space-y-2">
                <p className="text-sm font-medium leading-tight">{t.title}</p>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <ModuleBadge module={t.module} />
                  <span className={cn('text-[10px] font-medium capitalize', PRIORITY_COLORS[t.priority])}>{t.priority}</span>
                </div>
                {t.due_date && (
                  <p className="text-[10px] text-muted-foreground">
                    Due: {format(new Date(t.due_date), 'dd MMM')}
                  </p>
                )}
                {t.linked_entity_label && (
                  <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <Link2 className="h-2.5 w-2.5" />
                    <span className="truncate">{t.linked_entity_label}</span>
                  </div>
                )}
                <button
                  className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-primary transition-colors"
                  onClick={(e) => { e.stopPropagation(); onTimeTracker(); }}
                >
                  <Timer className="h-2.5 w-2.5" />
                  <span>{Math.round(t.time_spent_minutes / 60 * 10) / 10}h logged</span>
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      );
    })}
  </div>
);

// Calendar View
const CalendarView = ({ tasks }: { tasks: UnifiedTask[] }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: calStart, end: calEnd });

  const tasksByDate = useMemo(() => {
    const map: Record<string, UnifiedTask[]> = {};
    tasks.forEach(t => {
      if (!t.due_date) return;
      const key = format(new Date(t.due_date), 'yyyy-MM-dd');
      if (!map[key]) map[key] = [];
      map[key].push(t);
    });
    return map;
  }, [tasks]);

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-4">
          <Button variant="outline" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}><ChevronLeft className="h-4 w-4" /></Button>
          <h3 className="text-sm font-semibold">{format(currentMonth, 'MMMM yyyy')}</h3>
          <Button variant="outline" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}><ChevronRight className="h-4 w-4" /></Button>
        </div>
        <div className="grid grid-cols-7 gap-px bg-border rounded-lg overflow-hidden">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
            <div key={d} className="bg-muted p-2 text-center text-xs font-medium text-muted-foreground">{d}</div>
          ))}
          {days.map(day => {
            const key = format(day, 'yyyy-MM-dd');
            const dayTasks = tasksByDate[key] || [];
            const isToday = isSameDay(day, new Date());
            const inMonth = isSameMonth(day, currentMonth);
            return (
              <div key={key} className={cn('bg-background p-1.5 min-h-[80px] transition-colors', !inMonth && 'opacity-40', isToday && 'bg-primary/5')}>
                <span className={cn('text-xs font-medium', isToday && 'text-primary font-bold')}>{format(day, 'd')}</span>
                <div className="mt-1 space-y-0.5">
                  {dayTasks.slice(0, 3).map(t => (
                    <div key={`${t.source_table}-${t.id}`} className={cn('text-[9px] leading-tight px-1 py-0.5 rounded truncate', MODULE_COLORS[t.module])}>
                      {t.title}
                    </div>
                  ))}
                  {dayTasks.length > 3 && <span className="text-[9px] text-muted-foreground">+{dayTasks.length - 3} more</span>}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

const MyTasks: React.FC = () => {
  const navigate = useNavigate();
  const { tasks, isLoading, summary } = useMyTasks();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [view, setView] = useState<'list' | 'board' | 'calendar'>('list');

  const handleNavigate = (task: UnifiedTask) => navigate(getTaskRoute(task));

  const filtered = useMemo(() => {
    return tasks.filter(t => {
      if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (moduleFilter !== 'all' && t.module !== moduleFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      return true;
    });
  }, [tasks, search, statusFilter, moduleFilter, priorityFilter]);

  return (
    <MainLayout>
      <div className="space-y-6 p-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Tasks</h1>
          <p className="text-sm text-muted-foreground">All your tasks across Sales, Delivery, HR, and Purchase</p>
        </div>

        {/* Summary Cards */}
        <SummaryCards summary={summary} />

        {/* Filters + View Toggle */}
        <div className="flex flex-col md:flex-row items-start md:items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search tasks..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          <Select value={moduleFilter} onValueChange={setModuleFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Module" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Modules</SelectItem>
              <SelectItem value="sales">Sales</SelectItem>
              <SelectItem value="delivery">Delivery</SelectItem>
              <SelectItem value="hr">HR</SelectItem>
              <SelectItem value="purchase">Purchase</SelectItem>
            </SelectContent>
          </Select>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[130px]"><SelectValue placeholder="Priority" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priority</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex border rounded-lg overflow-hidden ml-auto">
            <Button variant={view === 'list' ? 'default' : 'ghost'} size="sm" className="rounded-none" onClick={() => setView('list')}><ListTodo className="h-4 w-4" /></Button>
            <Button variant={view === 'board' ? 'default' : 'ghost'} size="sm" className="rounded-none" onClick={() => setView('board')}><Columns3 className="h-4 w-4" /></Button>
            <Button variant={view === 'calendar' ? 'default' : 'ghost'} size="sm" className="rounded-none" onClick={() => setView('calendar')}><CalendarIcon className="h-4 w-4" /></Button>
          </div>
        </div>

        {/* Loading */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">Loading tasks...</span>
          </div>
        ) : (
          <>
            {view === 'list' && <ListView tasks={filtered} onNavigate={handleNavigate} onTimeTracker={() => navigate('/my-time-tracker')} />}
            {view === 'board' && <BoardView tasks={filtered} onNavigate={handleNavigate} onTimeTracker={() => navigate('/my-time-tracker')} />}
            {view === 'calendar' && <CalendarView tasks={filtered} />}
          </>
        )}
      </div>
    </MainLayout>
  );
};

export default MyTasks;
