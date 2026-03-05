import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { RefreshCw, CheckCircle, AlertTriangle, Clock, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

interface EnrichmentStatusPanelProps {
  status: string;
  lastEnrichedAt?: string | null;
  onRetry?: () => void;
  onScheduleRefresh?: () => void;
  isRetrying?: boolean;
}

const statusConfig: Record<string, { icon: React.ElementType; label: string; color: string; progress: number }> = {
  pending: { icon: Clock, label: 'Pending', color: 'text-muted-foreground', progress: 0 },
  enriched: { icon: CheckCircle, label: 'Enriched', color: 'text-green-600 dark:text-green-400', progress: 100 },
  completed: { icon: CheckCircle, label: 'Completed', color: 'text-green-600 dark:text-green-400', progress: 100 },
  in_progress: { icon: Loader2, label: 'Processing', color: 'text-primary', progress: 50 },
  processing: { icon: Loader2, label: 'Processing', color: 'text-primary', progress: 50 },
  failed: { icon: AlertTriangle, label: 'Failed', color: 'text-destructive', progress: 0 },
  skipped: { icon: Clock, label: 'Skipped', color: 'text-muted-foreground', progress: 0 },
};

export const EnrichmentStatusPanel: React.FC<EnrichmentStatusPanelProps> = ({
  status,
  lastEnrichedAt,
  onRetry,
  onScheduleRefresh,
  isRetrying = false,
}) => {
  const config = statusConfig[status] || statusConfig.pending;
  const Icon = config.icon;
  const isAnimated = status === 'in_progress' || status === 'processing';

  return (
    <div className="space-y-3 p-3 rounded-lg border bg-card">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Enrichment Status</p>
        <Badge variant="outline" className={`text-xs ${config.color}`}>
          <Icon className={`w-3 h-3 mr-1 ${isAnimated ? 'animate-spin' : ''}`} />
          {config.label}
        </Badge>
      </div>

      <Progress value={config.progress} className="h-1.5" />

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {lastEnrichedAt
            ? `Last enriched: ${format(new Date(lastEnrichedAt), 'MMM d, yyyy HH:mm')}`
            : 'Never enriched'}
        </span>
        <div className="flex gap-1">
          {(status === 'failed' || status === 'pending' || status === 'skipped') && onRetry && (
            <Button
              size="sm"
              variant="outline"
              className="h-6 text-xs px-2"
              onClick={onRetry}
              disabled={isRetrying}
            >
              {isRetrying ? (
                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
              ) : (
                <RefreshCw className="w-3 h-3 mr-1" />
              )}
              Retry
            </Button>
          )}
          {status === 'enriched' && onScheduleRefresh && (
            <Button
              size="sm"
              variant="outline"
              className="h-6 text-xs px-2"
              onClick={onScheduleRefresh}
            >
              <RefreshCw className="w-3 h-3 mr-1" />
              Refresh
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export const EnrichmentStatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const config = statusConfig[status] || statusConfig.pending;
  const Icon = config.icon;
  const isAnimated = status === 'in_progress' || status === 'processing';

  return (
    <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${config.color}`}>
      <Icon className={`w-3 h-3 mr-0.5 ${isAnimated ? 'animate-spin' : ''}`} />
      {config.label}
    </Badge>
  );
};
