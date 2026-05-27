import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Repeat, CalendarClock, TrendingUp, AlertTriangle, Sparkles,
  Search, Download, Building2, ChevronRight, Activity,
} from 'lucide-react';
import { useFieldService, type FieldServiceVisit } from '@/hooks/useFieldService';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format, differenceInDays, addDays } from 'date-fns';

interface Props {
  onOpenVisit?: (v: FieldServiceVisit) => void;
}

interface ClientPattern {
  clientId: string;
  clientName: string;
  visits: FieldServiceVisit[];
  count: number;
  avgGapDays: number;
  stdDevDays: number;
  lastVisit: FieldServiceVisit;
  predictedNext: Date;
  daysUntil: number;
  cadence: 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'irregular';
  confidence: number; // 0-100
  status: 'overdue' | 'due-soon' | 'on-track' | 'fresh';
  modules: string[];
}

const cadenceLabel = (avg: number): ClientPattern['cadence'] => {
  if (avg <= 10) return 'weekly';
  if (avg <= 21) return 'biweekly';
  if (avg <= 45) return 'monthly';
  if (avg <= 100) return 'quarterly';
  return 'irregular';
};

const statusColor: Record<ClientPattern['status'], string> = {
  overdue: 'bg-red-500/10 text-red-600 border-red-500/30',
  'due-soon': 'bg-amber-500/10 text-amber-600 border-amber-500/30',
  'on-track': 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30',
  fresh: 'bg-sky-500/10 text-sky-600 border-sky-500/30',
};

const VisitRecurrenceCenter: React.FC<Props> = ({ onOpenVisit }) => {
  const { visits } = useFieldService();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | ClientPattern['status']>('all');

  const patterns = useMemo<ClientPattern[]>(() => {
    const byClient = new Map<string, FieldServiceVisit[]>();
    visits.forEach((v) => {
      if (!v.client_id || !v.client_name) return;
      const list = byClient.get(v.client_id) || [];
      list.push(v);
      byClient.set(v.client_id, list);
    });

    const today = new Date();
    const out: ClientPattern[] = [];

    byClient.forEach((vs, clientId) => {
      if (vs.length < 2) return;
      const sorted = [...vs].sort(
        (a, b) => new Date(a.visit_date).getTime() - new Date(b.visit_date).getTime()
      );
      const gaps: number[] = [];
      for (let i = 1; i < sorted.length; i++) {
        const g = differenceInDays(
          new Date(sorted[i].visit_date),
          new Date(sorted[i - 1].visit_date)
        );
        if (g > 0) gaps.push(g);
      }
      if (gaps.length === 0) return;
      const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      const variance = gaps.reduce((s, g) => s + Math.pow(g - avg, 2), 0) / gaps.length;
      const stdDev = Math.sqrt(variance);
      const last = sorted[sorted.length - 1];
      const predictedNext = addDays(new Date(last.visit_date), Math.round(avg));
      const daysUntil = differenceInDays(predictedNext, today);
      const consistency = Math.max(0, 100 - (stdDev / avg) * 100);
      const confidence = Math.round(Math.min(100, consistency * Math.min(1, gaps.length / 5)));

      let status: ClientPattern['status'];
      if (daysUntil < -3) status = 'overdue';
      else if (daysUntil <= 7) status = 'due-soon';
      else if (daysUntil <= 30) status = 'on-track';
      else status = 'fresh';

      const modules = Array.from(new Set(vs.map((v) => v.module_type || 'general')));

      out.push({
        clientId,
        clientName: last.client_name || 'Unknown',
        visits: sorted,
        count: sorted.length,
        avgGapDays: Math.round(avg),
        stdDevDays: Math.round(stdDev),
        lastVisit: last,
        predictedNext,
        daysUntil,
        cadence: cadenceLabel(avg),
        confidence,
        status,
        modules,
      });
    });

    return out.sort((a, b) => a.daysUntil - b.daysUntil);
  }, [visits]);

  const filtered = useMemo(
    () =>
      patterns.filter((p) => {
        if (filter !== 'all' && p.status !== filter) return false;
        if (search && !p.clientName.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      }),
    [patterns, filter, search]
  );

  const kpis = useMemo(() => {
    const overdue = patterns.filter((p) => p.status === 'overdue').length;
    const dueSoon = patterns.filter((p) => p.status === 'due-soon').length;
    const avgConfidence = patterns.length
      ? Math.round(patterns.reduce((s, p) => s + p.confidence, 0) / patterns.length)
      : 0;
    const recurring = patterns.filter((p) => p.cadence !== 'irregular').length;
    return { overdue, dueSoon, avgConfidence, recurring, total: patterns.length };
  }, [patterns]);

  const exportCSV = () => {
    const headers = [
      'Client', 'Visits', 'Cadence', 'Avg Gap (d)', 'StdDev (d)',
      'Last Visit', 'Predicted Next', 'Days Until', 'Status', 'Confidence %', 'Modules',
    ];
    const rows = filtered.map((p) => [
      `"${p.clientName.replace(/"/g, '""')}"`,
      p.count, p.cadence, p.avgGapDays, p.stdDevDays,
      format(new Date(p.lastVisit.visit_date), 'yyyy-MM-dd'),
      format(p.predictedNext, 'yyyy-MM-dd'),
      p.daysUntil, p.status, p.confidence,
      `"${p.modules.join(', ')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `visit-recurrence-${format(new Date(), 'yyyyMMdd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Repeat className="h-4 w-4 text-primary" />
            Recurrence & Predictive Maintenance
          </h2>
          <p className="text-xs text-muted-foreground">
            Detects visit cadence per client and predicts the next service date based on historical patterns.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={exportCSV} className="gap-1.5">
          <Download className="h-3.5 w-3.5" /> Export
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Card>
          <CardContent className="p-3">
            <div className="text-[10px] uppercase text-muted-foreground tracking-wide">Tracked Clients</div>
            <div className="text-xl font-bold mt-1">{kpis.total}</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">{kpis.recurring} with stable cadence</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="text-[10px] uppercase text-muted-foreground tracking-wide flex items-center gap-1">
              <AlertTriangle className="h-3 w-3 text-red-500" /> Overdue
            </div>
            <div className="text-xl font-bold mt-1 text-red-600">{kpis.overdue}</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">Past predicted date</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="text-[10px] uppercase text-muted-foreground tracking-wide flex items-center gap-1">
              <CalendarClock className="h-3 w-3 text-amber-500" /> Due This Week
            </div>
            <div className="text-xl font-bold mt-1 text-amber-600">{kpis.dueSoon}</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">Next 7 days</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="text-[10px] uppercase text-muted-foreground tracking-wide flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-primary" /> Avg Confidence
            </div>
            <div className="text-xl font-bold mt-1">{kpis.avgConfidence}%</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">Prediction reliability</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="text-[10px] uppercase text-muted-foreground tracking-wide flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-emerald-500" /> Recurring %
            </div>
            <div className="text-xl font-bold mt-1">
              {kpis.total ? Math.round((kpis.recurring / kpis.total) * 100) : 0}%
            </div>
            <div className="text-[10px] text-muted-foreground mt-0.5">Stable patterns</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-3 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search client..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-xs"
            />
          </div>
          {(['all', 'overdue', 'due-soon', 'on-track', 'fresh'] as const).map((f) => (
            <Button
              key={f}
              size="sm"
              variant={filter === f ? 'default' : 'outline'}
              onClick={() => setFilter(f)}
              className="h-8 text-xs capitalize"
            >
              {f.replace('-', ' ')}
            </Button>
          ))}
        </CardContent>
      </Card>

      {/* Pattern list */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Activity className="h-4 w-4" /> Client Service Patterns
            <Badge variant="secondary" className="text-[10px]">{filtered.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[560px]">
            <div className="divide-y">
              {filtered.length === 0 && (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  No recurring patterns detected. Clients need 2+ visits to be analyzed.
                </div>
              )}
              {filtered.map((p) => (
                <div
                  key={p.clientId}
                  className="p-3 hover:bg-muted/40 transition-colors cursor-pointer"
                  onClick={() => onOpenVisit?.(p.lastVisit)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <Building2 className="h-4 w-4 text-primary" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium truncate">{p.clientName}</span>
                          <Badge variant="outline" className={`text-[10px] capitalize ${statusColor[p.status]}`}>
                            {p.status.replace('-', ' ')}
                          </Badge>
                          <Badge variant="outline" className="text-[10px] capitalize">
                            {p.cadence}
                          </Badge>
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                          <span>{p.count} visits</span>
                          <span>Avg gap: <b className="text-foreground">{p.avgGapDays}d</b> (±{p.stdDevDays}d)</span>
                          <span>Last: {format(new Date(p.lastVisit.visit_date), 'dd MMM yyyy')}</span>
                          <span>Modules: {p.modules.join(', ')}</span>
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <div className="text-[11px]">
                            <span className="text-muted-foreground">Predicted next: </span>
                            <span className="font-semibold">{format(p.predictedNext, 'dd MMM yyyy')}</span>
                            <span
                              className={`ml-1.5 ${
                                p.daysUntil < 0 ? 'text-red-600' : p.daysUntil <= 7 ? 'text-amber-600' : 'text-muted-foreground'
                              }`}
                            >
                              ({p.daysUntil < 0 ? `${Math.abs(p.daysUntil)}d overdue` : `in ${p.daysUntil}d`})
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[10px] text-muted-foreground">Confidence</div>
                      <div className="flex items-center gap-1">
                        <div className="text-sm font-bold tabular-nums">{p.confidence}%</div>
                        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                      <div className="h-1 w-16 rounded-full bg-muted overflow-hidden mt-1">
                        <div
                          className="h-full bg-gradient-to-r from-primary to-violet-500"
                          style={{ width: `${p.confidence}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
};

export default VisitRecurrenceCenter;
