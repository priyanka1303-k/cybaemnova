import React, { useMemo, forwardRef } from 'react';
import { TimeEntry } from '@/hooks/useTimeEntries';
import { Badge } from '@/components/ui/badge';
import { format, parseISO, startOfWeek, addDays, isSameDay } from 'date-fns';
import { cn } from '@/lib/utils';
import { CalendarDays, Clock } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';

interface TimesheetViewProps {
  entries: TimeEntry[];
  weekOffset?: number;
}

const MODULE_COLORS: Record<string, string> = {
  delivery: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  sales: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  hr: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  general: 'bg-muted text-muted-foreground',
};

const formatDuration = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const TimesheetView: React.FC<TimesheetViewProps> = ({ entries, weekOffset = 0 }) => {
  const weekStart = useMemo(() => {
    const now = new Date();
    return startOfWeek(addDays(now, weekOffset * 7), { weekStartsOn: 1 });
  }, [weekOffset]);

  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const dailyEntries = useMemo(() => {
    return weekDays.map(day => {
      const dayEntries = entries.filter(e => {
        try { return isSameDay(parseISO(e.entry_date), day); } catch { return false; }
      });
      const totalMins = dayEntries.reduce((s, e) => s + (e.duration_minutes || 0), 0);
      return { day, entries: dayEntries, totalMins };
    });
  }, [entries, weekDays]);

  const weekTotal = dailyEntries.reduce((s, d) => s + d.totalMins, 0);

  if (entries.length === 0) {
    return <EmptyState icon={CalendarDays} title="No timesheet data" description="No entries for the selected period." />;
  }

  return (
    <div className="bg-card border rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-border/50 flex items-center justify-between">
        <h3 className="text-xs font-semibold">Weekly Timesheet</h3>
        <span className="text-[10px] text-muted-foreground">
          {format(weekDays[0], 'MMM d')} — {format(weekDays[6], 'MMM d, yyyy')} · Total: {formatDuration(weekTotal)}
        </span>
      </div>
      <div className="divide-y divide-border/50">
        {dailyEntries.map(({ day, entries: dayEntries, totalMins }) => {
          const isToday = isSameDay(day, new Date());
          return (
            <div key={day.toISOString()} className={cn('px-4 py-2.5', isToday && 'bg-primary/3')}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className={cn('text-xs font-semibold', isToday && 'text-primary')}>
                    {format(day, 'EEE, MMM d')}
                  </span>
                  {isToday && <Badge variant="outline" className="text-[9px] h-4 px-1.5 border-primary/30 text-primary">Today</Badge>}
                  <span className="text-[10px] text-muted-foreground">{dayEntries.length} entries</span>
                </div>
                <span className={cn('text-sm font-bold tabular-nums', totalMins === 0 ? 'text-muted-foreground' : totalMins >= 480 ? 'text-primary' : 'text-foreground')}>
                  {formatDuration(totalMins)}
                </span>
              </div>
              {dayEntries.length > 0 ? (
                <div className="space-y-1 ml-1">
                  {dayEntries.map(entry => (
                    <div key={entry.id} className="flex items-center justify-between text-[11px] py-0.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Badge className={cn('text-[8px] px-1 py-0', MODULE_COLORS[(entry as any).module_type || 'delivery'])}>
                          {(entry as any).module_type || 'delivery'}
                        </Badge>
                        <span className="text-muted-foreground truncate">
                          {entry.project?.project_name || (entry as any).related_record_name || 'No Record'}
                          {entry.task?.title && ` · ${entry.task.title}`}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums text-muted-foreground shrink-0 ml-2">
                        {entry.duration_minutes ? formatDuration(entry.duration_minutes) : '⏱'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[10px] text-muted-foreground/60 ml-1 italic">No entries</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TimesheetView;
