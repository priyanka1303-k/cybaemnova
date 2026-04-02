import React from 'react';
import { useEntityCallHistory } from '@/hooks/useEntityCallHistory';
import { Badge } from '@/components/ui/badge';
import { Phone, Clock, MessageSquare, User } from 'lucide-react';
import { format } from 'date-fns';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';

const OUTCOME_COLORS: Record<string, string> = {
  interested: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  call_back: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  not_reachable: 'bg-muted text-muted-foreground',
  busy: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  not_interested: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  already_client: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
};

const OUTCOME_LABELS: Record<string, string> = {
  not_reachable: 'Not Reachable',
  busy: 'Busy',
  call_back: 'Call Back',
  interested: 'Interested',
  not_interested: 'Not Interested',
  already_client: 'Already Client',
};

interface Props {
  entityType: 'prospect' | 'lead' | 'deal';
  entityId?: string;
  maxHeight?: string;
}

const EntityCallHistory: React.FC<Props> = ({ entityType, entityId, maxHeight = '400px' }) => {
  const { calls, isLoading } = useEntityCallHistory(entityType, entityId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (calls.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground text-sm">
        <Phone className="h-8 w-8 mx-auto mb-2 opacity-30" />
        <p>No call history for this {entityType}</p>
      </div>
    );
  }

  return (
    <ScrollArea style={{ maxHeight }}>
      <div className="space-y-3 pr-2">
        {calls.map(call => (
          <div
            key={call.id}
            className="p-3 rounded-lg border bg-card hover:bg-accent/5 transition-colors"
          >
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs font-medium">
                  {format(new Date(call.call_date), 'dd MMM yyyy')}
                </span>
                {call.call_start_time && (
                  <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                    <Clock className="h-2.5 w-2.5" />
                    {call.call_start_time.slice(0, 5)}
                  </span>
                )}
              </div>
              <Badge className={cn('text-[9px] px-1.5 py-0', OUTCOME_COLORS[call.call_outcome] || 'bg-muted')}>
                {OUTCOME_LABELS[call.call_outcome] || call.call_outcome}
              </Badge>
            </div>

            <div className="flex items-center gap-3 text-[10px] text-muted-foreground mb-1">
              <span className="capitalize">{call.call_type?.replace('_', ' ')}</span>
              {(call.call_duration_minutes || call.call_duration_seconds) && (
                <span className="flex items-center gap-0.5">
                  <Clock className="h-2.5 w-2.5" />
                  {call.call_duration_minutes ? `${call.call_duration_minutes}m` : ''}
                  {call.call_duration_seconds ? `${call.call_duration_seconds}s` : ''}
                </span>
              )}
              {call.caller_name && (
                <span className="flex items-center gap-0.5">
                  <User className="h-2.5 w-2.5" />
                  {call.caller_name}
                </span>
              )}
            </div>

            {call.notes && (
              <div className="mt-1.5 text-[11px] text-muted-foreground bg-muted/30 rounded px-2 py-1.5 flex items-start gap-1.5">
                <MessageSquare className="h-3 w-3 mt-0.5 shrink-0" />
                <span className="line-clamp-3">{call.notes}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </ScrollArea>
  );
};

export default EntityCallHistory;
