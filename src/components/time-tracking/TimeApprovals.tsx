import React, { useState, useMemo, forwardRef } from 'react';
import { TimeEntry } from '@/hooks/useTimeEntries';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { CheckCircle2, XCircle, Clock, AlertTriangle, Shield } from 'lucide-react';
import { format } from 'date-fns';
import { EmptyState } from '@/components/common/EmptyState';
import { UseMutationResult } from '@tanstack/react-query';

interface TimeApprovalsProps {
  entries: TimeEntry[];
  approveEntry: UseMutationResult<any, Error, { id: string; action: 'approved' | 'rejected'; reason?: string }>;
  isAdmin: boolean;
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

const STATUS_STYLES: Record<string, { badge: string; icon: any }> = {
  pending: { badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300', icon: Clock },
  approved: { badge: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300', icon: CheckCircle2 },
  rejected: { badge: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300', icon: XCircle },
};

const TimeApprovals: React.FC<TimeApprovalsProps> = ({ entries, approveEntry, isAdmin }) => {
  const [rejectDialog, setRejectDialog] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return entries;
    return entries.filter(e => e.approval_status === statusFilter);
  }, [entries, statusFilter]);

  const counts = useMemo(() => ({
    pending: entries.filter(e => e.approval_status === 'pending').length,
    approved: entries.filter(e => e.approval_status === 'approved').length,
    rejected: entries.filter(e => e.approval_status === 'rejected').length,
  }), [entries]);

  const handleReject = () => {
    if (!rejectDialog) return;
    approveEntry.mutate({ id: rejectDialog, action: 'rejected', reason: rejectReason }, {
      onSuccess: () => { setRejectDialog(null); setRejectReason(''); },
    });
  };

  return (
    <div className="space-y-3">
      {/* Status filter bar */}
      <div className="flex items-center gap-2">
        {(['all', 'pending', 'approved', 'rejected'] as const).map(s => (
          <Button key={s} variant={statusFilter === s ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter(s)}
            className="h-8 text-xs capitalize gap-1.5">
            {s !== 'all' && <span className={cn('w-2 h-2 rounded-full', s === 'pending' ? 'bg-amber-500' : s === 'approved' ? 'bg-green-500' : 'bg-red-500')} />}
            {s === 'all' ? 'All' : s} {s !== 'all' && `(${counts[s]})`}
          </Button>
        ))}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-2.5">
        {[
          { label: 'Pending Review', value: counts.pending, color: 'text-amber-600 dark:text-amber-400', icon: Clock },
          { label: 'Approved', value: counts.approved, color: 'text-green-600 dark:text-green-400', icon: CheckCircle2 },
          { label: 'Rejected', value: counts.rejected, color: 'text-destructive', icon: XCircle },
        ].map(s => (
          <div key={s.label} className="flex items-center gap-2.5 p-3 rounded-lg border border-border/50 bg-card">
            <div className="p-2 rounded-md bg-muted/50"><s.icon className={cn('h-4 w-4', s.color)} /></div>
            <div>
              <p className={cn('text-xl font-bold tabular-nums leading-none', s.color)}>{s.value}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Entries list */}
      <div className="bg-card border rounded-lg">
        <div className="px-4 py-2.5 border-b border-border/50">
          <h3 className="text-xs font-semibold flex items-center gap-1.5"><Shield className="h-3.5 w-3.5" />Approval Queue</h3>
        </div>
        {filtered.length === 0 ? (
          <EmptyState icon={CheckCircle2} title="No entries" description="No entries match the selected filter." />
        ) : (
          <div className="divide-y divide-border/50">
            {filtered.map(entry => {
              const status = STATUS_STYLES[entry.approval_status] || STATUS_STYLES.pending;
              const StatusIcon = status.icon;
              return (
                <div key={entry.id} className="flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <StatusIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <Badge className={cn('text-[9px] px-1.5 py-0', MODULE_COLORS[(entry as any).module_type || 'delivery'])}>
                        {(entry as any).module_type || 'delivery'}
                      </Badge>
                      <span className="text-xs font-medium truncate">{entry.project?.project_name || (entry as any).related_record_name || 'No Record'}</span>
                      {entry.user?.full_name && <span className="text-[10px] text-muted-foreground">· {entry.user.full_name}</span>}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 ml-5">
                      <span className="text-[10px] text-muted-foreground">
                        {format(new Date(entry.start_time), 'MMM d, h:mm a')}
                        {entry.end_time && ` — ${format(new Date(entry.end_time), 'h:mm a')}`}
                      </span>
                      {entry.is_manual && <Badge variant="outline" className="text-[8px] h-3.5">Manual</Badge>}
                      {entry.rejection_reason && <span className="text-[10px] text-destructive">Reason: {entry.rejection_reason}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-mono tabular-nums text-muted-foreground">
                      {entry.duration_minutes ? formatDuration(entry.duration_minutes) : '⏱'}
                    </span>
                    <Badge className={cn('text-[9px]', status.badge)}>{entry.approval_status}</Badge>
                    {isAdmin && entry.approval_status === 'pending' && (
                      <div className="flex gap-1 ml-1">
                        <Button variant="outline" size="sm" className="h-7 px-2 text-[10px] text-green-600 border-green-200 hover:bg-green-50 dark:border-green-800 dark:hover:bg-green-900/30"
                          onClick={() => approveEntry.mutate({ id: entry.id, action: 'approved' })}>
                          <CheckCircle2 className="h-3 w-3 mr-0.5" />Approve
                        </Button>
                        <Button variant="outline" size="sm" className="h-7 px-2 text-[10px] text-destructive border-red-200 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-900/30"
                          onClick={() => setRejectDialog(entry.id)}>
                          <XCircle className="h-3 w-3 mr-0.5" />Reject
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reject dialog */}
      <Dialog open={!!rejectDialog} onOpenChange={() => { setRejectDialog(null); setRejectReason(''); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="text-sm">Reject Time Entry</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Rejection Reason *</Label>
              <Textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} className="text-xs mt-1" rows={3} placeholder="Provide reason for rejection..." />
            </div>
            <Button variant="destructive" onClick={handleReject} disabled={!rejectReason.trim()} className="w-full h-9 text-xs">Reject Entry</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TimeApprovals;
