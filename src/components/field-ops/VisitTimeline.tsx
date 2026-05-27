import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Activity, Search, Clock, MapPin, User } from 'lucide-react';
import { format, formatDistanceToNow, isSameDay } from 'date-fns';
import { useFieldService, type FieldServiceVisit } from '@/hooks/useFieldService';

const MODULE_COLORS: Record<string, string> = {
  crm: 'bg-indigo-500/10 text-indigo-700 border-indigo-200/60',
  itsm: 'bg-sky-500/10 text-sky-700 border-sky-200/60',
  amc: 'bg-amber-500/10 text-amber-700 border-amber-200/60',
  project: 'bg-violet-500/10 text-violet-700 border-violet-200/60',
  hr: 'bg-rose-500/10 text-rose-700 border-rose-200/60',
  vendor: 'bg-emerald-500/10 text-emerald-700 border-emerald-200/60',
  audit: 'bg-slate-500/10 text-slate-700 border-slate-200/60',
  general: 'bg-muted text-muted-foreground border-border',
};

interface Props {
  onOpenVisit?: (v: FieldServiceVisit) => void;
}

const VisitTimeline: React.FC<Props> = ({ onOpenVisit }) => {
  const { visits } = useFieldService();
  const [q, setQ] = useState('');
  const [mod, setMod] = useState('all');

  const filtered = useMemo(() => {
    let list = [...visits].sort((a, b) =>
      new Date(b.visit_date).getTime() - new Date(a.visit_date).getTime()
    );
    if (mod !== 'all') list = list.filter(v => v.module_type === mod);
    if (q) {
      const needle = q.toLowerCase();
      list = list.filter(v =>
        (v.visit_title || '').toLowerCase().includes(needle) ||
        ((v as any).client_name || '').toLowerCase().includes(needle) ||
        ((v as any).engineer_name || '').toLowerCase().includes(needle) ||
        (v.reference_label || '').toLowerCase().includes(needle)
      );
    }
    return list;
  }, [visits, q, mod]);

  // group by day
  const grouped = useMemo(() => {
    const m = new Map<string, FieldServiceVisit[]>();
    filtered.forEach(v => {
      const key = format(new Date(v.visit_date), 'yyyy-MM-dd');
      const arr = m.get(key) || [];
      arr.push(v);
      m.set(key, arr);
    });
    return Array.from(m.entries());
  }, [filtered]);

  return (
    <Card className="border-border/60 shadow-sm">
      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-3 flex-wrap">
        <CardTitle className="text-sm flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          Cross-Module Timeline
          <Badge variant="outline" className="text-[10px]">{filtered.length}</Badge>
        </CardTitle>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="h-3 w-3 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search visits…" value={q} onChange={e => setQ(e.target.value)}
              className="h-7 text-xs pl-7 w-[180px]"
            />
          </div>
          <Select value={mod} onValueChange={setMod}>
            <SelectTrigger className="h-7 text-xs w-[110px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">All modules</SelectItem>
              {['crm', 'itsm', 'amc', 'project', 'hr', 'vendor', 'audit', 'general'].map(m =>
                <SelectItem key={m} value={m} className="text-xs capitalize">{m}</SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {grouped.length === 0 ? (
          <div className="text-center py-10 text-xs text-muted-foreground">
            <Activity className="h-8 w-8 mx-auto opacity-30 mb-2" />
            No visits match this filter.
          </div>
        ) : (
          <div className="relative">
            <div className="absolute left-[68px] top-0 bottom-0 w-px bg-border/60" />
            <div className="space-y-5 max-h-[640px] overflow-y-auto pr-1">
              {grouped.map(([day, items]) => {
                const date = new Date(day);
                const isOld = !isSameDay(date, new Date()) && date < new Date();
                return (
                  <div key={day} className="relative pl-[88px]">
                    <div className="absolute left-0 top-0 w-[68px] text-right">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                        {format(date, 'EEE')}
                      </div>
                      <div className="text-base font-bold tabular-nums leading-none">{format(date, 'dd')}</div>
                      <div className="text-[10px] text-muted-foreground">{format(date, 'MMM yy')}</div>
                    </div>
                    <div className="absolute left-[64px] top-1.5 h-2 w-2 rounded-full bg-primary ring-4 ring-background" />
                    <div className="space-y-1.5">
                      {items.map(v => (
                        <button
                          key={v.id} type="button" onClick={() => onOpenVisit?.(v)}
                          className="w-full text-left flex items-start gap-2 p-2.5 rounded-md border border-border/60 bg-card hover:bg-muted/30 hover:border-border transition group"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-semibold truncate">{v.visit_title || 'Untitled visit'}</span>
                              {v.module_type && (
                                <Badge variant="outline" className={`text-[9px] capitalize px-1 py-0 ${MODULE_COLORS[v.module_type] || MODULE_COLORS.general}`}>
                                  {v.module_type}
                                </Badge>
                              )}
                              <Badge variant="outline" className="text-[9px] capitalize">{v.status.replace('_', ' ')}</Badge>
                              {v.approval_status === 'pending' && (
                                <Badge variant="outline" className="text-[9px] bg-amber-100 text-amber-700 border-amber-200">Pending</Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                              {v.scheduled_time && (
                                <span className="inline-flex items-center gap-0.5"><Clock className="h-2.5 w-2.5" />{format(new Date(v.scheduled_time), 'HH:mm')}</span>
                              )}
                              {(v as any).engineer_name && (
                                <span className="inline-flex items-center gap-0.5"><User className="h-2.5 w-2.5" />{(v as any).engineer_name}</span>
                              )}
                              {v.location && (
                                <span className="inline-flex items-center gap-0.5 truncate"><MapPin className="h-2.5 w-2.5" />{v.location}</span>
                              )}
                              {(v as any).client_name && (
                                <span className="truncate">· {(v as any).client_name}</span>
                              )}
                            </div>
                          </div>
                          <span className="text-[10px] text-muted-foreground/70 shrink-0">
                            {formatDistanceToNow(new Date(v.created_at), { addSuffix: true })}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default VisitTimeline;
