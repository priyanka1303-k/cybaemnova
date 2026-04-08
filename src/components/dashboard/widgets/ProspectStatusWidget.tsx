import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { UserSearch } from 'lucide-react';
import { useProspectDashboard } from '@/hooks/useProspectDashboard';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

const STATUS_COLORS: Record<string, string> = {
  not_called: 'bg-muted-foreground',
  call_attempted: 'bg-warning',
  contacted: 'bg-primary',
  connected: 'bg-primary',
  interested: 'bg-success',
  meeting_scheduled: 'bg-success',
  proposal_sent: 'bg-success',
  follow_up_required: 'bg-warning',
  mail_sent: 'bg-primary',
  converted_to_lead: 'bg-success',
  not_interested: 'bg-destructive',
  do_not_call: 'bg-destructive',
};

const ProspectStatusWidget: React.FC = () => {
  const { data, isLoading } = useProspectDashboard();

  if (isLoading) {
    return (
      <Card className="h-full border-border/60">
        <CardHeader className="py-2 px-3 pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <UserSearch className="h-3.5 w-3.5" />
            Prospect Status
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3 space-y-2">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-4 w-full" />)}
        </CardContent>
      </Card>
    );
  }

  if (!data || data.totalProspects === 0) {
    return (
      <Card className="h-full border-border/60">
        <CardHeader className="py-2 px-3 pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <UserSearch className="h-3.5 w-3.5" />
            Prospect Status
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3">
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <UserSearch className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">No prospects yet</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const statuses = Object.entries(data.statusCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([status, count]) => ({
      label: status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      count,
      key: status,
    }));

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2 px-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <UserSearch className="h-3.5 w-3.5" />
          Prospect Status
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
          {statuses.map(s => (
            <div key={s.key} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={cn('w-2 h-2 rounded-full', STATUS_COLORS[s.key] || 'bg-muted-foreground')} />
                <span className="text-xs">{s.label}</span>
              </div>
              <span className="text-xs font-bold">{s.count}</span>
            </div>
          ))}
          <div className="flex items-center justify-between pt-1 border-t border-border/50">
            <span className="text-xs font-medium">Total</span>
            <span className="text-xs font-bold">{data.totalProspects}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProspectStatusWidget;
