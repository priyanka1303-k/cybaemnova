import React from 'react';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useOfflineSync } from '@/hooks/useOfflineSync';

const OfflineStatusIndicator: React.FC = () => {
  const { isOnline, pendingCount, syncNow } = useOfflineSync();

  if (isOnline && pendingCount === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2">
      {!isOnline && (
        <Badge variant="destructive" className="flex items-center gap-1 py-1 px-3">
          <WifiOff className="h-3 w-3" />
          Offline
        </Badge>
      )}
      {pendingCount > 0 && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="sm"
              variant="outline"
              onClick={syncNow}
              className="flex items-center gap-1"
              disabled={!isOnline}
            >
              <RefreshCw className="h-3 w-3" />
              {pendingCount} pending
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {isOnline ? 'Click to sync pending changes' : 'Changes will sync when back online'}
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
};

export default OfflineStatusIndicator;
