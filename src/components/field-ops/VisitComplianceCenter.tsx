import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { useFieldService, type FieldServiceVisit } from '@/hooks/useFieldService';
import {
  ShieldCheck, MapPin, PenTool, Camera, FileText, LogIn, LogOut,
  AlertTriangle, CheckCircle2, Search, Download, ShieldAlert,
} from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';

interface Props { onOpenVisit?: (v: FieldServiceVisit) => void }

type CheckKey = 'checkin' | 'checkout' | 'signature' | 'photos' | 'report' | 'geofence';
interface Check { key: CheckKey; label: string; pass: boolean; icon: any; weight: number }

const WEIGHTS: Record<CheckKey, number> = {
  checkin: 20, checkout: 20, signature: 20, photos: 15, report: 15, geofence: 10,
};

function evaluate(v: FieldServiceVisit): { checks: Check[]; score: number; status: 'compliant' | 'partial' | 'breach' } {
  const hasCheckIn = !!v.check_in_time && v.check_in_lat != null;
  const hasCheckOut = !!v.check_out_time && v.check_out_lat != null;
  const hasSig = !!v.customer_signature || !!v.customer_signature_url;
  const hasPhotos = (v.visit_images?.length ?? 0) > 0;
  const hasReport = !!(v.work_done_summary || v.report_notes);
  // Geofence: in/out coords within ~5km
  let geofencePass = true;
  if (v.check_in_lat != null && v.check_out_lat != null && v.check_in_lng != null && v.check_out_lng != null) {
    const R = 6371;
    const dLat = (v.check_out_lat - v.check_in_lat) * Math.PI / 180;
    const dLng = (v.check_out_lng - v.check_in_lng) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(v.check_in_lat * Math.PI / 180) * Math.cos(v.check_out_lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    const d = 2 * R * Math.asin(Math.sqrt(a));
    geofencePass = d <= 5;
  } else if (!hasCheckIn || !hasCheckOut) {
    geofencePass = false;
  }

  const checks: Check[] = [
    { key: 'checkin', label: 'GPS Check-in', pass: hasCheckIn, icon: LogIn, weight: WEIGHTS.checkin },
    { key: 'checkout', label: 'GPS Check-out', pass: hasCheckOut, icon: LogOut, weight: WEIGHTS.checkout },
    { key: 'signature', label: 'Customer Signature', pass: hasSig, icon: PenTool, weight: WEIGHTS.signature },
    { key: 'photos', label: 'Site Photos', pass: hasPhotos, icon: Camera, weight: WEIGHTS.photos },
    { key: 'report', label: 'Work Report', pass: hasReport, icon: FileText, weight: WEIGHTS.report },
    { key: 'geofence', label: 'Geofence (≤5km)', pass: geofencePass, icon: MapPin, weight: WEIGHTS.geofence },
  ];
  const score = checks.reduce((s, c) => s + (c.pass ? c.weight : 0), 0);
  const status = score >= 90 ? 'compliant' : score >= 60 ? 'partial' : 'breach';
  return { checks, score, status };
}

const STATUS_STYLES: Record<string, string> = {
  compliant: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30',
  partial: 'bg-amber-500/10 text-amber-600 border-amber-500/30',
  breach: 'bg-rose-500/10 text-rose-600 border-rose-500/30',
};

const VisitComplianceCenter: React.FC<Props> = ({ onOpenVisit }) => {
  const { visits } = useFieldService();
  const [filter, setFilter] = useState<'all' | 'compliant' | 'partial' | 'breach'>('all');
  const [search, setSearch] = useState('');

  const completed = useMemo(() => visits.filter(v => ['completed', 'closed', 'verified'].includes(v.status)), [visits]);

  const evaluated = useMemo(() => completed.map(v => ({ v, ...evaluate(v) })), [completed]);

  const kpis = useMemo(() => {
    const total = evaluated.length || 1;
    const compliant = evaluated.filter(e => e.status === 'compliant').length;
    const breach = evaluated.filter(e => e.status === 'breach').length;
    const partial = evaluated.filter(e => e.status === 'partial').length;
    const avg = Math.round(evaluated.reduce((s, e) => s + e.score, 0) / total);
    const checkFails: Record<CheckKey, number> = { checkin: 0, checkout: 0, signature: 0, photos: 0, report: 0, geofence: 0 };
    evaluated.forEach(e => e.checks.forEach(c => { if (!c.pass) checkFails[c.key]++; }));
    return { total: evaluated.length, compliant, partial, breach, avg, checkFails };
  }, [evaluated]);

  const filtered = useMemo(() => {
    return evaluated
      .filter(e => filter === 'all' || e.status === filter)
      .filter(e => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (e.v.visit_title || '').toLowerCase().includes(q)
          || (e.v.client_name || '').toLowerCase().includes(q)
          || (e.v.engineer_name || '').toLowerCase().includes(q);
      })
      .sort((a, b) => a.score - b.score);
  }, [evaluated, filter, search]);

  const exportCsv = () => {
    const rows = [
      ['Visit', 'Client', 'Engineer', 'Date', 'Score', 'Status', 'CheckIn', 'CheckOut', 'Signature', 'Photos', 'Report', 'Geofence'],
      ...evaluated.map(e => [
        e.v.visit_title || e.v.id,
        e.v.client_name || '',
        e.v.engineer_name || '',
        e.v.visit_date,
        String(e.score),
        e.status,
        ...e.checks.map(c => c.pass ? 'PASS' : 'FAIL'),
      ]),
    ];
    const csv = rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `visit-compliance-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="border-border/60 bg-gradient-to-br from-emerald-500/5 via-background to-primary/5">
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-emerald-500 to-primary flex items-center justify-center">
              <ShieldCheck className="h-4 w-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-semibold">Compliance & Audit Center</div>
              <div className="text-[11px] text-muted-foreground">
                Scores every completed visit against the 6-point evidence checklist.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search visit, client, engineer…"
                className="h-8 pl-7 w-56 text-xs"
              />
            </div>
            <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5" onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Card><CardContent className="p-3">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Audited Visits</div>
          <div className="text-2xl font-bold">{kpis.total}</div>
        </CardContent></Card>
        <Card><CardContent className="p-3">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Avg Score</div>
          <div className="text-2xl font-bold">{kpis.avg}<span className="text-xs text-muted-foreground">/100</span></div>
          <Progress value={kpis.avg} className="h-1 mt-1.5" />
        </CardContent></Card>
        <Card><CardContent className="p-3">
          <div className="text-[10px] uppercase tracking-wide text-emerald-600">Compliant</div>
          <div className="text-2xl font-bold text-emerald-600">{kpis.compliant}</div>
        </CardContent></Card>
        <Card><CardContent className="p-3">
          <div className="text-[10px] uppercase tracking-wide text-amber-600">Partial</div>
          <div className="text-2xl font-bold text-amber-600">{kpis.partial}</div>
        </CardContent></Card>
        <Card><CardContent className="p-3">
          <div className="text-[10px] uppercase tracking-wide text-rose-600">Breaches</div>
          <div className="text-2xl font-bold text-rose-600">{kpis.breach}</div>
        </CardContent></Card>
      </div>

      {/* Top failure modes */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-500" /> Top Evidence Gaps
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {(Object.entries(kpis.checkFails) as [CheckKey, number][])
            .sort((a, b) => b[1] - a[1])
            .map(([key, count]) => {
              const labels: Record<CheckKey, string> = {
                checkin: 'GPS Check-in', checkout: 'GPS Check-out', signature: 'Signature',
                photos: 'Photos', report: 'Work Report', geofence: 'Geofence',
              };
              const pct = kpis.total ? Math.round((count / kpis.total) * 100) : 0;
              return (
                <div key={key} className="rounded-lg border bg-card p-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{labels[key]}</span>
                    <span className="text-muted-foreground">{count} ({pct}%)</span>
                  </div>
                  <Progress value={pct} className="h-1 mt-1.5" />
                </div>
              );
            })}
        </CardContent>
      </Card>

      {/* Filter chips */}
      <div className="flex flex-wrap gap-1.5">
        {(['all', 'breach', 'partial', 'compliant'] as const).map(f => (
          <Button
            key={f}
            size="sm" variant={filter === f ? 'default' : 'outline'}
            className="h-7 text-[11px] capitalize"
            onClick={() => setFilter(f)}
          >
            {f} {f !== 'all' && `(${f === 'breach' ? kpis.breach : f === 'partial' ? kpis.partial : kpis.compliant})`}
          </Button>
        ))}
      </div>

      {/* Audit list */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Audit Trail — {filtered.length} visit{filtered.length === 1 ? '' : 's'}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              <CheckCircle2 className="h-6 w-6 mx-auto mb-2 text-emerald-500" />
              No visits match this filter.
            </div>
          ) : (
            <div className="divide-y">
              {filtered.slice(0, 100).map(({ v, checks, score, status }) => (
                <button
                  key={v.id}
                  onClick={() => onOpenVisit?.(v)}
                  className="w-full text-left p-3 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium truncate">
                        {v.visit_title || 'Untitled visit'}
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {v.client_name || '—'} · {v.engineer_name || 'Unassigned'} ·{' '}
                        {v.check_out_time ? formatDistanceToNow(parseISO(v.check_out_time), { addSuffix: true }) : v.visit_date}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-lg font-bold tabular-nums">{score}</span>
                      <Badge variant="outline" className={`text-[10px] capitalize ${STATUS_STYLES[status]}`}>
                        {status === 'breach' && <AlertTriangle className="h-2.5 w-2.5 mr-1" />}
                        {status}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {checks.map(c => {
                      const Icon = c.icon;
                      return (
                        <div
                          key={c.key}
                          className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] border ${
                            c.pass
                              ? 'bg-emerald-500/5 text-emerald-600 border-emerald-500/20'
                              : 'bg-rose-500/5 text-rose-600 border-rose-500/20'
                          }`}
                        >
                          <Icon className="h-2.5 w-2.5" />
                          {c.label}
                        </div>
                      );
                    })}
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default VisitComplianceCenter;
