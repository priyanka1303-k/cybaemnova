import { CheckCircle, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { SaveStatus } from '@/hooks/useOptimisticMutation';
import { cn } from '@/lib/utils';

interface SaveStatusIndicatorProps {
  status: SaveStatus;
  onRetry?: () => void;
  className?: string;
}

export const SaveStatusIndicator = ({ status, onRetry, className }: SaveStatusIndicatorProps) => {
  if (status === 'idle') return null;

  return (
    <div className={cn('flex items-center gap-1.5 text-xs animate-in fade-in-50', className)}>
      {status === 'saving' && (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
          <span className="text-muted-foreground">Saving...</span>
        </>
      )}
      {status === 'saved' && (
        <>
          <CheckCircle className="h-3.5 w-3.5 text-green-500" />
          <span className="text-green-600 dark:text-green-400">Saved</span>
        </>
      )}
      {status === 'failed' && (
        <>
          <AlertCircle className="h-3.5 w-3.5 text-destructive" />
          <span className="text-destructive">Failed</span>
          {onRetry && (
            <Button
              variant="ghost"
              size="sm"
              className="h-5 px-1.5 text-xs text-destructive hover:text-destructive"
              onClick={onRetry}
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              Retry
            </Button>
          )}
        </>
      )}
    </div>
  );
};
