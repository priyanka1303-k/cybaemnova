import React, { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Inbox, AlertTriangle, FileText, ClipboardCheck, Clock, MapPin,
  Bell, CheckCircle2, ChevronRight, Calendar, Zap, Flame, Filter,
} from 'lucide-react';
import { useFieldService, type FieldServiceVisit } from '@/hooks/useFieldService';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { format, isToday, isPast, isTomorrow, parseISO, formatDistanceToNow } from 'date-fns';

interface Props {
  onOpenVisit?: (v: FieldServiceVisit) => void;
}

type BucketKey = 'overdue' | 'today' | 'approvals' | 'missing_mom' | 'upcoming' | 'no_signoff';

interface InboxItem {
  bucket: BucketKey;
  visit: FieldServiceVisit;
  reason: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
}

const BUCKET_META: Record<BucketKey, { label: string; icon: React.ElementType; tint: string; tone: string }> = {
  overdue: { label: 'Overdue', icon: AlertTriangle, tint: 'text-rose-600 bg-rose-50 border-rose-200', tone: 'rose' },
  today: { label: "Today's run", icon: Calendar, tint: 'text-blue-600 bg-blue-50 border-blue-200', tone: 'blue' },
  approvals: { label: 'Awaiting approval', icon: ClipboardCheck, tint: 'text-amber-600 bg-amber-50 border-amber-200', tone: 'amber' },
  missing_mom: { label: 'Missing MOM', icon: FileText, tint: 'text-orange-600 bg-orange-50 border-orange-200', tone: 'orange' },
  upcoming: { label: 'Upcoming', icon: Clock, tint: 'text-violet-600 bg-violet-50 border-violet-200', tone: 'violet' },
  no_signoff: { label: 'No signature', icon: CheckCircle2, tint: 'text-slate-600 bg-slate-50 border-slate-200', tone: 'slate' },
};

const SEVERITY_DOT: Record<string, string> = {
  critical: 'bg-rose-500',
  high: 'bg-orange-500',
  medium: 'bg-amber-400',
  low: 'bg-slate-400',
};

const VisitInbox: React.FC<Props> = ({ onOpenVisit }) => {
  const { visits } = useFieldService();
  const { user } = useAuth();
  const [filter, setFilter] = useState<BucketKey | 'all'>('all');

  const items = useMemo<InboxItem[]>(() => {
    const uid = user?.id;
    const now = new Date();
    const out: InboxItem[] = [];
    visits.forEach((v) => {
      const isMine =
        v.assigned_user_id === uid || v.created_by === uid || v.assigned_by === uid;
      if (!isMine) return;

      const vDate = parseISO(v.visit_date);

      // Overdue
      if (
        isPast(vDate) &&
        !isToday(vDate) &&
        !['completed', 'cancelled'].includes(v.status)
      ) {
        out.push({
          bucket: 'overdue',
          visit: v,
          reason: `Scheduled ${formatDistanceToNow(vDate)} ago — still ${v.status}`,
          severity: v.priority === 'critical' ? 'critical' : 'high',
        });
        return;
      }

      // Today
      if (isToday(vDate) && !['completed', 'cancelled'].includes(v.status)) {
        out.push({
          bucket: 'today',
          visit: v,
          reason: v.scheduled_time
            ? `Today at ${v.scheduled_time.slice(0, 5)} — ${v.status.replace('_', ' ')}`
            : `Scheduled today — ${v.status.replace('_', ' ')}`,
          severity: v.priority === 'critical' ? 'critical' : 'high',
        });
      }

      // Approvals (creator awaits)
      if (v.approval_status === 'pending' && v.created_by === uid) {
        out.push({
          bucket: 'approvals',
          visit: v,
          reason: 'Pending manager approval',
          severity: 'medium',
        });
      }

      // Missing MOM
      if (
        v.status === 'completed' &&
        !v.work_done_summary &&
        !v.report_notes &&
        v.assigned_user_id === uid
      ) {
        out.push({
          bucket: 'missing_mom',
          visit: v,
          reason: 'Completed without MOM — log meeting notes',
          severity: 'medium',
        });
      }

      // Missing signature
      if (
        v.status === 'completed' &&
        !v.customer_signature &&
        v.assigned_user_id === uid
      ) {
        out.push({
          bucket: 'no_signoff',
          visit: v,
          reason: 'Completed without customer signature',
          severity: 'low',
        });
      }

      // Upcoming (next 3 days, mine)
      if (
        v.assigned_user_id === uid &&
        !['completed', 'cancelled'].includes(v.status) &&
        !isPast(vDate) &&
        !isToday(vDate) &&
        (vDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24) <= 3
      ) {
        out.push({
          bucket: 'upcoming',
          visit: v,
          reason: isTomorrow(vDate)
            ? 'Tomorrow — review and prep'
            : `In ${formatDistanceToNow(vDate)}`,
          severity: 'low',
        });
      }
    });

    // Sort by severity then date
    const sevRank = { critical: 0, high: 1, medium: 2, low: 3 };
    return out.sort((a, b) => sevRank[a.severity] - sevRank[b.severity]);
  }, [visits, user?.id]);

  const buckets = useMemo(() => {
    const m: Record<BucketKey, number> = {
      overdue: 0,
      today: 0,
      approvals: 0,
      missing_mom: 0,
      upcoming: 0,
      no_signoff: 0,
    };
    items.forEach((i) => (m[i.bucket] += 1));
    return m;
  }, [items]);

  const filtered = filter === 'all' ? items : items.filter((i) => i.bucket === filter);

  return (
    <div className="grid lg:grid-cols-[260px_1fr] gap-4">
      {/* Bucket sidebar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <p className="text-xs font-semibold flex items-center gap-1.5">
            <Inbox className="h-3.5 w-3.5" /> Inbox
          </p>
          <Badge variant="outline" className="text-[10px]">{items.length} items</Badge>
        </div>

        <button
          onClick={() => setFilter('all')}
          className={cn(
            'w-full flex items-center gap-2 p-2 rounded-lg border text-left transition',
            filter === 'all'
              ? 'bg-primary/10 border-primary/30'
              : 'border-border/40 hover:bg-muted/50'
          )}
        >
          <div className="h-7 w-7 rounded-md bg-primary/10 text-primary flex items-center justify-center">
            <Bell className="h-3.5 w-3.5" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-medium">All actions</p>
            <p className="text-[10px] text-muted-foreground">Across all buckets</p>
          </div>
          <span className="text-xs font-bold tabular-nums">{items.length}</span>
        </button>

        {(Object.keys(BUCKET_META) as BucketKey[]).map((k) => {
          const M = BUCKET_META[k];
          const count = buckets[k];
          return (
            <button
              key={k}
              onClick={() => setFilter(k)}
              disabled={count === 0}
              className={cn(
                'w-full flex items-center gap-2 p-2 rounded-lg border text-left transition disabled:opacity-50',
                filter === k
                  ? 'bg-primary/10 border-primary/30'
                  : 'border-border/40 hover:bg-muted/50'
              )}
            >
              <div className={cn('h-7 w-7 rounded-md flex items-center justify-center border', M.tint)}>
                <M.icon className="h-3.5 w-3.5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate">{M.label}</p>
              </div>
              <span className={cn(
                'text-xs font-bold tabular-nums',
                count > 0 ? 'text-foreground' : 'text-muted-foreground'
              )}>
                {count}
              </span>
            </button>
          );
        })}

        <Card className="border-dashed bg-muted/20 mt-3">
          <CardContent className="p-3 flex items-start gap-2">
            <Zap className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Inbox auto-aggregates overdue visits, missing MOMs, approvals you raised, and the
              next 3 days of your route — no manual triage needed.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* List */}
      <Card className="border-border/60 overflow-hidden flex flex-col">
        <div className="px-3 py-2 border-b border-border/50 flex items-center justify-between bg-muted/20">
          <div className="flex items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-muted-foreground" />
            <p className="text-xs font-medium capitalize">
              {filter === 'all' ? 'All actions' : BUCKET_META[filter].label}
            </p>
            <Badge variant="secondary" className="text-[10px]">{filtered.length}</Badge>
          </div>
          {filtered.some((i) => i.severity === 'critical') && (
            <Badge className="text-[10px] gap-1 bg-rose-100 text-rose-700 hover:bg-rose-100">
              <Flame className="h-2.5 w-2.5" /> Critical items
            </Badge>
          )}
        </div>

        <ScrollArea className="h-[560px]">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-muted-foreground">
              <CheckCircle2 className="h-10 w-10 mx-auto mb-2 opacity-30 text-emerald-500" />
              <p className="text-sm font-medium">Inbox zero — nothing pending</p>
              <p className="text-xs">All your visit actions are up to date.</p>
            </div>
          ) : (
            <div className="divide-y divide-border/40">
              {filtered.map((it, i) => {
                const M = BUCKET_META[it.bucket];
                const v = it.visit;
                return (
                  <button
                    key={`${v.id}-${it.bucket}-${i}`}
                    onClick={() => onOpenVisit?.(v)}
                    className="w-full p-3 flex items-start gap-3 hover:bg-muted/30 text-left transition"
                  >
                    <span
                      className={cn('mt-1.5 h-2 w-2 rounded-full shrink-0', SEVERITY_DOT[it.severity])}
                    />
                    <div className={cn('h-8 w-8 rounded-lg flex items-center justify-center border shrink-0', M.tint)}>
                      <M.icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold truncate">
                          {v.visit_title || v.client_name || 'Untitled visit'}
                        </p>
                        <Badge variant="outline" className="text-[9px] capitalize">
                          {M.label}
                        </Badge>
                        {v.priority === 'critical' && (
                          <Badge variant="destructive" className="text-[9px]">CRITICAL</Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{it.reason}</p>
                      <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground">
                        <span className="flex items-center gap-0.5">
                          <Calendar className="h-2.5 w-2.5" />
                          {format(parseISO(v.visit_date), 'MMM d')}
                        </span>
                        {v.location_name || v.location ? (
                          <span className="flex items-center gap-0.5 truncate max-w-[200px]">
                            <MapPin className="h-2.5 w-2.5" />
                            {v.location_name || v.location}
                          </span>
                        ) : null}
                        <span className="capitalize">{v.visit_type}</span>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </Card>
    </div>
  );
};

export default VisitInbox;
