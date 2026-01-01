import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  RotateCcw,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { SyncLog } from '@/hooks/useIntegrationSettings';
import { format } from 'date-fns';

interface SyncLogsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  logs: SyncLog[];
  integrationName?: string;
  onRetry: (log: SyncLog) => void;
  onRefresh: () => void;
  isLoading: boolean;
}

const SyncLogsDialog: React.FC<SyncLogsDialogProps> = ({
  open,
  onOpenChange,
  logs,
  integrationName,
  onRetry,
  onRefresh,
  isLoading,
}) => {
  const filteredLogs = integrationName 
    ? logs.filter(log => log.integration_name === integrationName)
    : logs;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'retrying':
        return <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-green-500/10 text-green-600">Success</Badge>;
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-500/10 text-yellow-600">Pending</Badge>;
      case 'retrying':
        return <Badge className="bg-blue-500/10 text-blue-600">Retrying</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'connect': return 'Connection';
      case 'disconnect': return 'Disconnection';
      case 'sync': return 'Sync';
      case 'test': return 'Test Connection';
      case 'retry': return 'Retry';
      default: return action;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle>
                Sync Logs {integrationName && `- ${integrationName.replace('_', ' ').toUpperCase()}`}
              </DialogTitle>
              <DialogDescription>
                View synchronization history and retry failed operations
              </DialogDescription>
            </div>
            <Button variant="outline" size="sm" onClick={onRefresh} disabled={isLoading}>
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
            </Button>
          </div>
        </DialogHeader>

        <ScrollArea className="h-[500px] pr-4">
          {filteredLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
              <Clock className="h-12 w-12 mb-4 opacity-50" />
              <p>No sync logs found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      {getStatusIcon(log.status)}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{getActionLabel(log.action)}</span>
                          {getStatusBadge(log.status)}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          <span className="capitalize">{log.integration_name.replace('_', ' ')}</span>
                          {log.record_type && (
                            <span> • {log.record_type}</span>
                          )}
                        </div>
                        {log.error_message && (
                          <p className="text-sm text-destructive mt-2 p-2 bg-destructive/10 rounded">
                            {log.error_message}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(log.created_at), 'MMM d, yyyy h:mm a')}
                        </p>
                      </div>
                    </div>
                    
                    {log.status === 'failed' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onRetry(log)}
                      >
                        <RotateCcw className="h-4 w-4 mr-1" />
                        Retry
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default SyncLogsDialog;
