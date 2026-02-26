import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useTimeEntries } from '@/hooks/useTimeEntries';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Check, X } from 'lucide-react';
import { format } from 'date-fns';

interface TimeApprovalProps {
  projectId?: string;
}

const TimeApproval: React.FC<TimeApprovalProps> = ({ projectId }) => {
  const { user, role } = useAuth();
  const isManager = ['admin', 'tenant_admin', 'branch_manager', 'sales_manager', 'founder'].includes(role ?? '');
  const { timeEntries, approveEntry } = useTimeEntries({ projectId, approvalStatus: 'pending' });

  if (!isManager) return null;

  const pendingEntries = timeEntries.filter(e => e.approval_status === 'pending' && !e.is_running);

  if (pendingEntries.length === 0) {
    return (
      <Card>
        <CardContent className="py-6 text-center text-sm text-muted-foreground">
          No pending time entries for approval.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">Pending Approvals ({pendingEntries.length})</h3>
      {pendingEntries.map(entry => (
        <Card key={entry.id}>
          <CardContent className="p-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">{entry.user?.full_name}</p>
              <p className="text-xs text-muted-foreground">
                {entry.project?.project_name} • {format(new Date(entry.start_time), 'MMM d, h:mm a')}
                {entry.end_time && ` – ${format(new Date(entry.end_time), 'h:mm a')}`}
              </p>
              {entry.notes && <p className="text-xs text-muted-foreground mt-0.5">{entry.notes}</p>}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-mono">
                {entry.duration_minutes ? `${Math.round(entry.duration_minutes / 60 * 10) / 10}h` : '—'}
              </span>
              <Badge variant={entry.is_billable ? 'default' : 'secondary'} className="text-[10px]">
                {entry.is_billable ? 'Billable' : 'Non-billable'}
              </Badge>
              <Button size="sm" variant="outline" className="h-7 text-xs text-green-600"
                onClick={() => approveEntry.mutate({ id: entry.id, action: 'approved' })}>
                <Check className="h-3 w-3 mr-1" />Approve
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-xs text-destructive"
                onClick={() => approveEntry.mutate({ id: entry.id, action: 'rejected', reason: 'Rejected by manager' })}>
                <X className="h-3 w-3 mr-1" />Reject
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default TimeApproval;
