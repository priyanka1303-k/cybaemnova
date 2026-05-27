import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval,
  isSameMonth, isSameDay, isToday, addMonths, addWeeks, subMonths, subWeeks,
  addDays,
} from 'date-fns';
import { useFieldService, type FieldServiceVisit } from '@/hooks/useFieldService';

const MODULE_DOT: Record<string, string> = {
  crm: 'bg-indigo-500',
  itsm: 'bg-sky-500',
  amc: 'bg-amber-500',
  project: 'bg-violet-500',
  hr: 'bg-rose-500',
  vendor: 'bg-emerald-500',
  audit: 'bg-slate-500',
  general: 'bg-muted-foreground',
};

const STATUS_BG: Record<string, string> = {
  completed: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  on_site: 'bg-blue-100 text-blue-700 border-blue-200',
  in_transit: 'bg-sky-100 text-sky-700 border-sky-200',
  scheduled: 'bg-slate-100 text-slate-700 border-slate-200',
  assigned: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  cancelled: 'bg-rose-100 text-rose-700 border-rose-200',
  rescheduled: 'bg-amber-100 text-amber-700 border-amber-200',
};

interface Props {
  onOpenVisit?: (v: FieldServiceVisit) => void;
}

type View = 'month' | 'week';

const VisitCalendar: React.FC<Props> = ({ onOpenVisit }) => {
  const { visits } = useFieldService();
  const [view, setView] = useState<View>('month');
  const [cursor, setCursor] = useState(new Date());

  const range = useMemo(() => {
    if (view === 'week') {
      const s = startOfWeek(cursor); const e = endOfWeek(cursor);
      return { start: s, end: e, days: eachDayOfInterval({ start: s, end: e }) };
    }
    const s = startOfWeek(startOfMonth(cursor));
    const e = endOfWeek(endOfMonth(cursor));
    return { start: s, end: e, days: eachDayOfInterval({ start: s, end: e }) };
  }, [view, cursor]);

  const visitsByDay = useMemo(() => {
    const m = new Map<string, FieldServiceVisit[]>();
    visits.forEach(v => {
      const key = format(new Date(v.visit_date), 'yyyy-MM-dd');
      const arr = m.get(key) || [];
      arr.push(v);
      m.set(key, arr);
    });
    return m;
  }, [visits]);

  const prev = () => setCursor(view === 'week' ? subWeeks(cursor, 1) : subMonths(cursor, 1));
  const next = () => setCursor(view === 'week' ? addWeeks(cursor, 1) : addMonths(cursor, 1));

  return (
    <Card className="border-border/60 shadow-sm">
      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-primary" />
          <CardTitle className="text-sm">
            {view === 'week'
              ? `${format(range.start, 'MMM dd')} – ${format(range.end, 'MMM dd, yyyy')}`
              : format(cursor, 'MMMM yyyy')}
          </CardTitle>
        </div>
        <div className="flex items-center gap-2">
          <ToggleGroup type="single" size="sm" value={view} onValueChange={(v) => v && setView(v as View)}>
            <ToggleGroupItem value="week" className="h-7 text-[11px] px-2">Week</ToggleGroupItem>
            <ToggleGroupItem value="month" className="h-7 text-[11px] px-2">Month</ToggleGroupItem>
          </ToggleGroup>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="h-7 w-7" onClick={prev}><ChevronLeft className="h-3.5 w-3.5" /></Button>
            <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => setCursor(new Date())}>Today</Button>
            <Button variant="outline" size="icon" className="h-7 w-7" onClick={next}><ChevronRight className="h-3.5 w-3.5" /></Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-px bg-border/60 rounded-md overflow-hidden border border-border/60">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
            <div key={d} className="bg-muted/50 text-[10px] uppercase tracking-wider font-semibold p-1.5 text-center text-muted-foreground">
              {d}
            </div>
          ))}
          {range.days.map(day => {
            const key = format(day, 'yyyy-MM-dd');
            const items = visitsByDay.get(key) || [];
            const inMonth = view === 'week' || isSameMonth(day, cursor);
            const today = isToday(day);
            return (
              <div
                key={key}
                className={`bg-card min-h-[88px] p-1.5 flex flex-col gap-1 ${!inMonth ? 'opacity-40' : ''} ${today ? 'ring-1 ring-primary/40 ring-inset' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-semibold ${today ? 'text-primary' : ''}`}>{format(day, 'd')}</span>
                  {items.length > 0 && (
                    <span className="text-[9px] text-muted-foreground tabular-nums">{items.length}</span>
                  )}
                </div>
                <div className="space-y-0.5 overflow-hidden">
                  {items.slice(0, 3).map(v => (
                    <button
                      key={v.id} type="button" onClick={() => onOpenVisit?.(v)}
                      className={`w-full text-left text-[9px] px-1 py-0.5 rounded border truncate flex items-center gap-1 hover:opacity-80 transition ${STATUS_BG[v.status] || STATUS_BG.scheduled}`}
                      title={v.visit_title || ''}
                    >
                      <span className={`h-1 w-1 rounded-full shrink-0 ${MODULE_DOT[v.module_type || 'general'] || MODULE_DOT.general}`} />
                      <span className="truncate">{v.scheduled_time ? format(new Date(v.scheduled_time), 'HH:mm ') : ''}{v.visit_title || 'Visit'}</span>
                    </button>
                  ))}
                  {items.length > 3 && (
                    <div className="text-[9px] text-muted-foreground pl-1">+{items.length - 3} more</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {/* Legend */}
        <div className="flex flex-wrap items-center gap-2 mt-3 text-[10px] text-muted-foreground">
          <span className="font-semibold">Modules:</span>
          {Object.entries(MODULE_DOT).map(([k, c]) => (
            <span key={k} className="inline-flex items-center gap-1">
              <span className={`h-1.5 w-1.5 rounded-full ${c}`} /> {k}
            </span>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default VisitCalendar;
