import React, { useState, useMemo } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useChangeRequests } from '@/hooks/useChangeManagement';

const RISK_COLORS: Record<string, string> = {
  low: 'bg-green-500/10 text-green-700 border-green-500/30',
  medium: 'bg-blue-500/10 text-blue-700 border-blue-500/30',
  high: 'bg-orange-500/10 text-orange-700 border-orange-500/30',
  critical: 'bg-red-500/10 text-red-700 border-red-500/30',
};

const ChangeCalendar: React.FC = () => {
  const [cursor, setCursor] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const monthStart = useMemo(() => new Date(cursor.getFullYear(), cursor.getMonth(), 1), [cursor]);
  const monthEnd = useMemo(() => new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0, 23, 59, 59), [cursor]);
  const { data: items = [] } = useChangeRequests({ from: monthStart.toISOString(), to: monthEnd.toISOString() });

  const days: Date[] = [];
  const padStart = monthStart.getDay();
  for (let i = padStart; i > 0; i--) days.push(new Date(monthStart.getFullYear(), monthStart.getMonth(), 1 - i));
  for (let d = 1; d <= monthEnd.getDate(); d++) days.push(new Date(monthStart.getFullYear(), monthStart.getMonth(), d));
  while (days.length % 7 !== 0) { const last = days[days.length - 1]; days.push(new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1)); }

  const eventsByDay = useMemo(() => {
    const m: Record<string, any[]> = {};
    (items as any[]).forEach(c => {
      if (!c.scheduled_start) return;
      const k = new Date(c.scheduled_start).toDateString();
      (m[k] = m[k] || []).push(c);
    });
    return m;
  }, [items]);

  return (
    <ItsmPageShell title="Change Calendar" description="Forward Schedule of Change (FSC)" icon={<CalendarDays className="h-6 w-6 text-primary" />}>
      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="text-lg font-semibold">{cursor.toLocaleString(undefined, { month: 'long', year: 'numeric' })}</div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}><ChevronLeft className="h-4 w-4" /></Button>
            <Button variant="outline" size="sm" onClick={() => { const d = new Date(); d.setDate(1); setCursor(d); }}>Today</Button>
            <Button variant="outline" size="sm" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
        <div className="grid grid-cols-7 text-xs text-muted-foreground mb-1">
          {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => <div key={d} className="px-2 py-1 font-medium">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-px bg-border rounded-md overflow-hidden">
          {days.map((d, i) => {
            const inMonth = d.getMonth() === cursor.getMonth();
            const evts = eventsByDay[d.toDateString()] || [];
            return (
              <div key={i} className={`min-h-[110px] bg-card p-1.5 ${inMonth ? '' : 'opacity-40'}`}>
                <div className="text-xs font-medium mb-1">{d.getDate()}</div>
                <div className="space-y-1">
                  {evts.slice(0, 3).map(e => (
                    <div key={e.id} className={`text-[10px] truncate px-1.5 py-0.5 rounded border ${RISK_COLORS[e.risk_level] || ''}`} title={e.title}>{e.cr_number} · {e.title}</div>
                  ))}
                  {evts.length > 3 && <div className="text-[10px] text-muted-foreground">+{evts.length - 3} more</div>}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex gap-3 mt-4 text-xs text-muted-foreground">
          {Object.entries(RISK_COLORS).map(([k, v]) => (
            <div key={k} className="flex items-center gap-1.5"><Badge variant="outline" className={v + ' text-[10px] px-1.5'}>&nbsp;</Badge>{k}</div>
          ))}
        </div>
      </Card>
    </ItsmPageShell>
  );
};

export default ChangeCalendar;
