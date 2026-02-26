import React from 'react';
import { Badge } from '@/components/ui/badge';
import { useTimeEntries } from '@/hooks/useTimeEntries';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Check, X, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { EmptyState } from '@/components/common/EmptyState';

interface TimeApprovalProps {
  projectId?: string;
}

const TimeApproval: React.FC<TimeApprovalProps> = ({ projectId }) => {
  const { role } = useAuth();
  const isManager = ['admin', 'tenant_admin', 'branch_manager', 'sales_manager', 'founder'].includes(role ?? '');
  const { timeEntries, approveEntry } = useTimeEntries({ projectId, approvalStatus: 'pending' });

  if (!isManager) return null;

  const pendingEntries = timeEntries.filter(e => e.approval_status === 'pending' && !e.is_running);

  if (pendingEntries.length === 0) {
    return <EmptyState icon={Clock} title="All caught up" description="No pending time entries for approval." />;
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-foreground">
        Pending Approvals <span className="text-muted-foreground font-normal">({pendingEntries.length})</span>
      </h3>
      {pendingEntries.map(entry => (
        <div key={entry.id} className="bg-card border rounded-lg p-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">{entry.user?.full_name}</p>
            <p className="text-[11px] text-muted-foreground">
              {entry.project?.project_name} • {format(new Date(entry.start_time), 'MMM d, h:mm a')}
              {entry.end_time && ` – ${format(new Date(entry.end_time), 'h:mm a')}`}
            </p>
            {entry.notes && <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{entry.notes}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-mono tabular-nums text-muted-foreground">
              {entry.duration_minutes ? `${Math.round(entry.duration_minutes / 60 * 10) / 10}h` : '—'}
            </span>
            <Badge variant={entry.is_billable ? 'default' : 'secondary'} className="text-[10px]">
              {entry.is_billable ? 'Billable' : 'Non-bill'}
            </Badge>
            <Button size="sm" variant="ghost" className="h-7 px-2 text-success hover:bg-success/10"
              onClick={() => approveEntry.mutate({ id: entry.id, action: 'approved' })}>
              <Check className="h-3.5 w-3.5" />
            </Button>
            <Button size="sm" variant="ghost" className="h-7 px-2 text-destructive hover:bg-destructive/10"
              onClick={() => approveEntry.mutate({ id: entry.id, action: 'rejected', reason: 'Rejected by manager' })}>
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default TimeApproval;
