import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Zap, Pause, AlertTriangle, Loader2, Clock, RefreshCw } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import type { DiscoveryConfig } from '@/lib/discoveryStorage';

interface Props {
  config: DiscoveryConfig;
  isRunning: boolean;
  onForceRun: () => void;
  prospectCount: number;
}

const AutoDiscoveryStatusBadge: React.FC<Props> = ({ config, isRunning, onForceRun, prospectCount }) => {
  const getStatusIcon = () => {
    if (isRunning) return <Loader2 className="w-3.5 h-3.5 animate-spin" />;
    if (config.status === 'error') return <AlertTriangle className="w-3.5 h-3.5" />;
    if (!config.enabled || config.status === 'paused') return <Pause className="w-3.5 h-3.5" />;
    return <Zap className="w-3.5 h-3.5" />;
  };

  const getStatusColor = () => {
    if (isRunning) return 'bg-blue-500/10 text-blue-600 border-blue-200';
    if (config.status === 'error') return 'bg-destructive/10 text-destructive border-destructive/20';
    if (!config.enabled || config.status === 'paused') return 'bg-muted text-muted-foreground border-border';
    return 'bg-green-500/10 text-green-600 border-green-200';
  };

  const getStatusLabel = () => {
    if (isRunning) return 'Discovering...';
    if (config.status === 'error') return 'Error';
    if (!config.enabled || config.status === 'paused') return 'Paused';
    return 'Active';
  };

  const lastRunLabel = config.lastRunAt
    ? `Discovered ${formatDistanceToNow(new Date(config.lastRunAt), { addSuffix: true })}`
    : 'Never run';

  return (
    <Card className="border-dashed">
      <CardContent className="p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge variant="outline" className={`gap-1.5 ${getStatusColor()}`}>
                    {getStatusIcon()}
                    Auto Discovery: {getStatusLabel()}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Frequency: Every {config.frequencyHours}h</p>
                  <p>Daily cap: {config.totalDiscoveredToday}/{config.dailyCap}</p>
                  {config.lastError && <p className="text-destructive">{config.lastError}</p>}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="w-3 h-3" />
              {lastRunLabel}
            </div>
            <span className="text-xs text-muted-foreground">
              {prospectCount} prospect{prospectCount !== 1 ? 's' : ''} discovered
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onForceRun}
            disabled={isRunning || !config.enabled}
            className="h-7 text-xs"
          >
            <RefreshCw className={`w-3 h-3 mr-1 ${isRunning ? 'animate-spin' : ''}`} />
            Run Now
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default AutoDiscoveryStatusBadge;
