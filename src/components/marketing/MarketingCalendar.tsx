import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, CheckSquare, Send, Loader2 } from 'lucide-react';
import {
  addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, format, isSameMonth, isSameDay, parseISO,
} from 'date-fns';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

const MarketingCalendar: React.FC = () => {
  const [cursor, setCursor] = useState(new Date());
  const [selected, setSelected] = useState<Date>(new Date());

  const start = startOfWeek(startOfMonth(cursor));
  const end = endOfWeek(endOfMonth(cursor));
  const days = eachDayOfInterval({ start, end });
  const rangeStart = start.toISOString();
  const rangeEnd = end.toISOString();

  const { data: tasks = [], isLoading: loadingTasks } = useQuery({
    queryKey: ['marketing_calendar', 'tasks', rangeStart, rangeEnd],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('tasks')
        .select('id, title, due_date, status, priority, owner:profiles!tasks_owner_id_fkey(full_name)')
        .eq('module_type', 'marketing')
        .not('due_date', 'is', null)
        .gte('due_date', format(start, 'yyyy-MM-dd'))
        .lte('due_date', format(end, 'yyyy-MM-dd'));
      if (error) throw error;
      return data || [];
    },
  });

  const { data: posts = [], isLoading: loadingPosts } = useQuery({
    queryKey: ['marketing_calendar', 'posts', rangeStart, rangeEnd],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('social_posts')
        .select('id, title, content, scheduled_at, status, platform')
        .not('scheduled_at', 'is', null)
        .gte('scheduled_at', rangeStart)
        .lte('scheduled_at', rangeEnd);
      if (error) throw error;
      return data || [];
    },
  });

  const eventsByDay = useMemo(() => {
    const map: Record<string, { tasks: any[]; posts: any[] }> = {};
    for (const t of tasks as any[]) {
      const key = format(parseISO(t.due_date), 'yyyy-MM-dd');
      (map[key] ??= { tasks: [], posts: [] }).tasks.push(t);
    }
    for (const p of posts as any[]) {
      const key = format(parseISO(p.scheduled_at), 'yyyy-MM-dd');
      (map[key] ??= { tasks: [], posts: [] }).posts.push(p);
    }
    return map;
  }, [tasks, posts]);

  const selectedKey = format(selected, 'yyyy-MM-dd');
  const selectedEvents = eventsByDay[selectedKey] || { tasks: [], posts: [] };
  const loading = loadingTasks || loadingPosts;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-semibold tracking-tight">Marketing Calendar</h2>
          <p className="text-sm text-muted-foreground">Tasks and scheduled posts across the digital marketing team.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild><Link to="/marketing/tasks">Tasks</Link></Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCursor(subMonths(cursor, 1))}><ChevronLeft className="w-4 h-4" /></Button>
          <div className="text-sm font-medium min-w-[130px] text-center">{format(cursor, 'MMMM yyyy')}</div>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCursor(addMonths(cursor, 1))}><ChevronRight className="w-4 h-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => { setCursor(new Date()); setSelected(new Date()); }}>Today</Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-4">
        <Card className="border-border/60">
          <CardContent className="p-3">
            <div className="grid grid-cols-7 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground pb-2 border-b">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="px-2 py-1">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {days.map((day) => {
                const key = format(day, 'yyyy-MM-dd');
                const evt = eventsByDay[key] || { tasks: [], posts: [] };
                const inMonth = isSameMonth(day, cursor);
                const isSel = isSameDay(day, selected);
                const isToday = isSameDay(day, new Date());
                return (
                  <button
                    key={key}
                    onClick={() => setSelected(day)}
                    className={cn(
                      'min-h-[92px] text-left p-1.5 border-b border-r border-border/50 flex flex-col gap-1 transition-colors',
                      !inMonth && 'bg-muted/20 text-muted-foreground/60',
                      isSel && 'bg-primary/5 ring-1 ring-inset ring-primary/40',
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className={cn('text-xs font-medium', isToday && 'inline-flex items-center justify-center h-5 w-5 rounded-full bg-primary text-primary-foreground')}>
                        {format(day, 'd')}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 overflow-hidden">
                      {evt.tasks.slice(0, 2).map((t: any) => (
                        <div key={t.id} className="text-[10px] px-1 py-0.5 rounded bg-blue-500/15 text-blue-700 dark:text-blue-300 truncate flex items-center gap-1">
                          <CheckSquare className="w-2.5 h-2.5 shrink-0" /> {t.title}
                        </div>
                      ))}
                      {evt.posts.slice(0, 2).map((p: any) => (
                        <div key={p.id} className="text-[10px] px-1 py-0.5 rounded bg-violet-500/15 text-violet-700 dark:text-violet-300 truncate flex items-center gap-1">
                          <Send className="w-2.5 h-2.5 shrink-0" /> {p.title || p.content?.slice(0, 30)}
                        </div>
                      ))}
                      {(evt.tasks.length + evt.posts.length) > 4 && (
                        <div className="text-[10px] text-muted-foreground">+{evt.tasks.length + evt.posts.length - 4} more</div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            {loading && (
              <div className="flex justify-center py-3"><Loader2 className="w-4 h-4 animate-spin text-muted-foreground" /></div>
            )}
          </CardContent>
        </Card>

        {/* Day details */}
        <Card className="border-border/60 h-fit">
          <CardContent className="p-4 space-y-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Selected</p>
              <p className="text-base font-semibold">{format(selected, 'EEEE, MMM d')}</p>
            </div>

            <div>
              <p className="text-xs font-semibold flex items-center gap-1.5 mb-1.5"><CheckSquare className="w-3.5 h-3.5" /> Tasks ({selectedEvents.tasks.length})</p>
              {selectedEvents.tasks.length === 0 ? (
                <p className="text-xs text-muted-foreground">No tasks due.</p>
              ) : (
                <div className="space-y-1.5">
                  {selectedEvents.tasks.map((t: any) => (
                    <Link key={t.id} to={`/tasks/${t.id}`} className="block rounded border border-border/60 p-2 hover:bg-muted/50">
                      <div className="flex items-center gap-2 justify-between">
                        <p className="text-xs font-medium truncate">{t.title}</p>
                        <Badge variant="outline" className="text-[10px]">{t.status}</Badge>
                      </div>
                      {t.owner?.full_name && <p className="text-[10px] text-muted-foreground mt-0.5">{t.owner.full_name}</p>}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="text-xs font-semibold flex items-center gap-1.5 mb-1.5"><Send className="w-3.5 h-3.5" /> Scheduled Posts ({selectedEvents.posts.length})</p>
              {selectedEvents.posts.length === 0 ? (
                <p className="text-xs text-muted-foreground">No posts scheduled.</p>
              ) : (
                <div className="space-y-1.5">
                  {selectedEvents.posts.map((p: any) => (
                    <div key={p.id} className="rounded border border-border/60 p-2">
                      <div className="flex items-center gap-2 justify-between">
                        <p className="text-xs font-medium truncate">{p.title || p.content?.slice(0, 40)}</p>
                        <Badge variant="outline" className="text-[10px] capitalize">{p.platform}</Badge>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{format(parseISO(p.scheduled_at), 'p')} · {p.status}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default MarketingCalendar;
