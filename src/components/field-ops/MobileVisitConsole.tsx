import React, { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  MapPin, Navigation, LogIn, LogOut, Phone, Clock, CheckCircle2,
  AlertCircle, Camera, Route, Smartphone, Loader2, ChevronRight,
  Signal, Battery,
} from 'lucide-react';
import { useFieldService, type FieldServiceVisit } from '@/hooks/useFieldService';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { format, isToday, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

interface Props {
  onOpenVisit?: (v: FieldServiceVisit) => void;
}

const STATUS_TINT: Record<string, string> = {
  scheduled: 'bg-slate-100 text-slate-700 border-slate-200',
  assigned: 'bg-blue-50 text-blue-700 border-blue-200',
  in_transit: 'bg-amber-50 text-amber-700 border-amber-200',
  on_site: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-violet-50 text-violet-700 border-violet-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

const PRIO_TINT: Record<string, string> = {
  critical: 'bg-rose-500',
  high: 'bg-orange-500',
  medium: 'bg-amber-400',
  low: 'bg-slate-400',
};

const getGeo = (): Promise<{ lat: number; lng: number } | null> =>
  new Promise((res) => {
    if (!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition(
      (p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => res(null),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  });

const MobileVisitConsole: React.FC<Props> = ({ onOpenVisit }) => {
  const { user } = useAuth();
  const { visits, updateVisit } = useFieldService();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [reportText, setReportText] = useState('');

  const mine = useMemo(
    () =>
      visits
        .filter((v) => v.assigned_user_id === user?.id || v.created_by === user?.id)
        .filter((v) => isToday(parseISO(v.visit_date)))
        .sort((a, b) => (a.scheduled_time || '').localeCompare(b.scheduled_time || '')),
    [visits, user?.id]
  );

  const upcoming = useMemo(
    () =>
      visits
        .filter((v) => v.assigned_user_id === user?.id && !isToday(parseISO(v.visit_date)))
        .filter((v) => new Date(v.visit_date) > new Date())
        .sort((a, b) => a.visit_date.localeCompare(b.visit_date))
        .slice(0, 6),
    [visits, user?.id]
  );

  const stats = useMemo(() => {
    const done = mine.filter((v) => v.status === 'completed').length;
    const onSite = mine.filter((v) => v.status === 'on_site').length;
    const transit = mine.filter((v) => v.status === 'in_transit').length;
    return { total: mine.length, done, onSite, transit };
  }, [mine]);

  const start = async (v: FieldServiceVisit) => {
    setBusyId(v.id);
    await updateVisit.mutateAsync({ id: v.id, status: 'in_transit' });
    setBusyId(null);
  };

  const checkIn = async (v: FieldServiceVisit) => {
    setBusyId(v.id);
    const geo = await getGeo();
    await updateVisit.mutateAsync({
      id: v.id,
      status: 'on_site',
      check_in_time: new Date().toISOString(),
      check_in_lat: geo?.lat ?? null,
      check_in_lng: geo?.lng ?? null,
    });
    if (!geo) toast.warning('Checked in without GPS coordinates');
    setBusyId(null);
  };

  const checkOut = async (v: FieldServiceVisit) => {
    setBusyId(v.id);
    const geo = await getGeo();
    await updateVisit.mutateAsync({
      id: v.id,
      status: 'completed',
      check_out_time: new Date().toISOString(),
      check_out_lat: geo?.lat ?? null,
      check_out_lng: geo?.lng ?? null,
    });
    setBusyId(null);
  };

  const saveReport = async (v: FieldServiceVisit) => {
    if (!reportText.trim()) {
      toast.error('Please add report notes');
      return;
    }
    setBusyId(v.id);
    await updateVisit.mutateAsync({
      id: v.id,
      report_notes: reportText,
      work_done_summary: reportText,
    });
    setActiveReportId(null);
    setReportText('');
    setBusyId(null);
  };

  return (
    <div className="grid lg:grid-cols-[380px_1fr] gap-4">
      {/* Mobile-style phone frame */}
      <div className="lg:sticky lg:top-4 lg:self-start">
        <div className="mx-auto w-full max-w-[380px] rounded-[2.2rem] border-[10px] border-slate-900 bg-slate-900 shadow-2xl overflow-hidden">
          {/* status bar */}
          <div className="flex items-center justify-between px-5 py-2 bg-slate-900 text-white text-[10px]">
            <span className="font-semibold">{format(new Date(), 'HH:mm')}</span>
            <div className="flex items-center gap-1">
              <Signal className="h-3 w-3" />
              <span>5G</span>
              <Battery className="h-3 w-3 ml-1" />
              <span>87%</span>
            </div>
          </div>

          <div className="bg-gradient-to-b from-primary/10 via-background to-background min-h-[560px] max-h-[680px] overflow-y-auto p-3 space-y-3">
            {/* header */}
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary to-violet-600 flex items-center justify-center">
                <Smartphone className="h-4 w-4 text-primary-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] text-muted-foreground leading-tight">Field Console</p>
                <p className="text-xs font-semibold truncate">
                  Hi, {user?.user_metadata?.full_name || 'Engineer'}
                </p>
              </div>
              <Badge variant="outline" className="text-[9px] gap-1">
                <CheckCircle2 className="h-2.5 w-2.5 text-emerald-600" /> Online
              </Badge>
            </div>

            {/* quick stats */}
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { label: 'Today', value: stats.total, tint: 'from-slate-500/15 to-slate-500/5' },
                { label: 'Transit', value: stats.transit, tint: 'from-amber-500/15 to-amber-500/5' },
                { label: 'On-Site', value: stats.onSite, tint: 'from-emerald-500/15 to-emerald-500/5' },
                { label: 'Done', value: stats.done, tint: 'from-violet-500/15 to-violet-500/5' },
              ].map((s) => (
                <div
                  key={s.label}
                  className={cn(
                    'rounded-lg p-2 bg-gradient-to-br border border-border/40 text-center',
                    s.tint
                  )}
                >
                  <p className="text-base font-bold tabular-nums">{s.value}</p>
                  <p className="text-[9px] text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>

            {/* today's route */}
            <Card className="border-border/60">
              <CardContent className="p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold flex items-center gap-1">
                    <Route className="h-3 w-3" /> Today's Route
                  </p>
                  <span className="text-[9px] text-muted-foreground">{mine.length} stops</span>
                </div>
                {mine.length === 0 ? (
                  <p className="text-[10px] text-muted-foreground text-center py-3">
                    No visits scheduled today
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {mine.slice(0, 5).map((v, i) => (
                      <button
                        key={v.id}
                        onClick={() => onOpenVisit?.(v)}
                        className="w-full flex items-center gap-2 rounded-md p-1.5 hover:bg-muted/50 text-left transition"
                      >
                        <div className="flex flex-col items-center">
                          <div className="h-5 w-5 rounded-full bg-primary/15 text-primary text-[9px] font-bold flex items-center justify-center">
                            {i + 1}
                          </div>
                          {i < Math.min(mine.length, 5) - 1 && (
                            <div className="w-px h-3 bg-border mt-0.5" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] font-medium truncate">
                            {v.visit_title || v.client_name || 'Visit'}
                          </p>
                          <p className="text-[9px] text-muted-foreground truncate">
                            {v.scheduled_time?.slice(0, 5) || '--:--'} ·{' '}
                            {v.location_name || v.location || 'No location'}
                          </p>
                        </div>
                        <span
                          className={cn('h-1.5 w-1.5 rounded-full', PRIO_TINT[v.priority] || PRIO_TINT.medium)}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* upcoming */}
            {upcoming.length > 0 && (
              <Card className="border-border/60">
                <CardContent className="p-3 space-y-1.5">
                  <p className="text-[11px] font-semibold flex items-center gap-1">
                    <Clock className="h-3 w-3" /> Upcoming
                  </p>
                  {upcoming.slice(0, 3).map((v) => (
                    <button
                      key={v.id}
                      onClick={() => onOpenVisit?.(v)}
                      className="w-full flex items-center justify-between rounded-md p-1 hover:bg-muted/50 text-left"
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] font-medium truncate">
                          {v.visit_title || v.client_name || 'Visit'}
                        </p>
                        <p className="text-[9px] text-muted-foreground">
                          {format(parseISO(v.visit_date), 'EEE, MMM d')}
                        </p>
                      </div>
                      <ChevronRight className="h-3 w-3 text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
        <p className="text-[10px] text-center text-muted-foreground mt-2">
          Mobile field execution preview
        </p>
      </div>

      {/* Active execution panel */}
      <div className="space-y-3">
        <div className="flex items-end justify-between">
          <div>
            <h3 className="text-base font-semibold">Field Execution Console</h3>
            <p className="text-xs text-muted-foreground">
              GPS check-in/out, live status, on-site reporting for today's visits
            </p>
          </div>
          <Badge variant="outline" className="text-[10px] gap-1">
            <MapPin className="h-3 w-3" /> GPS-aware
          </Badge>
        </div>

        {mine.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-10 text-center text-muted-foreground">
              <Navigation className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm font-medium">No visits scheduled for today</p>
              <p className="text-xs">Assigned visits for today will appear here for execution.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {mine.map((v) => {
              const status = v.status;
              const canStart = status === 'scheduled' || status === 'assigned';
              const canCheckIn = status === 'in_transit' || status === 'assigned' || status === 'scheduled';
              const canCheckOut = status === 'on_site';
              const isDone = status === 'completed';
              return (
                <Card
                  key={v.id}
                  className={cn(
                    'border-border/60 transition-all',
                    status === 'on_site' && 'border-emerald-300 bg-emerald-50/30',
                    status === 'in_transit' && 'border-amber-300 bg-amber-50/30'
                  )}
                >
                  <CardContent className="p-3 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2 min-w-0 flex-1">
                        <span
                          className={cn(
                            'mt-1 h-2 w-2 rounded-full shrink-0',
                            PRIO_TINT[v.priority] || PRIO_TINT.medium
                          )}
                        />
                        <div className="min-w-0">
                          <button
                            onClick={() => onOpenVisit?.(v)}
                            className="text-sm font-semibold hover:underline text-left"
                          >
                            {v.visit_title || v.client_name || 'Untitled visit'}
                          </button>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground mt-0.5">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {v.scheduled_time?.slice(0, 5) || '—'}
                            </span>
                            {v.location_name || v.location ? (
                              <span className="flex items-center gap-1 truncate">
                                <MapPin className="h-3 w-3" />
                                {v.location_name || v.location}
                              </span>
                            ) : null}
                            <span className="capitalize">{v.visit_type}</span>
                          </div>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={cn('text-[10px] capitalize shrink-0', STATUS_TINT[status])}
                      >
                        {status.replace('_', ' ')}
                      </Badge>
                    </div>

                    {/* Timestamps row */}
                    {(v.check_in_time || v.check_out_time) && (
                      <div className="grid grid-cols-2 gap-2 rounded-md bg-muted/40 p-2 text-[10px]">
                        <div>
                          <p className="text-muted-foreground">Check-in</p>
                          <p className="font-medium">
                            {v.check_in_time
                              ? format(parseISO(v.check_in_time), 'HH:mm:ss')
                              : '—'}
                          </p>
                          {v.check_in_lat && (
                            <p className="text-[9px] text-muted-foreground">
                              {v.check_in_lat.toFixed(4)}, {v.check_in_lng?.toFixed(4)}
                            </p>
                          )}
                        </div>
                        <div>
                          <p className="text-muted-foreground">Check-out</p>
                          <p className="font-medium">
                            {v.check_out_time
                              ? format(parseISO(v.check_out_time), 'HH:mm:ss')
                              : '—'}
                          </p>
                          {v.check_out_lat && (
                            <p className="text-[9px] text-muted-foreground">
                              {v.check_out_lat.toFixed(4)}, {v.check_out_lng?.toFixed(4)}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Action row */}
                    {!isDone && (
                      <div className="flex flex-wrap gap-1.5">
                        {canStart && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-[11px]"
                            disabled={busyId === v.id}
                            onClick={() => start(v)}
                          >
                            <Navigation className="h-3 w-3 mr-1" /> Start travel
                          </Button>
                        )}
                        {canCheckIn && (
                          <Button
                            size="sm"
                            className="h-7 text-[11px] bg-emerald-600 hover:bg-emerald-700"
                            disabled={busyId === v.id}
                            onClick={() => checkIn(v)}
                          >
                            {busyId === v.id ? (
                              <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                            ) : (
                              <LogIn className="h-3 w-3 mr-1" />
                            )}
                            Check in
                          </Button>
                        )}
                        {canCheckOut && (
                          <>
                            <Button
                              size="sm"
                              className="h-7 text-[11px] bg-violet-600 hover:bg-violet-700"
                              disabled={busyId === v.id}
                              onClick={() => checkOut(v)}
                            >
                              {busyId === v.id ? (
                                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                              ) : (
                                <LogOut className="h-3 w-3 mr-1" />
                              )}
                              Check out
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-[11px]"
                              onClick={() => {
                                setActiveReportId(v.id === activeReportId ? null : v.id);
                                setReportText(v.report_notes || '');
                              }}
                            >
                              <Camera className="h-3 w-3 mr-1" /> Report
                            </Button>
                          </>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 text-[11px] ml-auto"
                          onClick={() => onOpenVisit?.(v)}
                        >
                          Details <ChevronRight className="h-3 w-3 ml-0.5" />
                        </Button>
                      </div>
                    )}

                    {/* Inline report */}
                    {activeReportId === v.id && (
                      <div className="space-y-2 pt-2 border-t border-border/50">
                        <Textarea
                          value={reportText}
                          onChange={(e) => setReportText(e.target.value)}
                          placeholder="Work done, parts used, customer feedback..."
                          className="text-xs min-h-[80px]"
                        />
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-[11px]"
                            onClick={() => setActiveReportId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            className="h-7 text-[11px]"
                            disabled={busyId === v.id}
                            onClick={() => saveReport(v)}
                          >
                            Save report
                          </Button>
                        </div>
                      </div>
                    )}

                    {isDone && v.work_done_summary && (
                      <div className="rounded-md bg-violet-50/60 border border-violet-200/60 p-2 text-[11px]">
                        <p className="font-medium text-violet-900 flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Completed
                        </p>
                        <p className="text-violet-800/80 mt-0.5 line-clamp-2">
                          {v.work_done_summary}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <Card className="border-dashed bg-muted/20">
          <CardContent className="p-3 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Check-in/out captures live GPS coordinates when the browser permits. Coordinates are
              stored on the visit for distance reconciliation and audit trail. Offline submissions
              are queued by the PWA layer and synced on reconnect.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default MobileVisitConsole;
